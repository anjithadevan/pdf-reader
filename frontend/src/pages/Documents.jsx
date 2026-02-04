import React, { useState, useEffect } from 'react'
import { documentsAPI } from '../services/api'
import { Upload, FileText, RefreshCw, Eye, Trash2, Clock } from 'lucide-react'
import { toast } from 'react-toastify'
import DocumentUpload from '../components/DocumentUpload'
import DocumentDetails from '../components/DocumentDetails'

function Documents() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showUpload, setShowUpload] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState(null)
  const [showDetails, setShowDetails] = useState(false)

  const fetchDocuments = async () => {
    try {
      setLoading(true)
      const data = await documentsAPI.list()
      setDocuments(data.documents)
    } catch (error) {
      toast.error('Failed to fetch documents')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDocuments()
  }, [])

  useEffect(() => {
    // Auto-refresh every 5 seconds if there are pending/processing documents
    const hasPending = documents.some(
      (doc) => doc.status === 'pending' || doc.status === 'processing'
    )
    
    if (!hasPending) return

    const interval = setInterval(() => {
      fetchDocuments()
    }, 5000)

    return () => clearInterval(interval)
  }, [documents])

  const handleDelete = async (documentId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return
    }

    try {
      await documentsAPI.delete(documentId)
      toast.success('Document deleted successfully')
      fetchDocuments()
    } catch (error) {
      toast.error('Failed to delete document')
    }
  }

  const handleViewDetails = async (document) => {
    try {
      const details = await documentsAPI.getDetails(document.id)
      setSelectedDocument(details)
      setShowDetails(true)
    } catch (error) {
      toast.error('Failed to fetch document details')
    }
  }

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'badge-pending',
      processing: 'badge-processing',
      completed: 'badge-completed',
      failed: 'badge-failed',
    }
    return `badge ${badges[status] || ''}`
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString()
  }

  if (loading) {
    return (
      <div>
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 className="card-title">My Documents</h2>
              <p className="card-description">
                Upload and manage your documents. Supported formats: PDF, TXT (max 20MB)
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={fetchDocuments} className="btn btn-secondary">
                <RefreshCw size={16} />
                Refresh
              </button>
              <button onClick={() => setShowUpload(true)} className="btn btn-primary">
                <Upload size={16} />
                Upload Document
              </button>
            </div>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📄</div>
            <h3 className="empty-state-title">No documents yet</h3>
            <p className="empty-state-description">
              Upload your first document to get started
            </p>
            <button
              onClick={() => setShowUpload(true)}
              className="btn btn-primary"
              style={{ marginTop: '20px' }}
            >
              <Upload size={16} />
              Upload Document
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Filename</th>
                  <th>Type</th>
                  <th>Size</th>
                  <th>Status</th>
                  <th>Chunks</th>
                  <th>Uploaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FileText size={16} color="#667eea" />
                        <span>{doc.filename}</span>
                      </div>
                    </td>
                    <td>
                      <span style={{ textTransform: 'uppercase', fontSize: '12px', fontWeight: '600' }}>
                        {doc.file_type}
                      </span>
                    </td>
                    <td>{formatFileSize(doc.file_size)}</td>
                    <td>
                      <span className={getStatusBadge(doc.status)}>
                        {doc.status === 'processing' && <Clock size={12} style={{ marginRight: '4px' }} />}
                        {doc.status}
                      </span>
                    </td>
                    <td>
                      <strong>{doc.chunk_count}</strong> chunks
                    </td>
                    <td style={{ fontSize: '12px', color: '#6b7280' }}>
                      {formatDate(doc.uploaded_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleViewDetails(doc)}
                          className="btn btn-sm btn-secondary"
                          title="View Details"
                          disabled={doc.status !== 'completed'}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="btn btn-sm btn-danger"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showUpload && (
        <DocumentUpload
          onClose={() => setShowUpload(false)}
          onSuccess={() => {
            setShowUpload(false)
            fetchDocuments()
          }}
        />
      )}

      {showDetails && selectedDocument && (
        <DocumentDetails
          document={selectedDocument}
          onClose={() => {
            setShowDetails(false)
            setSelectedDocument(null)
          }}
        />
      )}
    </div>
  )
}

export default Documents
