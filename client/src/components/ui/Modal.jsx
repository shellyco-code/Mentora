import { useEffect } from 'react'
import { X } from 'lucide-react'
import Button from './Button'

const Modal = ({
  title,
  onClose,
  onSave,
  saveLabel = 'Save',
  cancelLabel = 'Cancel',
  children
}) => {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-surface border border-line rounded-xl w-full max-w-lg p-6 shadow-popover space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-serif text-xl font-medium text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-11 h-11 -mr-2 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors duration-150"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div>{children}</div>

        <div className="flex justify-end gap-2.5 pt-2 border-t border-line">
          <Button variant="secondary" size="sm" onClick={onClose}>
            {cancelLabel}
          </Button>
          {onSave && (
            <Button variant="primary" size="sm" onClick={onSave}>
              {saveLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export default Modal
