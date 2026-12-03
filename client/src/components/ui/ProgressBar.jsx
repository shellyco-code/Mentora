const BAR_TONES = {
  accent: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger'
}

const ProgressBar = ({ value = 0, tone = 'accent', label, className = '' }) => {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0))

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`w-full bg-subtle rounded-full h-2 overflow-hidden ${className}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-200 ease-out ${BAR_TONES[tone] || BAR_TONES.accent}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

export default ProgressBar
