import pytest
from app.services.document_processor import DocumentProcessor


def test_chunk_text_basic():
    """Test basic text chunking"""
    processor = DocumentProcessor()
    text = "This is a test. " * 100  # Create text larger than chunk size
    
    chunks = processor.chunk_text(text)
    
    assert len(chunks) > 0
    assert all(isinstance(chunk, str) for chunk in chunks)
    assert all(len(chunk) > 0 for chunk in chunks)


def test_chunk_text_empty():
    """Test chunking empty text"""
    processor = DocumentProcessor()
    chunks = processor.chunk_text("")
    
    assert len(chunks) == 0


def test_chunk_text_small():
    """Test chunking text smaller than chunk size"""
    processor = DocumentProcessor()
    text = "This is a small text."
    
    chunks = processor.chunk_text(text)
    
    assert len(chunks) == 1
    assert chunks[0] == text


def test_chunk_text_sentence_boundary():
    """Test that chunking respects sentence boundaries"""
    processor = DocumentProcessor()
    # Create text with clear sentence boundaries
    sentences = ["This is sentence one. ", "This is sentence two. ", "This is sentence three. "]
    text = "".join(sentences) * 100
    
    chunks = processor.chunk_text(text)
    
    # Check that chunks don't break in the middle of sentences
    for chunk in chunks:
        # Most chunks should end with sentence-ending punctuation
        assert chunk.endswith(('.', '?', '!', ' ')) or chunk == chunks[-1]
