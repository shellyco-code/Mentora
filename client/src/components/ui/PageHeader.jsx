const PageHeader = ({ title, subtitle, actions, className = '' }) => {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 ${className}`}>
      <div>
        <h1 className="font-serif text-[28px] sm:text-[32px] font-medium text-ink leading-tight tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-muted text-[15px] mt-1.5 leading-relaxed">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2.5 flex-shrink-0">{actions}</div>
      )}
    </div>
  )
}

export default PageHeader
