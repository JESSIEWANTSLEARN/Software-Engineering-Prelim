import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'

const STORAGE_KEY = 'color-scheme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

function getSystemScheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

function getStoredScheme() {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    return val === 'light' || val === 'dark' ? val : null
  } catch {
    return null
  }
}

function applyMetaScheme(stored) {
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.content = stored || 'light dark'
  }
}

/**
 * Two-state theme toggle per modern-web-guidance (`dark-mode-toggle`):
 * defaults to system preference (no stored value), stores literal 'light'/'dark'
 * when overriding, and deletes storage when reverting to match the current system theme.
 */
export function ThemeToggle() {
  const [stored, setStored] = useState(() => getStoredScheme())
  const [system, setSystem] = useState(() => getSystemScheme())

  useEffect(() => {
    applyMetaScheme(stored)
  }, [stored])

  useEffect(() => {
    if (!window.matchMedia) return
    const media = window.matchMedia(DARK_QUERY)
    const onMediaChange = (e) => setSystem(e.matches ? 'dark' : 'light')
    media.addEventListener('change', onMediaChange)

    const onStorage = (e) => {
      if (e.key === STORAGE_KEY || e.key === null) {
        const next = getStoredScheme()
        setStored(next)
        applyMetaScheme(next)
      }
    }
    window.addEventListener('storage', onStorage)

    return () => {
      media.removeEventListener('change', onMediaChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const rendered = stored || system
  const isDark = rendered === 'dark'
  const nextLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode'

  function handleToggle() {
    const target = isDark ? 'light' : 'dark'
    const currentSystem = getSystemScheme()
    setSystem(currentSystem)

    if (target === currentSystem) {
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        // Ignore storage restrictions; still apply for current session.
      }
      setStored(null)
      applyMetaScheme(null)
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, target)
      } catch {
        // Ignore storage restrictions; still apply for current session.
      }
      setStored(target)
      applyMetaScheme(target)
    }
  }

  return (
    <button
      type="button"
      className="civic-nav-pill theme-toggle-btn"
      onClick={handleToggle}
      aria-label={nextLabel}
      title={nextLabel}
    >
      {isDark ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
    </button>
  )
}
