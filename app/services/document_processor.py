import PyPDF2
from typing import List
import os


class DocumentProcessor:
    """Service for processing documents: extracting text and chunking"""
    
    CHUNK_SIZE = 1000  # characters per chunk
    CHUNK_OVERLAP = 200  # overlap between chunks
    
    def extract_text(self, file_path: str, file_type: str) -> str:
        """
        Extract text content from a document
        
        Args:
            file_path: Path to the document file
            file_type: Type of file (pdf or txt)
            
        Returns:
            Extracted text content
        """
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")
        
        if file_type == "txt":
            return self._extract_text_from_txt(file_path)
        elif file_type == "pdf":
            return self._extract_text_from_pdf(file_path)
        else:
            raise ValueError(f"Unsupported file type: {file_type}")
    
    def _extract_text_from_txt(self, file_path: str) -> str:
        """Extract text from a plain text file"""
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
    
    def _extract_text_from_pdf(self, file_path: str) -> str:
        """Extract text from a PDF file"""
        text = []
        
        with open(file_path, "rb") as f:
            pdf_reader = PyPDF2.PdfReader(f)
            
            for page in pdf_reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text.append(page_text)
        
        return "\n".join(text)
    
    def chunk_text(self, text: str) -> List[str]:
        """
        Split text into chunks with overlap
        
        Args:
            text: The text to chunk
            
        Returns:
            List of text chunks
        """
        if not text:
            return []
        
        chunks = []
        start = 0
        text_length = len(text)
        
        while start < text_length:
            # Get chunk
            end = start + self.CHUNK_SIZE
            chunk = text[start:end]
            
            # Try to break at sentence boundary if not at end
            if end < text_length:
                # Look for sentence endings
                last_period = chunk.rfind('.')
                last_question = chunk.rfind('?')
                last_exclamation = chunk.rfind('!')
                
                boundary = max(last_period, last_question, last_exclamation)
                
                # If we found a sentence boundary, use it
                if boundary > self.CHUNK_SIZE // 2:  # At least halfway through
                    chunk = chunk[:boundary + 1]
                    end = start + boundary + 1
            
            chunks.append(chunk.strip())
            
            # Move start position with overlap
            start = end - self.CHUNK_OVERLAP
            
            # Ensure we make progress
            if start <= chunks[-1][:10].find(text[start:start+10]):
                start = end
        
        return [c for c in chunks if c]  # Remove empty chunks
