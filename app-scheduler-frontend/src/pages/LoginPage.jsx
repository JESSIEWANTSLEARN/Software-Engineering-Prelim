import {
  AlertCircle,
  ArrowRight,
  CircleHelp,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import cabuyaoHospital from '../assets/cabuyao-hospital.jpg'
import { PublicPageShell } from '../components/PublicPageShell'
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

  const navActions = (
    <Link to="/faq" className="civic-nav-pill">
      <CircleHelp size={15} aria-hidden="true" />
      <span>Help &amp; FAQ</span>
    </Link>
  )

  const backdrop = (
    <div className="civic-backdrop" aria-hidden="true">
      <img
        src={cabuyaoHospital}
        alt=""
        width="335"
        height="597"
        fetchPriority="high"
        className="civic-backdrop-img"
      />
      <div className="civic-backdrop-scrim" />
    </div>
  )

  return (
    <PublicPageShell
      title="Sign In · Cabuyao HAIN Center"
      mainId="login-main-content"
      skipLabel="Skip to sign-in form"
      brandTo="/login"
      navActions={navActions}
      backdrop={backdrop}
      pageClassName="civic-page-auth login-page"
    >
      <div className="civic-auth-grid civic-auth-grid-login">
        <div className="civic-editorial">
          <span className="civic-editorial-eyebrow">CITY OF CABUYAO · HAIN CENTER</span>
          <h1>Community health, one priority portal.</h1>
          <p className="civic-editorial-lead">
            Check live daily service slots, book appointments online, and track assistance document
            verification across HAIN Center programs.
          </p>

          <dl className="civic-spec-list">
            <div className="civic-spec-row">
              <dt>Health services</dt>
              <dd>
                Digital X-Ray, Ultrasound, CT Scan, Mammogram, Anti-Rabies, Immunization &amp;
                Medical Aid
              </dd>
            </div>
            <div className="civic-spec-row">
              <dt>Priority queue</dt>
              <dd>Ordered by clinical urgency and vulnerable sector, then FIFO booking time</dd>
            </div>
            <div className="civic-spec-row">
              <dt>Emergency care</dt>
              <dd>Life-threatening emergencies bypass online scheduling for immediate care</dd>
            </div>
          </dl>
        </div>

        <section className="civic-card" aria-labelledby="login-heading">
          <div className="civic-card-header">
            <span className="civic-card-kicker">PORTAL ACCESS</span>
            <h2 id="login-heading">Sign in to your account</h2>
          </div>

          {error && (
            <div className="alert alert-danger" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form
            ref={formRef}
            className="form-grid"
            onSubmit={handleSubmit}
            aria-labelledby="login-heading"
          >
            <div className="field">
              <label htmlFor="email" className="login-field-label">
                <Mail size={15} aria-hidden="true" />
                <span>Email Address</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                data-error="login-email-error"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
              <div id="login-email-error" className="error-msg">
                Please enter a valid email address.
              </div>
            </div>

            <div className="field">
              <label htmlFor="current-password" className="login-field-label">
                <Lock size={15} aria-hidden="true" />
                <span>Password</span>
              </label>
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
                  {showPassword ? (
                    <>
                      <EyeOff size={14} aria-hidden="true" />
                      <span>Hide</span>
                    </>
                  ) : (
                    <>
                      <Eye size={14} aria-hidden="true" />
                      <span>Show</span>
                    </>
                  )}
                </button>
              </div>
              <div id="login-password-error" className="error-msg">
                Please enter your account password.
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full civic-submit-btn"
              disabled={submitting}
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              {!submitting && <ArrowRight size={16} aria-hidden="true" />}
            </button>
          </form>

          <p className="civic-card-footer-prompt">
            New Cabuyao resident? <Link to="/register">Create a Resident Account</Link>
          </p>

          <div className="login-demo-panel">
            <div className="login-demo-heading">
              <span>Demo Quick-Fill</span>
              <small>Password: Password123!</small>
            </div>
            <div className="login-demo-grid">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="login-demo-chip"
                  onClick={() => fillDemo(account)}
                >
                  <strong>{account.label}</strong>
                  <span>{account.meta}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </PublicPageShell>
  )
}
