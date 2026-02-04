import React, { useState, useEffect } from 'react'
import { documentsAPI } from '../services/api'
import { FileText, Clock, CheckCircle, XCircle } from 'lucide-react'
import { toast } from 'react-toastify'

function Dashboard() {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    processing: 0,
    completed: 0,
    failed: 0,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await documentsAPI.list()
        const documents = data.documents

        setStats({
          total: documents.length,
          pending: documents.filter((d) => d.status === 'pending').length,
          processing: documents.filter((d) => d.status === 'processing').length,
          completed: documents.filter((d) => d.status === 'completed').length,
          failed: documents.filter((d) => d.status === 'failed').length,
        })
      } catch (error) {
        toast.error('Failed to fetch statistics')
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  if (loading) {
    return <div className="spinner"></div>
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Dashboard</h2>
          <p className="card-description">Overview of your document processing activities</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
          <div className="card" style={{ textAlign: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
            <FileText size={32} style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px' }}>{stats.total}</h3>
            <p style={{ fontSize: '14px', opacity: 0.9 }}>Total Documents</p>
          </div>

          <div className="card" style={{ textAlign: 'center' }}>
            <CheckCircle size={32} color="#10b981" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px', color: '#10b981' }}>{stats.completed}</h3>
            <p style={{ fontSize: '14px', color: '#6b7280' }}>Completed</p>
          </div>

          <div className="card" style={{ textAlign: 'center' }}>
            <Clock size={32} color="#3b82f6" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px', color: '#3b82f6' }}>{stats.processing + stats.pending}</h3>
            <p style={{ fontSize: '14px', color: '#6b7280' }}>Processing</p>
          </div>

          <div className="card" style={{ textAlign: 'center' }}>
            <XCircle size={32} color="#ef4444" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px', color: '#ef4444' }}>{stats.failed}</h3>
            <p style={{ fontSize: '14px', color: '#6b7280' }}>Failed</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
