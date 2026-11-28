import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ModalDialog } from '../components/ModalDialog'
import { PortalLayout } from '../components/PortalLayout'
import { AID_STATUS_LABELS, APPOINTMENT_STATUS_LABELS } from '../constants/cabuyao'
import { apiRequest } from '../lib/api'
import { formatLocalDate, isIsoDateString } from '../lib/format'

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
  const [savingAid, setSavingAid] = useState(false)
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

  function openAidModal(appointment) {
    const aid = appointment.medical_aid_request
    if (!aid) return
    setEditingAid({ appointment, aid })
    setAidForm({
      has_valid_id: Boolean(aid.has_valid_id),
      has_barangay_indigency: Boolean(aid.has_barangay_indigency),
      has_medical_abstract: Boolean(aid.has_medical_abstract),
      staff_remarks: aid.staff_remarks || '',
      aid_status: aid.aid_status || 'pending_review',
    })
  }

  async function handleAidSubmit(event) {
    event.preventDefault()
    if (!editingAid) return
    setSavingAid(true)
    setError('')
    try {
      await apiRequest(`/api/staff/medical-aid/${editingAid.aid.aid_id}`, {
        method: 'PATCH',
        body: aidForm,
      })
      setEditingAid(null)
      setFeedback('Medical aid requirement checklist updated.')
      setRefreshKey((k) => k + 1)
    } catch (err) {
      setError(err.message || 'Failed to update medical aid checklist.')
    } finally {
      setSavingAid(false)
    }
  }

  return (
    <PortalLayout>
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

      <div className="page-header">
        <div>
          <h1>Health Staff Priority Queue</h1>
          <p>
            Ordered automatically by <code>priority_score DESC, created_at ASC</code> (clinical
            urgency + vulnerable sector weight + FIFO tie-breaker).
          </p>
        </div>

        <div className="field" style={{ minWidth: 185 }}>
          <label htmlFor="queue-date">Queue Date</label>
          <input
            id="queue-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </div>
      </div>

      <div className="alert alert-info">
        <ShieldCheck size={18} aria-hidden="true" />
        <span>
          <strong>Priority-Index Formula (SO 2):</strong> Animal Bite Day-0 (+40) · Urgent Referral
          (+25) · Routine (+10) + Senior / PWD / Pregnant (+20).
        </span>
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
            <ClipboardList size={18} aria-hidden="true" /> Daily Queue ({queueData?.total_in_queue ?? 0})
          </h2>
          <span className="badge badge-teal">Date: {selectedDate}</span>
        </div>

        {!isValidDate ? (
          <p role="status" style={{ color: 'var(--text-muted)', margin: '8px 0 0' }}>
            Select a valid queue date to view scheduled appointments.
          </p>
        ) : loading ? (
          <p role="status" aria-busy="true" style={{ color: 'var(--text-muted)' }}>
            Loading priority-sorted queue for {selectedDate}...
          </p>
        ) : (queueData?.queue?.length ?? 0) === 0 ? (
          <p style={{ color: 'var(--text-muted)', margin: '8px 0 0' }}>
            No active appointments queued for {selectedDate}.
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
                {queueData.queue.map((item) => {
                  const aid = item.medical_aid_request
                  return (
                    <tr key={item.appointment_id}>
                      <th scope="row">
                        <span className="badge badge-amber">P = {item.priority_score}</span>
                      </th>
                      <td>
                        <code>{item.reference_code}</code>
                      </td>
                      <td>
                        <strong>{item.patient?.full_name}</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          Brgy. {item.patient?.barangay} · {item.patient?.sector_type?.replace('_', ' ')}
                        </div>
                      </td>
                      <td>
                        <strong>{item.service?.service_name}</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {item.urgency_level.replaceAll('_', ' ')}
                        </div>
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
                            disabled={busyId === item.appointment_id || item.status === 'completed'}
                            onClick={() => handleStatusUpdate(item.appointment_id, 'completed')}
                          >
                            Completed
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            disabled={busyId === item.appointment_id || item.status === 'no_show'}
                            onClick={() => handleStatusUpdate(item.appointment_id, 'no_show')}
                          >
                            No-Show
                          </button>
                          {aid && (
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
                {editingAid.aid.assistance_type.replaceAll('_', ' ')})
              </span>
            </div>

            <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
                Physical Document Checklist
              </legend>
              <div className="checklist-group">
                <label className="checklist-item">
                  <input
                    type="checkbox"
                    checked={aidForm.has_valid_id}
                    onChange={(e) => setAidForm((prev) => ({ ...prev, has_valid_id: e.target.checked }))}
                  />
                  <span>Valid Government / Cabuyao Resident ID presented</span>
                </label>

                <label className="checklist-item">
                  <input
                    type="checkbox"
                    checked={aidForm.has_barangay_indigency}
                    onChange={(e) =>
                      setAidForm((prev) => ({ ...prev, has_barangay_indigency: e.target.checked }))
                    }
                  />
                  <span>Barangay Indigency Certificate presented</span>
                </label>

                <label className="checklist-item">
                  <input
                    type="checkbox"
                    checked={aidForm.has_medical_abstract}
                    onChange={(e) =>
                      setAidForm((prev) => ({ ...prev, has_medical_abstract: e.target.checked }))
                    }
                  />
                  <span>Medical Abstract / Physician Prescription presented</span>
                </label>
              </div>
            </fieldset>

            <div className="field">
              <label htmlFor="aid-status">Verification Status</label>
              <select
                id="aid-status"
                value={aidForm.aid_status}
                onChange={(e) => setAidForm((prev) => ({ ...prev, aid_status: e.target.value }))}
              >
                <option value="pending_review">Pending Review</option>
                <option value="verified_approved">Verified &amp; Approved</option>
                <option value="incomplete_docs">Incomplete Docs</option>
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
    </PortalLayout>
  )
}
