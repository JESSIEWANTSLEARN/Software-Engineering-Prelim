import { AlertCircle, CircleHelp, Eye, EyeOff } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import cabuyaoHospital from '../assets/cabuyao-hospital.jpg'
import { PublicPageShell } from '../components/PublicPageShell'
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
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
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
      requestAnimationFrame(() => syncValidation())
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
      title="Create Resident Account · Cabuyao HAIN Center"
      mainId="register-main-content"
      skipLabel="Skip to registration form"
      brandTo="/login"
      navActions={navActions}
      backdrop={backdrop}
      pageClassName="civic-page-auth register-page"
    >
      <div className="civic-auth-grid civic-auth-grid-register">
        <div className="civic-editorial">
          <span className="civic-editorial-eyebrow">RESIDENT REGISTRATION · CABUYAO</span>
          <h1>One resident profile for HAIN services.</h1>
          <p className="civic-editorial-lead">
            Register once to check live daily slots and receive automatic vulnerable-sector priority
            across community health programs.
          </p>

          <dl className="civic-spec-list">
            <div className="civic-spec-row">
              <dt>Sector priority</dt>
              <dd>+20 for Senior Citizens (60+), PWDs &amp; Pregnant Patients; +0 Regular</dd>
            </div>
            <div className="civic-spec-row">
              <dt>Verification</dt>
              <dd>Valid IDs and medical assistance documents are verified in person</dd>
            </div>
            <div className="civic-spec-row">
              <dt>Emergency care</dt>
              <dd>Life-threatening emergencies bypass online scheduling for immediate care</dd>
            </div>
          </dl>
        </div>

        <section className="civic-card" aria-labelledby="register-heading">
          <div className="civic-card-header">
            <span className="civic-card-kicker">RESIDENT PORTAL</span>
            <h2 id="register-heading">Create Resident Account</h2>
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
            aria-labelledby="register-heading"
          >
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
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  maxLength={120}
                  aria-invalid={fieldErrors.email ? 'true' : undefined}
                  aria-describedby={fieldErrors.email ? 'reg-email-server-error' : undefined}
                  data-error="reg-email-error"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="name@example.com"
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
                <label htmlFor="contact_number">Contact Number (PH Mobile)</label>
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
                    fieldErrors.contact_number ? 'reg-phone-server-error' : undefined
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
                aria-invalid={fieldErrors.barangay ? 'true' : undefined}
                aria-describedby={fieldErrors.barangay ? 'reg-barangay-server-error' : undefined}
                value={form.barangay}
                onChange={(e) => updateField('barangay', e.target.value)}
              >
                {CABUYAO_BARANGAYS.map((brgy) => (
                  <option key={brgy} value={brgy}>
                    {brgy}
                  </option>
                ))}
              </select>
              {fieldErrors.barangay && (
                <div id="reg-barangay-server-error" className="field-error">
                  {fieldErrors.barangay[0]}
                </div>
              )}
            </div>

            <fieldset
              className="sector-fieldset"
              aria-describedby={fieldErrors.sector_type ? 'reg-sector-server-error' : undefined}
            >
              <legend className="sector-legend">
                Sector Classification (Priority-Index Weight)
              </legend>
              <div className="sector-grid">
                {SECTOR_OPTIONS.map((option) => {
                  const isSelected = form.sector_type === option.value
                  return (
                    <label
                      key={option.value}
                      className={`sector-option-radio ${isSelected ? 'active' : ''}`}
                    >
                      <input
                        type="radio"
                        name="sector_type"
                        value={option.value}
                        checked={isSelected}
                        onChange={(e) => updateField('sector_type', e.target.value)}
                        className="sector-radio-input"
                      />
                      <span className="sector-radio-body">
                        <span className="sector-option-title">
                          <span>{option.label}</span>
                          <span className="badge badge-teal">{option.weight}</span>
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
              {fieldErrors.sector_type && (
                <div id="reg-sector-server-error" className="field-error">
                  {fieldErrors.sector_type[0]}
                </div>
              )}
            </fieldset>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="new-password">New Password (min. 8 characters)</label>
                <div className="password-wrap">
                  <input
                    id="new-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    enterKeyHint="next"
                    aria-invalid={fieldErrors.password ? 'true' : undefined}
                    aria-describedby={fieldErrors.password ? 'reg-password-server-error' : undefined}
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
                <div className="password-wrap">
                  <input
                    ref={confirmPasswordRef}
                    id="password_confirmation"
                    name="password_confirmation"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    enterKeyHint="done"
                    aria-invalid={fieldErrors.password_confirmation ? 'true' : undefined}
                    aria-describedby={
                      fieldErrors.password_confirmation ? 'reg-confirm-server-error' : undefined
                    }
                    data-error="reg-confirm-error"
                    value={form.password_confirmation}
                    onChange={(e) => updateField('password_confirmation', e.target.value)}
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    aria-pressed={showConfirmPassword}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                  >
                    {showConfirmPassword ? (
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
                <div id="reg-confirm-error" className="error-msg">
                  Passwords must match and be at least 8 characters long.
                </div>
                {fieldErrors.password_confirmation && (
                  <div id="reg-confirm-server-error" className="field-error">
                    {fieldErrors.password_confirmation[0]}
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full civic-submit-btn"
              disabled={submitting}
            >
              {submitting ? 'Creating account...' : 'Create Resident Account'}
            </button>
          </form>

          <p className="civic-card-footer-prompt">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </section>
      </div>
    </PublicPageShell>
  )
}
