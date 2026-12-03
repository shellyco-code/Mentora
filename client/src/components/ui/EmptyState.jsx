import Button from './Button'

const EmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  className = ''
}) => {
  return (
    <div className={`bg-surface border border-line rounded-xl flex flex-col items-center justify-center text-center py-10 px-6 h-full ${className}`}>
      {Icon && (
        <div className="w-11 h-11 rounded-lg bg-subtle border border-line flex items-center justify-center mb-4 text-muted">
          <Icon className="w-5 h-5" strokeWidth={1.75} />
        </div>
      )}
      <h3 className="text-base font-semibold text-ink mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-muted mb-5 max-w-sm leading-relaxed">{description}</p>
      )}
      {actionLabel && (actionTo || onAction) && (
        <Button to={actionTo} onClick={onAction} size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  )
}

export default EmptyState
