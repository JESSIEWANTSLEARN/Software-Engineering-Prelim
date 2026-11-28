/**
 * Formats a Date as a local calendar date string (YYYY-MM-DD) without UTC shift.
 */
export function formatLocalDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Returns the first day of the current local month as YYYY-MM-DD.
 */
export function formatLocalMonthStart(date = new Date()) {
  return formatLocalDate(new Date(date.getFullYear(), date.getMonth(), 1))
}

/**
 * Checks whether a value is a complete YYYY-MM-DD calendar date string.
 */
export function isIsoDateString(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

/**
 * Formats a barangay name without duplicating "Brgy." on names starting with "Barangay".
 */
export function formatBarangay(name) {
  if (!name) return ''
  const trimmed = String(name).trim()
  if (/^(brgy\.?|barangay)\b/i.test(trimmed)) {
    return trimmed
  }
  return `Brgy. ${trimmed}`
}

/**
 * Formats an ISO timestamp as a short local time (e.g., "8:05 AM") for queue FIFO display.
 */
export function formatLocalTime(isoString) {
  if (!isoString) return ''
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

