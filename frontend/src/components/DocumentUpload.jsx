import React, { useState, useRef } from 'react'
import { documentsAPI } from '../services/api'
import { X, Upload, File, AlertCircle } from 'lucide-react'
import { toast } from 'react-toastify'

function DocumentUpload({ onClose, onSuccess }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef(null)

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0]
    validateAndSetFile(selectedFile)
  }

  const validateAndSetFile = (selectedFile) => {
    if (!selectedFile) return

    // Check file type
    const allowedTypes = ['.pdf', '.txt']
    const fileExt = '.' + selectedFile.name.split('.').pop().toLowerCase()
    
    if (!allowedTypes.includes(fileExt)) {
      toast.error('Only PDF and TXT files are supported')
      return
    }

    // Check file size (20MB)
    const maxSize = 20 * 1024 * 1024
    if (selectedFile.size > maxSize) {
      toast.error('File size must be less than 20MB')
      return
    }

    setFile(selectedFile)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setDragOver(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const droppedFile = e.dataTransfer.files[0]
    validateAndSetFile(droppedFile)
  }

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file')
      return
    }

    try {
      setUploading(true)
      await documentsAPI.upload(file, (progressEvent) => {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
        setUploadProgress(progress)
      })
      toast.success('Document uploaded successfully!')
      onSuccess()
    } catch (error) {
      const message = error.response?.data?.detail || 'Upload failed'
      toast.error(message)
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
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
          <h3 className="modal-title">Upload Document</h3>
          <button onClick={onClose} className="modal-close">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {!file ? (
            <div
              className={`file-upload ${dragOver ? 'dragover' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <Upload className="file-upload-icon" />
              <p className="file-upload-text">
                <strong>Click to upload</strong> or drag and drop
              </p>
              <p className="file-upload-hint">PDF or TXT files (max 20MB)</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />
            </div>
          ) : (
            <div>
              <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <File size={32} color="#667eea" />
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: '600', color: '#374151', marginBottom: '4px' }}>
                      {file.name}
                    </p>
                    <p style={{ fontSize: '12px', color: '#6b7280' }}>
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                  {!uploading && (
                    <button
                      onClick={() => setFile(null)}
                      className="btn btn-sm btn-secondary"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {uploading && (
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ width: '100%', height: '8px', background: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          width: `${uploadProgress}%`,
                          transition: 'width 0.3s'
                        }}
                      />
                    </div>
                    <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px', textAlign: 'center' }}>
                      Uploading... {uploadProgress}%
                    </p>
                  </div>
                )}
              </div>

              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '12px', marginBottom: '16px', display: 'flex', gap: '12px' }}>
                <AlertCircle size={20} color="#3b82f6" style={{ flexShrink: 0 }} />
                <div style={{ fontSize: '13px', color: '#1e40af' }}>
                  Your document will be processed in the background. You can track its status in the documents list.
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button onClick={onClose} className="btn btn-secondary" disabled={uploading}>
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  className="btn btn-primary"
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default DocumentUpload
