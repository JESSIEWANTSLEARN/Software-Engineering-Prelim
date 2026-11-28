const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

function resolveApiUrl(path) {
  if (/^https?:\/\//i.test(path)) return path
  return `${API_BASE_URL}${path}`
}

function readCookie(name) {
  if (typeof document === 'undefined' || !document.cookie) return null
  const prefix = `${name}=`
  const parts = document.cookie.split(';')
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length)
    }
  }
  return null
}

async function fetchCsrfCookie() {
  await fetch(resolveApiUrl('/api/auth/csrf-cookie'), {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  return readCookie('XSRF-TOKEN')
}

async function ensureXsrfToken(forceRefresh = false) {
  const existing = forceRefresh ? null : readCookie('XSRF-TOKEN')
  const rawToken = existing || (await fetchCsrfCookie())
  if (!rawToken) return null
  try {
    return decodeURIComponent(rawToken)
  } catch {
    return rawToken
  }
}

function buildRateLimitMessage(response) {
  const retryAfter = response.headers.get('Retry-After')
  const seconds = retryAfter ? Number.parseInt(retryAfter, 10) : Number.NaN
  if (Number.isFinite(seconds) && seconds > 0) {
    return `Too many attempts. Please wait ${seconds} seconds and try again.`
  }
  return 'Too many attempts. Please wait a minute and try again.'
}

export class ApiError extends Error {
  constructor(message, status, errors = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, _retriedCsrf = false } = options
  const upperMethod = method.toUpperCase()
  const isMutating = !SAFE_HTTP_METHODS.has(upperMethod)

  let xsrfToken = null
  if (isMutating) {
    xsrfToken = await ensureXsrfToken(_retriedCsrf)
  }

  const response = await fetch(resolveApiUrl(path), {
    method: upperMethod,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(xsrfToken ? { 'X-XSRF-TOKEN': xsrfToken } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  })

  if (response.status === 419 && isMutating && !_retriedCsrf) {
    return apiRequest(path, { ...options, _retriedCsrf: true })
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/api/auth/')) {
      unauthorizedHandler?.()
    }
    const message =
      response.status === 429
        ? buildRateLimitMessage(response)
        : data.message || `Request failed (${response.status})`
    throw new ApiError(message, response.status, data.errors || null)
  }

  return data
}
