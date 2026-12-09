import { AlertCircle, CalendarCheck, ShieldCheck, Users } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import cabuyaoHospital from '../assets/cabuyao-hospital.jpg'
import hainLogo from '../assets/hain-logo.png'
import { DEMO_ACCOUNTS, ROLE_HOME } from '../constants/cabuyao'
import { useAuth } from '../context/useAuth'
import { useFormValidationAria } from '../hooks/useFormValidationAria'

const ROUTE_ALLOWED_ROLES = {
  '/resident': ['resident'],
  '/staff': ['health_staff', 'admin'],
  '/admin': ['admin'],
}

function resolvePostLoginPath(role, from) {
  if (from && ROUTE_ALLOWED_ROLES[from]?.includes(role)) {
    return from
  }
  return ROLE_HOME[role] || '/resident'
}

export function LoginPage() {
  const { user, loading, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const formRef = useRef(null)
  const syncValidation = useFormValidationAria(formRef)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from

  if (loading) {
    return <div className="center-screen">Loading Cabuyao HAIN Center portal...</div>
  }

  if (user) {
    return <Navigate to={resolvePostLoginPath(user.role, from)} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const signedIn = await login({ email, password })
      navigate(resolvePostLoginPath(signedIn.role, from), { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please verify your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  function fillDemo(account) {
    setEmail(account.email)
    setPassword(account.password)
    setError('')
    requestAnimationFrame(() => syncValidation())
  }

  return (
    <div className="auth-shell">
      <aside className="auth-hero">
        <img
          src={cabuyaoHospital}
          alt="Cabuyao City Hospital building facade and entrance sign"
          width="335"
          height="597"
          fetchPriority="high"
          className="auth-hero-photo"
        />
        <div className="auth-hero-scrim" aria-hidden="true" />

        <div className="auth-hero-content">
          <div className="hain-logo-plate">
            <img src={hainLogo} alt="HAIN Center — Helping All In Need" width="162" height="104" />
          </div>
          <div className="auth-badge">CITY OF CABUYAO · I.H.E.L.P. HEALTH</div>
          <h1>Priority-Indexed Community Health Scheduling</h1>
          <p>
            Real-time daily slot visibility, automated capacity caps, and transparent priority
            queuing for HAIN Center diagnostic, vaccination, and medical aid services.
          </p>

          <div className="hero-highlights">
            <div className="hero-item">
              <CalendarCheck size={18} aria-hidden="true" />
              <div>
                <strong>Live Daily Capacity Caps</strong>
                Check remaining X-Ray, Ultrasound, CT Scan, Anti-Rabies, and Medical Aid slots
                before traveling.
              </div>
            </div>
            <div className="hero-item">
              <Users size={18} aria-hidden="true" />
              <div>
                <strong>Deterministic Priority-Index</strong>
                Prioritizes Day-0 Animal Bite cases (+40), urgent referrals (+25), and Senior / PWD
                / Pregnant residents (+20).
              </div>
            </div>
            <div className="hero-item">
              <ShieldCheck size={18} aria-hidden="true" />
              <div>
                <strong>Role-Based Portals</strong>
                Dedicated dashboards for Residents, Health Center Staff, and System Administrators.
              </div>
            </div>
          </div>
        </div>

        <div className="hero-footer auth-hero-content">
          CSP109 Software Engineering 1 · Group 11 · University of Cabuyao
        </div>
      </aside>

      <section className="auth-main">
        <div className="auth-card">
          <h2>Sign in to HAIN Portal</h2>
          <p className="auth-subtitle">
            Enter your account credentials to continue to your role dashboard.
          </p>

          {error && (
            <div className="alert alert-danger" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form ref={formRef} className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="email">Email Address</label>
              <span id="login-email-hint" className="field-hint">
                Format: you@cabuyao-hain.local
              </span>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                aria-describedby="login-email-hint"
                data-error="login-email-error"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@cabuyao-hain.local"
                required
              />
              <div id="login-email-error" className="error-msg">
                Please enter a valid email address (for example, you@cabuyao-hain.local).
              </div>
            </div>

            <div className="field">
              <label htmlFor="current-password">Password</label>
              <div className="password-wrap">
                <input
                  id="current-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  data-error="login-password-error"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <div id="login-password-error" className="error-msg">
                Please enter your account password.
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p style={{ marginTop: 18, fontSize: 13, textAlign: 'center', color: 'var(--text-muted)' }}>
            New Cabuyao resident? <Link to="/register">Create a Resident Account</Link>
          </p>

          <p className="faq-login-help">
            Need assistance? <Link to="/faq">Visit Help & FAQ</Link>
          </p>

          <div className="demo-box">
            <div className="demo-box-title">Quick-Fill Demo Accounts (Password: Password123!)</div>
            <div className="demo-grid">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="demo-btn"
                  onClick={() => fillDemo(account)}
                >
                  <strong>{account.label}</strong>
                  <span>{account.meta}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
