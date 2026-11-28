import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'

/**
 * Native modal <dialog> wrapper following modern-web-guidance:
 * - `dialog`: uses showModal(), no role="dialog" / aria-modal / manual focus trap,
 *   uses <h1> as modal main heading, resets dialog.returnValue on close.
 * - `light-dismiss-a-dialog`: closedby="any" with Safari pointerdown/pointerup fallback.
 * - `prevent-page-scroll-under-modal-dialog`: CSS overscroll-behavior: contain on dialog:modal
 *   and overflow: hidden + overscroll-behavior: contain on ::backdrop.
 */
export function ModalDialog({ open, title, onClose, children, className = '' }) {
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const headingId = useId()

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      onCloseRef.current?.()
    }

    dialog.addEventListener('close', handleClose)

    let cleanupFallback = null
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect()
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      }
      let pressedOutside = false
      const onPointerDown = (e) => {
        pressedOutside = outside(e)
      }
      const onPointerUp = (e) => {
        if (pressedOutside && outside(e)) dialog.close()
      }
      dialog.addEventListener('pointerdown', onPointerDown)
      dialog.addEventListener('pointerup', onPointerUp)
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown)
        dialog.removeEventListener('pointerup', onPointerUp)
      }
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      if (cleanupFallback) cleanupFallback()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      className={`modal-dialog ${className}`.trim()}
      {...{ closedby: 'any' }}
    >
      <div className="modal-header">
        <h1 id={headingId} className="modal-title">
          {title}
        </h1>
        <button
          type="button"
          className="modal-close-btn no-print"
          aria-label="Close dialog"
          onClick={() => dialogRef.current?.close()}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  )
}
