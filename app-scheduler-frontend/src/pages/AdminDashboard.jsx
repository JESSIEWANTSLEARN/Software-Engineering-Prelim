import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  Pencil,
  Plus,
  Printer,
  ShieldAlert,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import hainLogo from '../assets/hain-logo.png'
import { FacilityBanner } from '../components/FacilityBanner'
import { ModalDialog } from '../components/ModalDialog'
import { PortalLayout } from '../components/PortalLayout'
import { CATEGORY_LABELS } from '../constants/cabuyao'
import { apiRequest } from '../lib/api'
import { formatLocalDate, formatLocalMonthStart, isIsoDateString } from '../lib/format'

const ADMIN_SERVICE_LABELS = {
  '--label-2': '"Category"',
  '--label-3': '"Daily Capacity"',
  '--label-4': '"Required Documents"',
  '--label-5': '"Status"',
  '--label-6': '"Actions"',
}

const REPORT_TABLE_LABELS = {
  '--label-2': '"Category"',
  '--label-3': '"Booked"',
  '--label-4': '"Completed"',
  '--label-5': '"No-Show"',
  '--label-6': '"Confirmed"',
}

export function AdminDashboard() {
  const location = useLocation()
  const accessDenied = location.state?.accessDenied || ''

  const [overview, setOverview] = useState(null)
  const [report, setReport] = useState(null)
  const [overviewLoadedKey, setOverviewLoadedKey] = useState(-1)
  const [reportLoadedKey, setReportLoadedKey] = useState('')
  const [error, setError] = useState('')
  const [reportError, setReportError] = useState('')
  const [feedback, setFeedback] = useState('')

  // Utilization filter dates (local calendar dates, avoiding UTC shift)
  const [fromDate, setFromDate] = useState(() => formatLocalMonthStart())
  const [toDate, setToDate] = useState(() => formatLocalDate())

  // Service create/edit dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingService, setEditingService] = useState(null)
  const [serviceForm, setServiceForm] = useState({
    service_name: '',
    service_category: 'diagnostics',
    daily_capacity: 25,
    requirements_note: '',
    is_active: true,
  })
  const [serviceError, setServiceError] = useState('')
  const [savingService, setSavingService] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const loadingOverview = overviewLoadedKey !== refreshKey
  const hasValidDates = isIsoDateString(fromDate) && isIsoDateString(toDate)
  const isValidRange = hasValidDates && fromDate <= toDate
  const reportRequestKey = `${fromDate}|${toDate}|${refreshKey}`
  const loadingReport = isValidRange && reportLoadedKey !== reportRequestKey
  const rangeValidationMessage = !hasValidDates
    ? 'Select both a start date and an end date to load the utilization report.'
    : !isValidRange
      ? 'Start date ("From") must be on or before end date ("To").'
      : ''

  useEffect(() => {
    let active = true
    apiRequest('/api/admin/overview')
      .then((overviewRes) => {
        if (!active) return
        setOverview(overviewRes)
        setError('')
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load admin console.')
      })
      .finally(() => {
        if (active) setOverviewLoadedKey(refreshKey)
      })
    return () => {
      active = false
    }
  }, [refreshKey])

  useEffect(() => {
    if (!isValidRange) return
    let active = true
    apiRequest(
      `/api/admin/reports/utilization?from=${encodeURIComponent(fromDate)}&to=${encodeURIComponent(toDate)}`,
    )
      .then((reportRes) => {
        if (!active) return
        setReport(reportRes)
        setReportError('')
      })
      .catch((err) => {
        if (!active) return
        setReport(null)
        setReportError(err.message || 'Failed to load utilization report.')
      })
      .finally(() => {
        if (active) setReportLoadedKey(reportRequestKey)
      })
    return () => {
      active = false
    }
  }, [fromDate, isValidRange, reportRequestKey, toDate])

  function openCreateDialog() {
    setEditingService(null)
    setServiceError('')
    setServiceForm({
      service_name: '',
      service_category: 'diagnostics',
      daily_capacity: 20,
      requirements_note: 'Valid ID, Physician Request',
      is_active: true,
    })
    setDialogOpen(true)
  }

  function openEditDialog(service) {
    setEditingService(service)
    setServiceError('')
    setServiceForm({
      service_name: service.service_name,
      service_category: service.service_category,
      daily_capacity: service.daily_capacity,
      requirements_note: service.requirements_note,
      is_active: Boolean(service.is_active),
    })
    setDialogOpen(true)
  }

  async function handleSaveService(event) {
    event.preventDefault()
    setSavingService(true)
    setServiceError('')
    setFeedback('')
    try {
      const payload = {
        ...serviceForm,
        daily_capacity: Number(serviceForm.daily_capacity),
      }
      if (editingService) {
        await apiRequest(`/api/admin/services/${editingService.service_id}`, {
          method: 'PATCH',
          body: payload,
        })
        setFeedback(`Updated "${payload.service_name}" (daily capacity: ${payload.daily_capacity}).`)
      } else {
        await apiRequest('/api/admin/services', {
          method: 'POST',
          body: payload,
        })
        setFeedback(`Created new health service "${payload.service_name}".`)
      }
      setDialogOpen(false)
      setRefreshKey((k) => k + 1)
    } catch (err) {
      setServiceError(err.message || 'Failed to save health service.')
    } finally {
      setSavingService(false)
    }
  }

  const summary = overview?.summary
  const activeReport = isValidRange && !reportError ? report : null
  const totals = activeReport?.totals
  const canPrintReport = Boolean(activeReport) && !loadingReport && !rangeValidationMessage

  return (
    <PortalLayout title="Admin Console · Cabuyao HAIN Center">
      {accessDenied && (
        <div className="alert alert-warning no-print" role="alert">
          <ShieldAlert size={18} aria-hidden="true" />
          <span>{accessDenied}</span>
        </div>
      )}

      <FacilityBanner
        eyebrow="SYSTEM ADMINISTRATION · CABUYAO HAIN CENTER"
        title="Admin Capacity & Utilization Console"
        description="Manage HAIN Center health services, adjust daily slot caps, and print date-range utilization reports."
        label="Admin capacity and utilization overview"
        controls={
          <button type="button" className="btn btn-primary btn-full" onClick={openCreateDialog}>
            <Plus size={16} aria-hidden="true" /> Add Health Service
          </button>
        }
      />

      {feedback && (
        <div className="alert alert-success no-print" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger no-print" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="kpi-grid no-print">
        <div className="card">
          <div className="kpi-label">Active Health Services</div>
          <div className="kpi-value">{summary?.active_services ?? '—'}</div>
          <div className="kpi-sub">Total configured: {summary?.total_services ?? 0}</div>
        </div>

        <div className="card">
          <div className="kpi-label">Total Daily Slot Cap</div>
          <div className="kpi-value">{summary?.total_daily_capacity ?? '—'}</div>
          <div className="kpi-sub">Combined daily slots across active services</div>
        </div>

        <div className="card">
          <div className="kpi-label">Registered Residents</div>
          <div className="kpi-value">{summary?.users_by_role?.resident ?? '—'}</div>
          <div className="kpi-sub">
            Staff: {summary?.users_by_role?.health_staff ?? 0} · Admins:{' '}
            {summary?.users_by_role?.admin ?? 0}
          </div>
        </div>

        <div className="card">
          <div className="kpi-label">Range Utilization</div>
          <div className="kpi-value">{totals?.total_booked ?? 0}</div>
          <div className="kpi-sub">
            Completed: {totals?.completed ?? 0} · No-Show: {totals?.no_show ?? 0}
          </div>
        </div>
      </div>

      {/* Health Services & Daily Capacity Editor */}
      <section className="card no-print" style={{ marginBottom: 24 }}>
        <h2
          id="admin-services-caption"
          style={{ margin: '0 0 14px', fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Building2 size={18} aria-hidden="true" /> Health Services &amp; Daily Capacity Caps
        </h2>

        {loadingOverview && !overview ? (
          <p role="status" aria-busy="true" style={{ color: 'var(--text-muted)' }}>
            Loading health services...
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-services-table-caption"
            className="table-wrapper"
          >
            <table className="responsive-table" style={ADMIN_SERVICE_LABELS}>
              <caption id="admin-services-table-caption" className="visually-hidden">
                Health services and daily slot capacity configuration
              </caption>
              <thead>
                <tr>
                  <th scope="col">Service</th>
                  <th scope="col">Category</th>
                  <th scope="col">Daily Capacity</th>
                  <th scope="col">Required Documents</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.services || []).map((service) => (
                  <tr key={service.service_id}>
                    <th scope="row">{service.service_name}</th>
                    <td>
                      <span className="badge badge-blue">
                        {CATEGORY_LABELS[service.service_category] || service.service_category}
                      </span>
                    </td>
                    <td>
                      <strong>{service.daily_capacity}</strong> / day
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{service.requirements_note}</td>
                    <td>
                      <span className={`badge ${service.is_active ? 'badge-green' : 'badge-red'}`}>
                        {service.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEditDialog(service)}
                      >
                        <Pencil size={14} aria-hidden="true" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Printable Utilization Summary Report (TC-06) */}
      <section className="card printable-report">
        <div className="print-only-header">
          <img src={hainLogo} alt="HAIN Center Logo" width="162" height="104" style={{ height: 48, width: 'auto' }} />
          <div>
            <strong>City of Cabuyao — HAIN Center</strong>
            <div>Community Health Services Utilization Summary Report</div>
            <div style={{ fontSize: 12 }}>
              Period: {activeReport?.from || fromDate} to {activeReport?.to || toDate}
            </div>
          </div>
        </div>

        <div className="toolbar" style={{ marginBottom: 16 }}>
          <h2
            id="utilization-report-caption"
            style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <BarChart3 size={18} aria-hidden="true" /> Printable Utilization Summary Report
          </h2>

          <div className="report-controls no-print">
            <div className="field">
              <label htmlFor="report-from">From</label>
              <input
                id="report-from"
                type="date"
                max={isIsoDateString(toDate) ? toDate : undefined}
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="report-to">To</label>
              <input
                id="report-to"
                type="date"
                min={isIsoDateString(fromDate) ? fromDate : undefined}
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ alignSelf: 'flex-end' }}
              disabled={!canPrintReport}
              onClick={() => window.print()}
            >
              <Printer size={16} aria-hidden="true" /> Print Report
            </button>
          </div>
        </div>

        {(rangeValidationMessage || reportError) && (
          <div className="alert alert-danger no-print" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{rangeValidationMessage || reportError}</span>
          </div>
        )}

        {loadingReport ? (
          <p role="status" aria-busy="true" style={{ color: 'var(--text-muted)' }}>
            Loading utilization summary for {fromDate} to {toDate}...
          </p>
        ) : (
          <>
            <div className="report-summary-strip">
              <div>
                <span>Total Booked</span>
                <strong>{totals?.total_booked ?? 0}</strong>
              </div>
              <div>
                <span>Completed</span>
                <strong style={{ color: 'var(--success)' }}>{totals?.completed ?? 0}</strong>
              </div>
              <div>
                <span>No-Show</span>
                <strong style={{ color: 'var(--danger)' }}>{totals?.no_show ?? 0}</strong>
              </div>
              <div>
                <span>Confirmed (Pending)</span>
                <strong>{totals?.confirmed ?? 0}</strong>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="utilization-report-table-caption"
              className="table-wrapper"
            >
              <table className="responsive-table" style={REPORT_TABLE_LABELS}>
                <caption id="utilization-report-table-caption" className="visually-hidden">
                  Utilization summary report by health service for {activeReport?.from || fromDate} to{' '}
                  {activeReport?.to || toDate}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Service</th>
                    <th scope="col">Category</th>
                    <th scope="col">Total Booked</th>
                    <th scope="col">Completed</th>
                    <th scope="col">No-Show</th>
                    <th scope="col">Confirmed</th>
                  </tr>
                </thead>
                <tbody>
                  {(activeReport?.by_service || []).map((row) => (
                    <tr key={row.service_id}>
                      <th scope="row">{row.service_name}</th>
                      <td>{CATEGORY_LABELS[row.service_category] || row.service_category}</td>
                      <td>
                        <strong>{row.total_booked}</strong>
                      </td>
                      <td>{row.completed}</td>
                      <td>{row.no_show}</td>
                      <td>{row.confirmed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Native <dialog> Add / Edit Service & Daily Capacity Modal */}
      <ModalDialog
        open={dialogOpen}
        title={editingService ? `Edit ${editingService.service_name}` : 'Add Health Service'}
        onClose={() => setDialogOpen(false)}
      >
        <form className="form-grid" onSubmit={handleSaveService}>
          {serviceError && (
            <div className="alert alert-danger" role="alert" style={{ marginBottom: 0 }}>
              <AlertTriangle size={18} aria-hidden="true" />
              <span>{serviceError}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="svc-name">Service Name</label>
            <input
              id="svc-name"
              type="text"
              required
              maxLength={100}
              value={serviceForm.service_name}
              onChange={(e) => setServiceForm((prev) => ({ ...prev, service_name: e.target.value }))}
              placeholder="e.g. Digital X-Ray"
            />
          </div>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="svc-category">Category</label>
              <select
                id="svc-category"
                value={serviceForm.service_category}
                onChange={(e) =>
                  setServiceForm((prev) => ({ ...prev, service_category: e.target.value }))
                }
              >
                <option value="diagnostics">Diagnostics</option>
                <option value="vaccination">Vaccination</option>
                <option value="medical_aid">Medical Aid</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="svc-capacity">Daily Capacity Cap</label>
              <input
                id="svc-capacity"
                type="number"
                min={1}
                max={500}
                required
                value={serviceForm.daily_capacity}
                onChange={(e) =>
                  setServiceForm((prev) => ({ ...prev, daily_capacity: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="svc-req">Required Physical Documents</label>
            <textarea
              id="svc-req"
              rows={3}
              required
              maxLength={1000}
              value={serviceForm.requirements_note}
              onChange={(e) =>
                setServiceForm((prev) => ({ ...prev, requirements_note: e.target.value }))
              }
            />
          </div>

          <label className="checklist-item">
            <input
              type="checkbox"
              checked={serviceForm.is_active}
              onChange={(e) => setServiceForm((prev) => ({ ...prev, is_active: e.target.checked }))}
            />
            <span>Active (visible to residents for online booking)</span>
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingService}>
              {savingService ? 'Saving...' : editingService ? 'Save Changes' : 'Create Service'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </PortalLayout>
  )
}
