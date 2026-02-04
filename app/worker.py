from celery import Celery
from app.config import settings
import os

# Create Celery instance
celery_app = Celery(
    "document_processor",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,  # 30 minutes max per task
)


@celery_app.task(name="process_document", bind=True, max_retries=3)
def process_document_task(self, document_id: int):
    """
    Celery task to process a document:
    1. Extract text content
    2. Split into chunks
    3. Save chunks to database
    4. Update document status
    """
    from app.database import SessionLocal
    from app.models import Document, DocumentChunk, DocumentStatus
    from app.services.document_processor import DocumentProcessor
    from datetime import datetime
    
    db = SessionLocal()
    
    try:
        # Get document from database
        document = db.query(Document).filter(Document.id == document_id).first()
        
        if not document:
            return {"error": f"Document {document_id} not found"}
        
        # Update status to processing
        document.status = DocumentStatus.PROCESSING
        db.commit()
        
        # Process document
        processor = DocumentProcessor()
        
        # Extract text
        text = processor.extract_text(document.file_path, document.file_type)
        
        if not text or not text.strip():
            raise ValueError("No text content extracted from document")
        
        # Split into chunks
        chunks = processor.chunk_text(text)
        
        # Save chunks to database
        for idx, chunk_text in enumerate(chunks):
            chunk = DocumentChunk(
                document_id=document.id,
                chunk_index=idx,
                content=chunk_text,
                char_count=len(chunk_text)
            )
            db.add(chunk)
        
        # Update document status
        document.status = DocumentStatus.COMPLETED
        document.chunk_count = len(chunks)
        document.processed_at = datetime.utcnow()
        document.error_message = None
        
        db.commit()
        
        return {
            "document_id": document_id,
            "status": "completed",
            "chunks": len(chunks)
        }
        
    except Exception as e:
        # Handle failure
        db.rollback()
        
        document = db.query(Document).filter(Document.id == document_id).first()
        if document:
            document.status = DocumentStatus.FAILED
            document.error_message = str(e)
            db.commit()
        
        # Retry with exponential backoff
        try:
            raise self.retry(exc=e, countdown=2 ** self.request.retries)
        except self.MaxRetriesExceededError:
            return {
                "document_id": document_id,
                "status": "failed",
                "error": str(e)
            }
    
    finally:
        db.close()
