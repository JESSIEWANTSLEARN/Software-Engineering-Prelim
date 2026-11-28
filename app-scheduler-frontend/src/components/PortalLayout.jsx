import { LogOut } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import hainLogo from '../assets/hain-logo.png'
import { ROLE_LABELS } from '../constants/cabuyao'
import { useAuth } from '../context/useAuth'
import { formatBarangay } from '../lib/format'

export function PortalLayout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="portal-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo-wrap">
            <img src={hainLogo} alt="HAIN Center — Helping All In Need" width="162" height="104" />
          </div>
          <div>
            <div className="brand-title">Cabuyao HAIN Center</div>
            <div className="brand-sub">I.H.E.L.P. Community Health Appointment System</div>
          </div>
        </div>

        {user && (
          <div className="topbar-right">
            {user.role === 'admin' && (
              <nav className="portal-nav" aria-label="Admin portals">
                <NavLink
                  to="/admin"
                  className={({ isActive }) => `portal-nav-link ${isActive ? 'active' : ''}`}
                >
                  Admin Console
                </NavLink>
                <NavLink
                  to="/staff"
                  className={({ isActive }) => `portal-nav-link ${isActive ? 'active' : ''}`}
                >
                  Staff Queue
                </NavLink>
              </nav>
            )}
            <span className="badge badge-teal">{ROLE_LABELS[user.role] || user.role}</span>
            <div className="user-pill">
              <strong>{user.full_name}</strong>
              <span>{formatBarangay(user.barangay)}</span>
            </div>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              <LogOut size={16} aria-hidden="true" />
              Sign out
            </button>
          </div>
        )}
      </header>

      <main className="portal-content">{children}</main>
    </div>
  )
}
