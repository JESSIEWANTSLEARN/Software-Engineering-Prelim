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
