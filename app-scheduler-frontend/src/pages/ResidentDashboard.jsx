import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  FileCheck2,
  Printer,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import hainLogo from '../assets/hain-logo.png'
import { FacilityBanner } from '../components/FacilityBanner'
import { ModalDialog } from '../components/ModalDialog'
import { PortalLayout } from '../components/PortalLayout'
import {
  AID_STATUS_LABELS,
  APPOINTMENT_STATUS_LABELS,
  ASSISTANCE_LABELS,
  ASSISTANCE_OPTIONS,
  CATEGORY_LABELS,
  SECTOR_LABELS,
  URGENCY_LABELS,
  URGENCY_OPTIONS,
} from '../constants/cabuyao'
import { useAuth } from '../context/useAuth'
import { apiRequest } from '../lib/api'
import {
  addMonthsIsoDate,
  formatBarangay,
  formatManilaDate,
  isIsoDateString,
} from '../lib/format'

function isAntiRabiesService(service) {
  return Boolean(service?.service_name?.toLowerCase().includes('anti-rabies'))
}

export function ResidentDashboard() {
  const { user } = useAuth()
  const location = useLocation()
  const accessDenied = location.state?.accessDenied || ''
  const today = formatManilaDate()
  const maxBookingDate = addMonthsIsoDate(today, 6)

  const [selectedDate, setSelectedDate] = useState(() => formatManilaDate())
  const [category, setCategory] = useState('all')
  const [services, setServices] = useState([])
  const [dashboard, setDashboard] = useState(null)
  const [loadedKey, setLoadedKey] = useState('')
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  // Booking modal state
  const [bookingService, setBookingService] = useState(null)
  const [urgencyLevel, setUrgencyLevel] = useState('routine')
  const [assistanceType, setAssistanceType] = useState('diagnostic_fee_waiver')
  const [patientNotes, setPatientNotes] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [submittingBooking, setSubmittingBooking] = useState(false)

  const [refreshKey, setRefreshKey] = useState(0)

  // Printable slip modal state
  const [slipAppointment, setSlipAppointment] = useState(null)

  // Cancellation confirmation & in-flight guard state
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancellingId, setCancellingId] = useState(null)
  const [cancelError, setCancelError] = useState('')

  const isValidDate = isIsoDateString(selectedDate)
  const isPastDate = isValidDate && selectedDate < today
  const isBeyondBookingWindow = isValidDate && selectedDate > maxBookingDate
  const requestKey = `${selectedDate}|${refreshKey}`
  const loading = isValidDate && loadedKey !== requestKey

  useEffect(() => {
    if (!isValidDate) return
    let active = true
    Promise.all([
      apiRequest(`/api/services?date=${encodeURIComponent(selectedDate)}`),
      apiRequest('/api/resident/dashboard'),
    ])
      .then(([servicesRes, dashRes]) => {
        if (!active) return
        setServices(servicesRes.services || [])
        setDashboard(dashRes)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setServices([])
        setError(err.message || 'Failed to load service slots.')
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [isValidDate, requestKey, selectedDate])

  function openBookingModal(service) {
    setBookingService(service)
    setUrgencyLevel(isAntiRabiesService(service) ? 'animal_bite_day0' : 'routine')
    setAssistanceType('diagnostic_fee_waiver')
    setPatientNotes('')
    setBookingError('')
  }

  async function handleBookSubmit(event) {
    event.preventDefault()
    if (!bookingService) return
    setBookingError('')
    setSubmittingBooking(true)
    try {
      const effectiveUrgency =
        !isAntiRabiesService(bookingService) && urgencyLevel === 'animal_bite_day0'
          ? 'routine'
          : urgencyLevel
      const payload = {
        service_id: bookingService.service_id,
        appointment_date: selectedDate,
        urgency_level: effectiveUrgency,
        patient_notes: patientNotes || null,
        ...(bookingService.service_category === 'medical_aid' ? { assistance_type: assistanceType } : {}),
      }
      const res = await apiRequest('/api/appointments', { method: 'POST', body: payload })
      setBookingService(null)
      setStatusMessage(
        `Appointment booked! Reference code: ${res.appointment.reference_code} (Priority Score: ${res.appointment.priority_score}).`,
      )
      setSlipAppointment(res.appointment)
      setRefreshKey((k) => k + 1)
    } catch (err) {
      setBookingError(err.message || 'Unable to book slot.')
      if (err.status === 422) {
        setRefreshKey((k) => k + 1)
      }
    } finally {
      setSubmittingBooking(false)
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget || cancellingId !== null) return
    const appointmentId = cancelTarget.appointment_id
    setCancellingId(appointmentId)
    setCancelError('')
    setError('')
    setStatusMessage('')
    try {
      await apiRequest(`/api/appointments/${appointmentId}/cancel`, { method: 'PATCH' })
      setCancelTarget(null)
      setStatusMessage(
        `Appointment ${cancelTarget.reference_code} cancelled and daily slot released.`,
      )
      setRefreshKey((k) => k + 1)
    } catch (err) {
      setCancelError(err.message || 'Unable to cancel appointment.')
    } finally {
      setCancellingId(null)
    }
  }

  const filteredServices =
    category === 'all' ? services : services.filter((item) => item.service_category === category)

  const availableUrgencyOptions = isAntiRabiesService(bookingService)
    ? URGENCY_OPTIONS
    : URGENCY_OPTIONS.filter((item) => item.value !== 'animal_bite_day0')
  const effectiveUrgencyLevel = availableUrgencyOptions.some((item) => item.value === urgencyLevel)
    ? urgencyLevel
    : 'routine'
  const selectedUrgencyPoints =
    availableUrgencyOptions.find((item) => item.value === effectiveUrgencyLevel)?.points ?? 10
  const previewScore = selectedUrgencyPoints + (user?.sector_weight ?? 0)
  const appointments = dashboard?.appointments || []

  return (
    <PortalLayout title="Resident Portal · Cabuyao HAIN Center">
      {accessDenied && (
        <div className="alert alert-warning no-print" role="alert">
          <ShieldAlert size={18} aria-hidden="true" />
          <span>{accessDenied}</span>
        </div>
      )}

      {statusMessage && (
        <div className="alert alert-success no-print" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      <FacilityBanner
        eyebrow="CITY OF CABUYAO · HAIN CENTER"
        title="Resident Health Service Board"
        description="Live daily remaining slots across diagnostic imaging, anti-rabies vaccination, and medical assistance programs."
        label="Cabuyao HAIN Center facility overview"
        controls={
          <div className="field">
            <label htmlFor="slot-date">Booking &amp; Slot Date</label>
            <input
              id="slot-date"
              type="date"
              min={today}
              max={maxBookingDate}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        }
      />

      <div className="kpi-grid no-print">
        <div className="card">
          <div className="kpi-label">Resident Sector</div>
          <div className="kpi-value" style={{ fontSize: 20 }}>
            {SECTOR_LABELS[user?.sector_type] || user?.sector_type}
          </div>
          <div className="kpi-sub">
            Priority Sector Weight: <strong>+{user?.sector_weight ?? 0}</strong>
          </div>
        </div>

        <div className="card">
          <div className="kpi-label">Barangay</div>
          <div className="kpi-value" style={{ fontSize: 20 }}>
            {user?.barangay}
          </div>
          <div className="kpi-sub">City of Cabuyao, Laguna</div>
        </div>

        <div className="card">
          <div className="kpi-label">Active Appointments</div>
          <div className="kpi-value">{dashboard?.active_appointments_count ?? 0}</div>
          <div className="kpi-sub">Total history: {appointments.length}</div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger no-print" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="toolbar no-print">
        <div className="filter-pills" role="group" aria-label="Filter services by category">
          {['all', 'diagnostics', 'vaccination', 'medical_aid'].map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={category === key}
              className={`pill-btn ${category === key ? 'active' : ''}`}
              onClick={() => setCategory(key)}
            >
              {key === 'all' ? `All Services (${services.length})` : CATEGORY_LABELS[key]}
            </button>
          ))}
        </div>
        <span
          role="status"
          aria-live="polite"
          style={{ fontSize: 13, color: 'var(--text-muted)', display: 'inline-flex', gap: 6, alignItems: 'center' }}
        >
          <Calendar size={15} aria-hidden="true" /> Remaining slots for{' '}
          <strong>{selectedDate}</strong>
        </span>
      </div>

      {!isValidDate ? (
        <div className="card no-print" role="status">
          Select a valid booking date to view available service slots.
        </div>
      ) : loading ? (
        <div className="card no-print" role="status" aria-busy="true">
          Loading live HAIN Center service capacities for {selectedDate}...
        </div>
      ) : (
        <div className="services-grid no-print">
          {filteredServices.map((service) => {
            const isFull = service.remaining_slots <= 0
            return (
              <article key={service.service_id} className="service-card">
                <div className="service-top">
                  <h3>{service.service_name}</h3>
                  <span className="badge badge-blue">
                    {CATEGORY_LABELS[service.service_category] || service.service_category}
                  </span>
                </div>

                <div className="slot-row">
                  <label htmlFor={`slot-progress-${service.service_id}`}>Remaining Slots</label>
                  <strong style={{ color: isFull ? 'var(--danger)' : 'var(--text)' }}>
                    {service.remaining_slots} / {service.daily_capacity}
                  </strong>
                </div>
                <progress
                  id={`slot-progress-${service.service_id}`}
                  className={`slot-progress ${isFull ? 'slot-progress-full' : ''}`}
                  max={service.daily_capacity}
                  value={service.remaining_slots}
                />

                <div className="req-note">
                  <div style={{ fontWeight: 700, marginBottom: 4, display: 'flex', gap: 6, alignItems: 'center' }}>
                    <FileCheck2 size={14} aria-hidden="true" /> Required Documents
                  </div>
                  {service.requirements_note}
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  disabled={isFull || isPastDate || isBeyondBookingWindow}
                  onClick={() => openBookingModal(service)}
                >
                  <CalendarPlus size={16} aria-hidden="true" />
                  {isPastDate
                    ? 'Past date (cannot book)'
                    : isBeyondBookingWindow
                      ? 'Beyond 6-month booking window'
                      : isFull
                        ? 'Daily capacity reached'
                        : `Book for ${selectedDate}`}
                </button>
              </article>
            )
          })}
        </div>
      )}

      {/* My Appointments & Medical Aid Checklist Tracking */}
      <section className="card no-print" style={{ marginTop: 28 }}>
        <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>My Scheduled Appointments &amp; Document Status</h2>
        {appointments.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            You have no appointments yet. Select a health service above to book your slot and
            receive a reference code.
          </p>
        ) : (
          <div className="appointments-list">
            {appointments.map((appt) => {
              const aid = appt.medical_aid_request
              return (
                <div key={appt.appointment_id} className="appointment-row">
                  <div className="appointment-main">
                    <div className="appointment-header-line">
                      <code className="ref-code">{appt.reference_code}</code>
                      <strong>{appt.service?.service_name}</strong>
                      <span className="badge badge-amber">P = {appt.priority_score}</span>
                      <span
                        className={`badge ${
                          appt.status === 'completed'
                            ? 'badge-green'
                            : appt.status === 'no_show' || appt.status === 'cancelled'
                              ? 'badge-red'
                              : 'badge-blue'
                        }`}
                      >
                        {APPOINTMENT_STATUS_LABELS[appt.status] || appt.status}
                      </span>
                    </div>

                    <div className="appointment-meta">
                      Date: <strong>{String(appt.appointment_date).slice(0, 10)}</strong> · Urgency:{' '}
                      <span>{URGENCY_LABELS[appt.urgency_level] || appt.urgency_level}</span>
                      {appt.patient_notes && <> · Notes: {appt.patient_notes}</>}
                    </div>

                    {aid && (
                      <div className="aid-feedback-box">
                        <div className="aid-feedback-top">
                          <span>
                            Medical Aid Checklist (
                            <strong>
                              {ASSISTANCE_LABELS[aid.assistance_type] || aid.assistance_type}
                            </strong>
                            ):
                          </span>
                          <span
                            className={`badge ${
                              aid.aid_status === 'verified_approved'
                                ? 'badge-green'
                                : aid.aid_status === 'incomplete_docs'
                                  ? 'badge-red'
                                  : 'badge-amber'
                            }`}
                          >
                            {AID_STATUS_LABELS[aid.aid_status] || aid.aid_status}
                          </span>
                        </div>
                        <div className="aid-pills">
                          <span className={`doc-chip ${aid.has_valid_id ? 'ok' : 'missing'}`}>
                            {aid.has_valid_id ? '✓' : '✕'} Valid ID
                          </span>
                          <span className={`doc-chip ${aid.has_barangay_indigency ? 'ok' : 'missing'}`}>
                            {aid.has_barangay_indigency ? '✓' : '✕'} Barangay Indigency
                          </span>
                          <span className={`doc-chip ${aid.has_medical_abstract ? 'ok' : 'missing'}`}>
                            {aid.has_medical_abstract ? '✓' : '✕'} Medical Abstract
                          </span>
                        </div>
                        {aid.aid_status === 'incomplete_docs' && aid.missing_requirements?.length > 0 && (
                          <div className="field-error" style={{ marginTop: 6 }}>
                            <strong>Missing required document(s):</strong>{' '}
                            {aid.missing_requirements.join(', ')}.
                          </div>
                        )}
                        {aid.staff_remarks && (
                          <div
                            className={aid.aid_status === 'incomplete_docs' ? 'field-error' : ''}
                            style={{
                              marginTop: 6,
                              color:
                                aid.aid_status === 'incomplete_docs'
                                  ? 'var(--danger)'
                                  : 'var(--text-muted)',
                            }}
                          >
                            <strong>Staff note:</strong> {aid.staff_remarks}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="appointment-actions">
                    {appt.status !== 'cancelled' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setSlipAppointment(appt)}
                      >
                        <Printer size={15} aria-hidden="true" /> Print Slip
                      </button>
                    )}
                    {appt.status === 'confirmed' && (
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        disabled={cancellingId === appt.appointment_id}
                        onClick={() => {
                          setCancelError('')
                          setCancelTarget(appt)
                        }}
                      >
                        <XCircle size={15} aria-hidden="true" />{' '}
                        {cancellingId === appt.appointment_id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Native <dialog> Booking Modal */}
      <ModalDialog
        open={Boolean(bookingService)}
        title={bookingService ? `Book ${bookingService.service_name}` : 'Book Appointment'}
        onClose={() => setBookingService(null)}
      >
        {bookingService && (
          <form className="form-grid" onSubmit={handleBookSubmit}>
            <div className="alert alert-info" style={{ marginBottom: 4 }}>
              <span>
                <strong>Date:</strong> {selectedDate} · <strong>Remaining Slots:</strong>{' '}
                {bookingService.remaining_slots} / {bookingService.daily_capacity}
              </span>
            </div>

            {bookingError && (
              <div className="alert alert-danger" role="alert">
                <AlertTriangle size={18} aria-hidden="true" />
                <span>{bookingError}</span>
              </div>
            )}

            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                Clinical Urgency Level (W_urgency)
              </legend>
              <div className="form-grid" style={{ gap: 8 }}>
                {availableUrgencyOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={effectiveUrgencyLevel === option.value}
                    className={`sector-option ${effectiveUrgencyLevel === option.value ? 'active' : ''}`}
                    onClick={() => setUrgencyLevel(option.value)}
                  >
                    <div className="sector-option-title">
                      <span>{option.label}</span>
                      <span className="badge badge-amber">{option.weight}</span>
                    </div>
                    <div className="sector-option-desc">{option.description}</div>
                  </button>
                ))}
              </div>
            </fieldset>

            {bookingService.service_category === 'medical_aid' && (
              <div className="field">
                <label htmlFor="assistance-type">Medical Assistance Type</label>
                <select
                  id="assistance-type"
                  value={assistanceType}
                  onChange={(e) => setAssistanceType(e.target.value)}
                >
                  {ASSISTANCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="field">
              <label htmlFor="patient-notes">Patient Notes (Optional)</label>
              <input
                id="patient-notes"
                type="text"
                maxLength={255}
                value={patientNotes}
                onChange={(e) => setPatientNotes(e.target.value)}
                placeholder="e.g. Referral from Brgy. Health Center, Day-0 bite date..."
              />
            </div>

            <div className="score-preview">
              <div>
                <strong>Estimated Priority-Index Score</strong>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Urgency (+{selectedUrgencyPoints}) + Sector (+{user?.sector_weight ?? 0})
                </div>
              </div>
              <span className="badge badge-teal" style={{ fontSize: 14, padding: '6px 12px' }}>
                P = {previewScore}
              </span>
            </div>

            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
              Appointments reserve a date-based queue slot (no guaranteed clock time).
              Life-threatening emergencies bypass online scheduling.
            </p>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setBookingService(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submittingBooking}>
                {submittingBooking ? 'Confirming Slot...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Native <dialog> Printable Booking Slip */}
      <ModalDialog
        open={Boolean(slipAppointment)}
        title="Printable HAIN Center Booking Slip"
        onClose={() => setSlipAppointment(null)}
        className="print-slip-dialog"
      >
        {slipAppointment && (
          <div className="booking-slip">
            <div className="slip-brand">
              <img src={hainLogo} alt="HAIN Center Logo" width="162" height="104" style={{ height: 48, width: 'auto' }} />
              <div>
                <strong>City of Cabuyao — HAIN Center</strong>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Official Priority Appointment Booking Slip
                </div>
              </div>
            </div>

            <div className="slip-ref-banner">
              <span>REFERENCE CODE</span>
              <strong>{slipAppointment.reference_code}</strong>
            </div>

            <dl className="slip-grid">
              <div>
                <dt>Patient</dt>
                <dd>{user?.full_name}</dd>
              </div>
              <div>
                <dt>Barangay / Sector</dt>
                <dd>
                  {formatBarangay(user?.barangay)} (
                  {SECTOR_LABELS[user?.sector_type] || user?.sector_type})
                </dd>
              </div>
              <div>
                <dt>Health Service</dt>
                <dd>{slipAppointment.service?.service_name}</dd>
              </div>
              <div>
                <dt>Appointment Date</dt>
                <dd>{String(slipAppointment.appointment_date).slice(0, 10)}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  {APPOINTMENT_STATUS_LABELS[slipAppointment.status] || slipAppointment.status}
                </dd>
              </div>
              <div>
                <dt>Priority-Index Score</dt>
                <dd>
                  <strong>P = {slipAppointment.priority_score}</strong> (
                  {URGENCY_LABELS[slipAppointment.urgency_level] || slipAppointment.urgency_level})
                </dd>
              </div>
              <div>
                <dt>Required Physical Documents</dt>
                <dd>{slipAppointment.service?.requirements_note}</dd>
              </div>
              {slipAppointment.medical_aid_request && (
                <div>
                  <dt>Medical Aid Request</dt>
                  <dd>
                    {ASSISTANCE_LABELS[slipAppointment.medical_aid_request.assistance_type] ||
                      slipAppointment.medical_aid_request.assistance_type}{' '}
                    (
                    {AID_STATUS_LABELS[slipAppointment.medical_aid_request.aid_status] ||
                      slipAppointment.medical_aid_request.aid_status}
                    )
                  </dd>
                </div>
              )}
            </dl>

            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
              Date-based queue (ordered by Priority Index, then booking time). Present required
              physical documents to Health Center Staff upon arrival.
            </p>

            <div className="modal-actions no-print">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSlipAppointment(null)}
              >
                Close
              </button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                <Printer size={16} aria-hidden="true" /> Print Booking Slip
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Native <dialog> Confirm Appointment Cancellation */}
      <ModalDialog
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        onClose={() => setCancelTarget(null)}
      >
        {cancelTarget && (
          <div className="form-grid">
            <p style={{ margin: 0, fontSize: 14 }}>
              Cancel your <strong>{cancelTarget.service?.service_name}</strong> appointment (
              <code>{cancelTarget.reference_code}</code>) on{' '}
              <strong>{String(cancelTarget.appointment_date).slice(0, 10)}</strong>? Your daily slot
              will be released immediately.
            </p>

            {cancelError && (
              <div className="alert alert-danger" role="alert" style={{ marginBottom: 0 }}>
                <AlertTriangle size={18} aria-hidden="true" />
                <span>{cancelError}</span>
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                autoFocus
                onClick={() => setCancelTarget(null)}
              >
                Keep Appointment
              </button>
              <button
                type="button"
                className="btn btn-danger-outline"
                disabled={cancellingId === cancelTarget.appointment_id}
                onClick={handleConfirmCancel}
              >
                {cancellingId === cancelTarget.appointment_id
                  ? 'Cancelling...'
                  : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </PortalLayout>
  )
}
