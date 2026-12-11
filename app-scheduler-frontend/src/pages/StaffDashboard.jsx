import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { FacilityBanner } from '../components/FacilityBanner'
import { ModalDialog } from '../components/ModalDialog'
import { PortalLayout } from '../components/PortalLayout'
import {
  AID_STATUS_LABELS,
  APPOINTMENT_STATUS_LABELS,
  ASSISTANCE_LABELS,
  SECTOR_LABELS,
  URGENCY_LABELS,
} from '../constants/cabuyao'
import { apiRequest } from '../lib/api'
import { formatBarangay, formatLocalDate, formatLocalTime, isIsoDateString } from '../lib/format'

const STAFF_QUEUE_LABELS = {
  '--label-2': '"Reference"',
  '--label-3': '"Patient"',
  '--label-4': '"Service"',
  '--label-5': '"Status & Aid"',
  '--label-6': '"Actions"',
}

export function StaffDashboard() {
  const location = useLocation()
  const accessDenied = location.state?.accessDenied || ''

  const [selectedDate, setSelectedDate] = useState(() => formatLocalDate())
  const [queueFilter, setQueueFilter] = useState('all')
  const [queueData, setQueueData] = useState(null)
  const [loadedKey, setLoadedKey] = useState('')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busyId, setBusyId] = useState(null)

  // Medical Aid checklist modal state
  const [editingAid, setEditingAid] = useState(null)
  const [aidForm, setAidForm] = useState({
    has_valid_id: false,
    has_barangay_indigency: false,
    has_medical_abstract: false,
    staff_remarks: '',
    aid_status: 'pending_review',
  })
  const [aidError, setAidError] = useState('')
  const [savingAid, setSavingAid] = useState(false)

  // Staff cancellation confirmation modal state
  const [cancellingItem, setCancellingItem] = useState(null)
  const [cancelError, setCancelError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const isValidDate = isIsoDateString(selectedDate)
  const requestKey = `${selectedDate}|${refreshKey}`
  const loading = isValidDate && loadedKey !== requestKey

  useEffect(() => {
    if (!isValidDate) return
    let active = true
    apiRequest(`/api/staff/queue?date=${encodeURIComponent(selectedDate)}`)
      .then((res) => {
        if (!active) return
        setQueueData(res)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setQueueData(null)
        setError(err.message || 'Failed to load staff queue.')
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey)
      })
    return () => {
      active = false
    }
  }, [isValidDate, requestKey, selectedDate])

  async function handleStatusUpdate(appointmentId, status) {
    setBusyId(appointmentId)
    setError('')
    setFeedback('')
    try {
      await apiRequest(`/api/staff/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        body: { status },
      })
      setFeedback(`Updated appointment disposition to "${APPOINTMENT_STATUS_LABELS[status]}".`)
      setRefreshKey((k) => k + 1)
    } catch (err) {
      setError(err.message || 'Failed to update appointment status.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleConfirmCancel() {
    if (!cancellingItem) return
    const appointmentId = cancellingItem.appointment_id
    setBusyId(appointmentId)
    setCancelError('')
    setFeedback('')
    try {
      await apiRequest(`/api/staff/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        body: { status: 'cancelled' },
      })
      setCancellingItem(null)
      setFeedback(`Cancelled appointment ${cancellingItem.reference_code} and released daily slot.`)
      setRefreshKey((k) => k + 1)
    } catch (err) {
      setCancelError(err.message || 'Failed to cancel appointment.')
    } finally {
      setBusyId(null)
    }
  }

  function openAidModal(appointment) {
    const aid = appointment.medical_aid_request
    if (!aid) return
    setAidError('')
    setEditingAid({ appointment, aid })
    setAidForm({
      has_valid_id: Boolean(aid.has_valid_id),
      has_barangay_indigency: Boolean(aid.has_barangay_indigency),
      has_medical_abstract: Boolean(aid.has_medical_abstract),
      staff_remarks: aid.staff_remarks || '',
      aid_status: aid.aid_status || 'pending_review',
    })
  }

  function updateAidCheckbox(field, checked) {
    setAidForm((prev) => {
      const next = { ...prev, [field]: checked }
      const allChecked =
        next.has_valid_id && next.has_barangay_indigency && next.has_medical_abstract
      if (allChecked && next.aid_status === 'incomplete_docs') {
        next.aid_status = 'verified_approved'
      } else if (!allChecked && next.aid_status === 'verified_approved') {
        next.aid_status = 'incomplete_docs'
      }
      return next
    })
  }

  async function handleAidSubmit(event) {
    event.preventDefault()
    if (!editingAid) return
    setSavingAid(true)
    setAidError('')
    try {
      await apiRequest(`/api/staff/medical-aid/${editingAid.aid.aid_id}`, {
        method: 'PATCH',
        body: aidForm,
      })
      setEditingAid(null)
      setFeedback('Medical aid requirement checklist updated.')
      setRefreshKey((k) => k + 1)
    } catch (err) {
      setAidError(err.message || 'Failed to update medical aid checklist.')
    } finally {
      setSavingAid(false)
    }
  }

  const queue = queueData?.queue || []
  const confirmedCount = queue.filter((item) => item.status === 'confirmed').length
  const completedCount = queue.filter((item) => item.status === 'completed').length
  const aidReviewCount = queue.filter(
    (item) => item.medical_aid_request && item.medical_aid_request.aid_status !== 'verified_approved',
  ).length
  const filteredQueue = queue.filter((item) => {
    if (queueFilter === 'confirmed') return item.status === 'confirmed'
    if (queueFilter === 'completed') return item.status === 'completed'
    if (queueFilter === 'no_show') return item.status === 'no_show'
    if (queueFilter === 'medical_aid') return Boolean(item.medical_aid_request)
    return true
  })

  return (
    <PortalLayout title="Health Staff Queue · Cabuyao HAIN Center">
      {accessDenied && (
        <div className="alert alert-warning" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{accessDenied}</span>
        </div>
      )}

      {feedback && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      <FacilityBanner
        eyebrow="HEALTH STAFF PORTAL · CABUYAO HAIN CENTER"
        title="Health Staff Priority Queue"
        description="Ordered by Priority-Index score (Day-0 Bite +40, Urgent +25, Routine +10, Senior/PWD/Pregnant +20), then FIFO booking time."
        label="Health staff priority queue overview"
        controls={
          <div className="field">
            <label htmlFor="queue-date">Queue Date</label>
            <input
              id="queue-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        }
      />

      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Total Queued</div>
          <div className="kpi-value">{queueData?.total_in_queue ?? 0}</div>
          <div className="kpi-sub">Active slots on {selectedDate}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Confirmed (Waiting)</div>
          <div className="kpi-value">{confirmedCount}</div>
          <div className="kpi-sub">Pending disposition</div>
        </div>
        <div className="card">
          <div className="kpi-label">Completed</div>
          <div className="kpi-value">{completedCount}</div>
          <div className="kpi-sub">Served on {selectedDate}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Aid Docs To Verify</div>
          <div className="kpi-value">{aidReviewCount}</div>
          <div className="kpi-sub">Pending or incomplete checklists</div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="card">
        <div className="toolbar" style={{ marginBottom: 12 }}>
          <h2
            id="staff-queue-heading"
            style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <ClipboardList size={18} aria-hidden="true" /> Daily Queue ({filteredQueue.length}
            {queueFilter !== 'all' ? ` of ${queue.length}` : ''})
          </h2>

          <div className="filter-pills" role="group" aria-label="Filter queue by status">
            {[
              { id: 'all', label: 'All' },
              { id: 'confirmed', label: 'Confirmed' },
              { id: 'completed', label: 'Completed' },
              { id: 'no_show', label: 'No-Show' },
              { id: 'medical_aid', label: 'Medical Aid' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                aria-pressed={queueFilter === pill.id}
                className={`pill-btn ${queueFilter === pill.id ? 'active' : ''}`}
                onClick={() => setQueueFilter(pill.id)}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {!isValidDate ? (
          <p role="status" style={{ color: 'var(--text-muted)', margin: '8px 0 0' }}>
            Select a valid queue date to view scheduled appointments.
          </p>
        ) : loading ? (
          <p role="status" aria-busy="true" style={{ color: 'var(--text-muted)' }}>
            Loading priority-sorted queue for {selectedDate}...
          </p>
        ) : filteredQueue.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', margin: '8px 0 0' }}>
            {queue.length === 0
              ? `No active appointments queued for ${selectedDate}.`
              : 'No appointments match the selected filter.'}
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="staff-queue-caption"
            className="table-wrapper"
          >
            <table className="responsive-table" style={STAFF_QUEUE_LABELS}>
              <caption id="staff-queue-caption" className="visually-hidden">
                Priority-sorted daily patient queue for {selectedDate}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Priority</th>
                  <th scope="col">Reference</th>
                  <th scope="col">Patient</th>
                  <th scope="col">Service</th>
                  <th scope="col">Status &amp; Aid</th>
                  <th scope="col">Disposition Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQueue.map((item) => {
                  const aid = item.medical_aid_request
                  return (
                    <tr key={item.appointment_id}>
                      <th scope="row">
                        <span className="badge badge-amber">P = {item.priority_score}</span>
                      </th>
                      <td>
                        <code>{item.reference_code}</code>
                        {item.created_at && (
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            Booked {formatLocalTime(item.created_at)}
                          </div>
                        )}
                      </td>
                      <td>
                        <strong>{item.patient?.full_name}</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {formatBarangay(item.patient?.barangay)} ·{' '}
                          {SECTOR_LABELS[item.patient?.sector_type] || item.patient?.sector_type}
                        </div>
                        {item.patient?.contact_number && (
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {item.patient.contact_number}
                          </div>
                        )}
                      </td>
                      <td>
                        <strong>{item.service?.service_name}</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {URGENCY_LABELS[item.urgency_level] || item.urgency_level}
                        </div>
                        {item.patient_notes && (
                          <div style={{ fontSize: 11, color: 'var(--text)', marginTop: 2 }}>
                            Note: {item.patient_notes}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <span
                            className={`badge ${
                              item.status === 'completed'
                                ? 'badge-green'
                                : item.status === 'no_show'
                                  ? 'badge-red'
                                  : 'badge-blue'
                            }`}
                            style={{ width: 'fit-content' }}
                          >
                            {APPOINTMENT_STATUS_LABELS[item.status] || item.status}
                          </span>
                          {aid && (
                            <span
                              className={`badge ${
                                aid.aid_status === 'verified_approved'
                                  ? 'badge-green'
                                  : aid.aid_status === 'incomplete_docs'
                                    ? 'badge-red'
                                    : 'badge-amber'
                              }`}
                              style={{ width: 'fit-content' }}
                            >
                              Aid: {AID_STATUS_LABELS[aid.aid_status] || aid.aid_status}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={
                              busyId === item.appointment_id ||
                              item.status === 'completed' ||
                              item.status === 'cancelled'
                            }
                            onClick={() => handleStatusUpdate(item.appointment_id, 'completed')}
                          >
                            Completed
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            disabled={
                              busyId === item.appointment_id ||
                              item.status === 'no_show' ||
                              item.status === 'cancelled'
                            }
                            onClick={() => handleStatusUpdate(item.appointment_id, 'no_show')}
                          >
                            No-Show
                          </button>
                          {item.status !== 'confirmed' && item.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              disabled={busyId === item.appointment_id}
                              onClick={() => handleStatusUpdate(item.appointment_id, 'confirmed')}
                            >
                              <RotateCcw size={13} aria-hidden="true" /> Confirmed
                            </button>
                          )}
                          {item.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              disabled={busyId === item.appointment_id}
                              onClick={() => {
                                setCancelError('')
                                setCancellingItem(item)
                              }}
                            >
                              <XCircle size={13} aria-hidden="true" /> Cancel
                            </button>
                          )}
                          {aid && item.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openAidModal(item)}
                            >
                              <ClipboardCheck size={14} aria-hidden="true" /> Checklist
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Native <dialog> 3-Item Medical Aid Checklist Verifier (TC-04) */}
      <ModalDialog
        open={Boolean(editingAid)}
        title="Verify Medical Aid Requirements"
        onClose={() => setEditingAid(null)}
      >
        {editingAid && (
          <form className="form-grid" onSubmit={handleAidSubmit}>
            <div className="alert alert-info" style={{ marginBottom: 4 }}>
              <span>
                <strong>{editingAid.appointment.patient?.full_name}</strong> ·{' '}
                <code>{editingAid.appointment.reference_code}</code> (
                {ASSISTANCE_LABELS[editingAid.aid.assistance_type] ||
                  editingAid.aid.assistance_type}
                )
              </span>
            </div>

            {aidError && (
              <div className="alert alert-danger" role="alert" style={{ marginBottom: 0 }}>
                <AlertTriangle size={18} aria-hidden="true" />
                <span>{aidError}</span>
              </div>
            )}

            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
                Physical Document Checklist
              </legend>
              <div className="checklist-group">
                <label className="checklist-item">
                  <input
                    type="checkbox"
                    checked={aidForm.has_valid_id}
                    onChange={(e) => updateAidCheckbox('has_valid_id', e.target.checked)}
                  />
                  <span>Valid Government / Cabuyao Resident ID presented</span>
                </label>

                <label className="checklist-item">
                  <input
                    type="checkbox"
                    checked={aidForm.has_barangay_indigency}
                    onChange={(e) => updateAidCheckbox('has_barangay_indigency', e.target.checked)}
                  />
                  <span>Barangay Indigency Certificate presented</span>
                </label>

                <label className="checklist-item">
                  <input
                    type="checkbox"
                    checked={aidForm.has_medical_abstract}
                    onChange={(e) => updateAidCheckbox('has_medical_abstract', e.target.checked)}
                  />
                  <span>Medical Abstract / Physician Prescription presented</span>
                </label>
              </div>
            </fieldset>

            <div className="field">
              <label htmlFor="aid-status">Verification Status</label>
              <span id="aid-status-hint" className="field-hint">
                All 3 documents must be checked to approve; at least 1 unchecked for Incomplete Docs.
              </span>
              <select
                id="aid-status"
                aria-describedby="aid-status-hint"
                value={aidForm.aid_status}
                onChange={(e) => setAidForm((prev) => ({ ...prev, aid_status: e.target.value }))}
              >
                <option value="pending_review">Pending Review</option>
                <option
                  value="verified_approved"
                  disabled={
                    !(
                      aidForm.has_valid_id &&
                      aidForm.has_barangay_indigency &&
                      aidForm.has_medical_abstract
                    )
                  }
                >
                  Verified &amp; Approved
                </option>
                <option
                  value="incomplete_docs"
                  disabled={
                    aidForm.has_valid_id &&
                    aidForm.has_barangay_indigency &&
                    aidForm.has_medical_abstract
                  }
                >
                  Incomplete Docs
                </option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="staff-remarks">Staff Remarks (Optional)</label>
              <input
                id="staff-remarks"
                maxLength={255}
                value={aidForm.staff_remarks}
                onChange={(e) => setAidForm((prev) => ({ ...prev, staff_remarks: e.target.value }))}
                placeholder="e.g. Missing signed Medical Abstract from attending physician"
              />
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setEditingAid(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={savingAid}>
                {savingAid ? 'Saving...' : 'Save Verification'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Native <dialog> Confirm Staff Cancellation */}
      <ModalDialog
        open={Boolean(cancellingItem)}
        title="Cancel Queued Appointment"
        onClose={() => setCancellingItem(null)}
      >
        {cancellingItem && (
          <div className="form-grid">
            <p style={{ margin: 0, fontSize: 14 }}>
              Cancel appointment <code>{cancellingItem.reference_code}</code> for{' '}
              <strong>{cancellingItem.patient?.full_name}</strong> (
              {cancellingItem.service?.service_name})? This removes the patient from the daily queue
              and releases their slot.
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
                onClick={() => setCancellingItem(null)}
              >
                Keep Appointment
              </button>
              <button
                type="button"
                className="btn btn-danger-outline"
                disabled={busyId === cancellingItem.appointment_id}
                onClick={handleConfirmCancel}
              >
                {busyId === cancellingItem.appointment_id ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </PortalLayout>
  )
}
