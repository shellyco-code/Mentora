import { useId } from 'react'

const Input = ({ label, id, error, helper, className = '', ...props }) => {
  const generatedId = useId()
  const inputId = id || generatedId

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-[13px] font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full px-3.5 py-2.5 min-h-[44px] sm:min-h-[40px] bg-surface border rounded-lg text-[15px] text-ink placeholder:text-muted/70 transition-colors duration-150 ease-out disabled:opacity-60 ${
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

export default Input
