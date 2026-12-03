import { useId } from 'react'

const Textarea = ({ label, id, error, helper, className = '', ...props }) => {
  const generatedId = useId()
  const textareaId = id || generatedId

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={textareaId} className="block text-[13px] font-medium text-ink">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={`w-full px-3.5 py-2.5 bg-surface border rounded-lg text-[15px] text-ink placeholder:text-muted/70 transition-colors duration-150 ease-out disabled:opacity-60 ${
          error ? 'border-danger' : 'border-line focus:border-accent'
        } ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error ? (
        <p className="text-xs text-danger" role="alert">{error}</p>
      ) : helper ? (
        <p className="text-xs text-muted">{helper}</p>
      ) : null}
    </div>
  )
}

export default Textarea
