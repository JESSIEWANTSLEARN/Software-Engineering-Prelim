import { CircleHelp, LogOut } from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import hainLogo from '../assets/hain-logo.png'
import { ROLE_LABELS } from '../constants/cabuyao'
import { useAuth } from '../context/useAuth'
import { formatBarangay } from '../lib/format'
import { ThemeToggle } from './ThemeToggle'

export function PortalLayout({ title = 'Cabuyao HAIN Center', children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="portal-shell">
      <title>{title}</title>

      <a href="#portal-main-content" className="visually-hidden civic-skip-link">
        Skip to main content
      </a>

      <header className="topbar no-print">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-logo-wrap">
              <img src={hainLogo} alt="HAIN Center — Helping All In Need" width="162" height="104" />
            </div>
            <div>
              <div className="brand-title">Cabuyao HAIN Center</div>
              <div className="brand-sub">City of Cabuyao · Community Health Portal</div>
            </div>
          </div>

          {user && (
            <div className="topbar-right">
              <nav className="portal-nav" aria-label="Portal navigation">
                {user.role === 'admin' && (
                  <>
                    <NavLink
                      to="/admin"
                      className={({ isActive }) => `civic-nav-pill ${isActive ? 'active' : ''}`}
                    >
                      Admin Console
                    </NavLink>
                    <NavLink
                      to="/staff"
                      className={({ isActive }) => `civic-nav-pill ${isActive ? 'active' : ''}`}
                    >
                      Staff Queue
                    </NavLink>
                  </>
                )}
                <Link to="/faq" className="civic-nav-pill">
                  <CircleHelp size={14} aria-hidden="true" />
                  <span>Help &amp; FAQ</span>
                </Link>
              </nav>

              <div className="topbar-account">
                <div className="user-pill">
                  <strong>{user.full_name}</strong>
                  <span>
                    {ROLE_LABELS[user.role] || user.role} · {formatBarangay(user.barangay)}
                  </span>
                </div>
                <button
                  type="button"
                  className="civic-nav-pill portal-signout-btn"
                  onClick={handleLogout}
                >
                  <LogOut size={14} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
                <ThemeToggle />
              </div>
            </div>
          )}
        </div>
      </header>

      <main id="portal-main-content" tabIndex={-1} className="portal-content">
        {children}
      </main>
    </div>
  )
}
