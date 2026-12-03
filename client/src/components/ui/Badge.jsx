const BADGE_VARIANTS = {
  neutral: 'bg-subtle text-muted border border-line',
  accent: 'bg-accent/10 text-accent border border-accent/25',
  success: 'bg-success/10 text-success border border-success/25',
  warning: 'bg-warning/10 text-warning border border-warning/25',
  danger: 'bg-danger/10 text-danger border border-danger/25'
}

const Badge = ({ children, variant = 'neutral', className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-medium leading-5 ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral} ${className}`}
    >
      {children}
    </span>
  )
}

export default Badge
