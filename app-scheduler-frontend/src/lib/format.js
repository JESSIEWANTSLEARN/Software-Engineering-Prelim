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
 * Formats a Date in Asia/Manila (Cabuyao HAIN Center local calendar) as YYYY-MM-DD.
 */
export function formatManilaDate(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date)
    const year = parts.find((p) => p.type === 'year')?.value
    const month = parts.find((p) => p.type === 'month')?.value
    const day = parts.find((p) => p.type === 'day')?.value
    if (year && month && day) {
      return `${year}-${month}-${day}`
    }
  } catch {
    // Fallback to device local date if Intl timeZone is unavailable
  }
  return formatLocalDate(date)
}

/**
 * Adds calendar months to a YYYY-MM-DD date string with month-end clamping.
 */
export function addMonthsIsoDate(isoDate, months) {
  const [yearStr, monthStr, dayStr] = isoDate.split('-')
  const year = Number(yearStr)
  const monthIndex = Number(monthStr) - 1
  const day = Number(dayStr)
  const targetMonthTotal = monthIndex + months
  const targetYear = year + Math.floor(targetMonthTotal / 12)
  const targetMonth = ((targetMonthTotal % 12) + 12) % 12
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate()
  const clampedDay = Math.min(day, lastDayOfTargetMonth)
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`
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

