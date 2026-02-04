import React from 'react'
import { X, FileText, Clock, CheckCircle } from 'lucide-react'

function DocumentDetails({ document, onClose }) {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString()
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Document Details</h3>
          <button onClick={onClose} className="modal-close">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Document Info */}
          <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'start', gap: '16px', marginBottom: '16px' }}>
              <FileText size={40} color="#667eea" />
              <div style={{ flex: 1 }}>
                <h4 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>
                  {document.filename}
                </h4>
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '14px', color: '#6b7280' }}>
                  <div>
                    <strong>Type:</strong> {document.file_type.toUpperCase()}
                  </div>
                  <div>
                    <strong>Size:</strong> {formatFileSize(document.file_size)}
                  </div>
                  <div>
                    <strong>Chunks:</strong> {document.chunk_count}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
              <div>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Uploaded</div>
                <div style={{ fontSize: '14px', color: '#374151', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={14} />
                  {formatDate(document.uploaded_at)}
                </div>
              </div>
              {document.processed_at && (
                <div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Processed</div>
                  <div style={{ fontSize: '14px', color: '#374151', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle size={14} />
                    {formatDate(document.processed_at)}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Chunks */}
          <div>
            <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#1f2937', marginBottom: '16px' }}>
              Document Chunks ({document.chunks?.length || 0})
            </h4>

            {!document.chunks || document.chunks.length === 0 ? (
              <div className="empty-state">
                <p>No chunks available</p>
              </div>
            ) : (
              <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {document.chunks.map((chunk) => (
                  <div key={chunk.id} className="chunk-item">
                    <div className="chunk-header">
                      <span className="chunk-index">Chunk #{chunk.chunk_index + 1}</span>
                      <span className="chunk-count">{chunk.char_count} characters</span>
                    </div>
                    <div className="chunk-content">{chunk.content}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DocumentDetails
