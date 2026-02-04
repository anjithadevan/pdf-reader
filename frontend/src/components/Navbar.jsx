import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { FileText, LogOut, User } from 'lucide-react'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/documents" className="navbar-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={24} />
            <span>Document Knowledge</span>
          </div>
        </Link>

        <div className="navbar-nav">
          <Link to="/documents" className="navbar-link">
            Documents
          </Link>
          <div className="navbar-user" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <User size={16} />
            <span>{user?.username}</span>
          </div>
          <button onClick={handleLogout} className="btn btn-sm btn-secondary">
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
