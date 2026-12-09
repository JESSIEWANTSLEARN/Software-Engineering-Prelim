import { AlertCircle, UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import cabuyaoHospital from '../assets/cabuyao-hospital.jpg'
import hainLogo from '../assets/hain-logo.png'
import { CABUYAO_BARANGAYS, ROLE_HOME, SECTOR_OPTIONS } from '../constants/cabuyao'
import { useAuth } from '../context/useAuth'
import { useFormValidationAria } from '../hooks/useFormValidationAria'

export function RegisterPage() {
  const { user, loading, register } = useAuth()
  const navigate = useNavigate()
  const formRef = useRef(null)
  const confirmPasswordRef = useRef(null)
  const syncValidation = useFormValidationAria(formRef)

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    contact_number: '',
    barangay: 'Banay-Banay',
    sector_type: 'regular',
    password: '',
    password_confirmation: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) {
    return <div className="center-screen">Loading Cabuyao HAIN Center portal...</div>
  }

  if (user) {
    return <Navigate to={ROLE_HOME[user.role] || '/resident'} replace />
  }

  function updateField(name, value) {
    const next = { ...form, [name]: value }
    setForm(next)
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev }
        delete copy[name]
        return copy
      })
    }
    if ((name === 'password' || name === 'password_confirmation') && confirmPasswordRef.current) {
      const mismatch =
        next.password_confirmation.length > 0 && next.password !== next.password_confirmation
      confirmPasswordRef.current.setCustomValidity(mismatch ? 'Passwords must match.' : '')
      requestAnimationFrame(() => syncValidation())
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setFieldErrors({})
    setSubmitting(true)
    try {
      await register(form)
      navigate('/resident', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to complete registration.')
      if (err.errors) {
        setFieldErrors(err.errors)
      }
    } finally {
      setSubmitting(false)
    }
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
          <div className="auth-badge">RESIDENT REGISTRATION · CABUYAO</div>
          <h1>Register for HAIN Community Health Services</h1>
          <p>
            Create your Cabuyao resident profile once to check live daily diagnostic, vaccination,
            and medical assistance slots and receive automatic vulnerable-sector prioritization.
          </p>

          <div className="hero-highlights">
            <div className="hero-item">
              <UserPlus size={18} aria-hidden="true" />
              <div>
                <strong>Vulnerable-Sector Priority (+20)</strong>
                Senior Citizens (60+), PWDs, and Pregnant Patients automatically receive +20
                priority weight in the health center queue.
              </div>
            </div>
          </div>
        </div>

        <div className="hero-footer auth-hero-content">
          Already registered? Your session routes directly to your assigned portal.
        </div>
      </aside>

      <section className="auth-main">
        <div className="auth-card">
          <h2>Create Resident Account</h2>
          <p className="auth-subtitle">Fill in your details below to access the resident portal.</p>

          {error && (
            <div className="alert alert-danger" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form ref={formRef} className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="full_name">Full Name</label>
              <input
                id="full_name"
                name="full_name"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                maxLength={120}
                aria-invalid={fieldErrors.full_name ? 'true' : undefined}
                aria-describedby={fieldErrors.full_name ? 'reg-name-server-error' : undefined}
                data-error="reg-name-error"
                value={form.full_name}
                onChange={(e) => updateField('full_name', e.target.value)}
                placeholder="e.g. Elena Villanueva"
                required
              />
              <div id="reg-name-error" className="error-msg">
                Please enter your full name.
              </div>
              {fieldErrors.full_name && (
                <div id="reg-name-server-error" className="field-error">
                  {fieldErrors.full_name[0]}
                </div>
              )}
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="reg-email">Email Address</label>
                <span id="reg-email-hint" className="field-hint">
                  Used for sign-in
                </span>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  maxLength={120}
                  aria-invalid={fieldErrors.email ? 'true' : undefined}
                  aria-describedby={
                    fieldErrors.email ? 'reg-email-hint reg-email-server-error' : 'reg-email-hint'
                  }
                  data-error="reg-email-error"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="elena@example.com"
                  required
                />
                <div id="reg-email-error" className="error-msg">
                  Please enter a valid email address.
                </div>
                {fieldErrors.email && (
                  <div id="reg-email-server-error" className="field-error">
                    {fieldErrors.email[0]}
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor="contact_number">Contact Number</label>
                <span id="reg-phone-hint" className="field-hint">
                  PH mobile format: 09XXXXXXXXX or +639XXXXXXXXX
                </span>
                <input
                  id="contact_number"
                  name="contact_number"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  enterKeyHint="next"
                  maxLength={20}
                  pattern="(09|\+639)\d{9}"
                  aria-invalid={fieldErrors.contact_number ? 'true' : undefined}
                  aria-describedby={
                    fieldErrors.contact_number
                      ? 'reg-phone-hint reg-phone-server-error'
                      : 'reg-phone-hint'
                  }
                  data-error="reg-phone-error"
                  value={form.contact_number}
                  onChange={(e) => updateField('contact_number', e.target.value)}
                  placeholder="09171234567"
                  required
                />
                <div id="reg-phone-error" className="error-msg">
                  Please enter a valid PH mobile number (09XXXXXXXXX or +639XXXXXXXXX).
                </div>
                {fieldErrors.contact_number && (
                  <div id="reg-phone-server-error" className="field-error">
                    {fieldErrors.contact_number[0]}
                  </div>
                )}
              </div>
            </div>

            <div className="field">
              <label htmlFor="barangay">Barangay (City of Cabuyao)</label>
              <select
                id="barangay"
                name="barangay"
                autoComplete="address-level3"
                value={form.barangay}
                onChange={(e) => updateField('barangay', e.target.value)}
              >
                {CABUYAO_BARANGAYS.map((brgy) => (
                  <option key={brgy} value={brgy}>
                    {brgy}
                  </option>
                ))}
              </select>
              {fieldErrors.barangay && <div className="field-error">{fieldErrors.barangay[0]}</div>}
            </div>

            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text)' }}>
                Sector Classification (Priority-Index Weight)
              </legend>
              <div className="sector-grid">
                {SECTOR_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={form.sector_type === option.value}
                    className={`sector-option ${form.sector_type === option.value ? 'active' : ''}`}
                    onClick={() => updateField('sector_type', option.value)}
                  >
                    <div className="sector-option-title">
                      <span>{option.label}</span>
                      <span className="badge badge-teal">{option.weight}</span>
                    </div>
                    <div className="sector-option-desc">{option.description}</div>
                  </button>
                ))}
              </div>
              {fieldErrors.sector_type && (
                <div className="field-error">{fieldErrors.sector_type[0]}</div>
              )}
            </fieldset>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="new-password">New Password</label>
                <span id="reg-password-hint" className="field-hint">
                  At least 8 characters
                </span>
                <div className="password-wrap">
                  <input
                    id="new-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    enterKeyHint="next"
                    aria-invalid={fieldErrors.password ? 'true' : undefined}
                    aria-describedby={
                      fieldErrors.password
                        ? 'reg-password-hint reg-password-server-error'
                        : 'reg-password-hint'
                    }
                    data-error="reg-password-error"
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    minLength={8}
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
                <div id="reg-password-error" className="error-msg">
                  Password must be at least 8 characters long.
                </div>
                {fieldErrors.password && (
                  <div id="reg-password-server-error" className="field-error">
                    {fieldErrors.password[0]}
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor="password_confirmation">Confirm Password</label>
                <span id="reg-confirm-hint" className="field-hint">
                  Re-enter your password
                </span>
                <input
                  ref={confirmPasswordRef}
                  id="password_confirmation"
                  name="password_confirmation"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  aria-describedby="reg-confirm-hint"
                  data-error="reg-confirm-error"
                  value={form.password_confirmation}
                  onChange={(e) => updateField('password_confirmation', e.target.value)}
                  minLength={8}
                  required
                />
                <div id="reg-confirm-error" className="error-msg">
                  Passwords must match and be at least 8 characters long.
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create Resident Account'}
            </button>
          </form>

          <p style={{ marginTop: 18, fontSize: 13, textAlign: 'center', color: 'var(--text-muted)' }}>
            Already have an account? <Link to="/login">Sign in</Link>
          </p>

          <p className="faq-login-help">
            Need assistance? <Link to="/faq">Visit Help & FAQ</Link>
          </p>
        </div>
      </section>
    </div>
  )
}
