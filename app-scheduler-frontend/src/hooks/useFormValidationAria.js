import { useCallback, useEffect } from 'react'

const SYNC_VALIDATION_EVENT = 'hain:sync-validation'

/**
 * Bridges CSS :user-invalid with ARIA (aria-invalid, dynamic aria-describedby,
 * and a single polite live-region announcer) per modern-web-guidance
 * (`validate-input-after-interaction` & `accessible-error-announcement`).
 */
export function useFormValidationAria(formRef) {
  const syncValidation = useCallback(() => {
    formRef.current?.dispatchEvent(new CustomEvent(SYNC_VALIDATION_EVENT))
  }, [formRef])

  useEffect(() => {
    const form = formRef.current
    if (!form) return

    const supportsUserInvalid =
      typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
        ? CSS.supports('selector(:user-invalid)')
        : false

    const linkError = (el, shown) => {
      const errorId = el.dataset.error
      if (!errorId) return
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId)
      if (shown) ids.push(errorId)
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '))
      else el.removeAttribute('aria-describedby')
    }

    const announcer = document.createElement('div')
    announcer.setAttribute('aria-live', 'polite')
    announcer.classList.add('visually-hidden')
    document.body.append(announcer)

    let announceTimer
    let announcedField
    const flagged = new WeakSet()
    const announced = new WeakSet()
    const dirtyState = new WeakMap()

    const spokenText = (node) => {
      const copy = node.cloneNode(true)
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
      copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
        n.replaceWith(`${n.getAttribute('aria-label')}: `)
      })
      return copy.textContent.replace(/\s+/g, ' ').trim()
    }

    const announceError = (el) => {
      const errorId = el.dataset.error
      if (!errorId) return
      const errorEl = document.getElementById(errorId)
      if (!errorEl) return
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : ''
      clearTimeout(announceTimer)
      announcer.textContent = ''
      announcedField = el
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(errorEl)
      }, 500)
    }

    const isFieldUserInvalid = (el) => {
      if (supportsUserInvalid) {
        return el.matches(':user-invalid')
      }
      const state = dirtyState.get(el)
      const invalid = Boolean(state?.hasInteracted && state?.hasBlurred && !el.validity.valid)
      el.classList.toggle('user-invalid-fallback', invalid)
      return invalid
    }

    const syncAria = (el, shouldAnnounce = false) => {
      if (!el?.matches?.('input, select, textarea')) return
      const invalid = isFieldUserInvalid(el)
      if (invalid) {
        if (shouldAnnounce && !announced.has(el)) {
          announceError(el)
          announced.add(el)
        }
        el.setAttribute('aria-invalid', 'true')
        linkError(el, true)
        flagged.add(el)
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false')
        linkError(el, false)
        flagged.delete(el)
        announced.delete(el)
        if (announcedField === el) {
          clearTimeout(announceTimer)
          announcer.textContent = ''
        }
      }
    }

    form.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el))

    const onBlur = (e) => {
      const el = e.target
      if (!supportsUserInvalid && el?.matches?.('input, select, textarea')) {
        const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false }
        state.hasBlurred = true
        dirtyState.set(el, state)
      }
      syncAria(el, true)
    }

    const onInput = (e) => {
      const el = e.target
      if (!supportsUserInvalid && el?.matches?.('input, select, textarea')) {
        const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false }
        state.hasInteracted = true
        dirtyState.set(el, state)
      }
      if (el?.hasAttribute?.('aria-invalid')) syncAria(el)
    }

    const onChange = (e) => {
      const el = e.target
      if (!supportsUserInvalid && el?.matches?.('input, select, textarea')) {
        const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false }
        state.hasInteracted = true
        dirtyState.set(el, state)
      }
      syncAria(el, true)
    }

    const onInvalid = (e) => {
      const el = e.target
      if (!supportsUserInvalid && el?.matches?.('input, select, textarea')) {
        dirtyState.set(el, { hasInteracted: true, hasBlurred: true })
      }
      announced.add(el)
      syncAria(el)
    }

    const onReset = () => {
      setTimeout(() => {
        form.querySelectorAll('input, select, textarea').forEach((el) => {
          dirtyState.delete(el)
          el.classList.remove('user-invalid-fallback')
          syncAria(el)
        })
      })
    }

    const onSync = () => {
      form.querySelectorAll('input, select, textarea').forEach((el) => {
        if (!supportsUserInvalid && el.validity.valid) {
          dirtyState.delete(el)
          el.classList.remove('user-invalid-fallback')
        }
        syncAria(el)
      })
    }

    form.addEventListener('blur', onBlur, true)
    form.addEventListener('input', onInput)
    form.addEventListener('change', onChange, true)
    form.addEventListener('invalid', onInvalid, true)
    form.addEventListener('reset', onReset, true)
    form.addEventListener(SYNC_VALIDATION_EVENT, onSync)

    return () => {
      clearTimeout(announceTimer)
      announcer.remove()
      form.removeEventListener('blur', onBlur, true)
      form.removeEventListener('input', onInput)
      form.removeEventListener('change', onChange, true)
      form.removeEventListener('invalid', onInvalid, true)
      form.removeEventListener('reset', onReset, true)
      form.removeEventListener(SYNC_VALIDATION_EVENT, onSync)
    }
  }, [formRef])

  return syncValidation
}
