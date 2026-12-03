const Tabs = ({ items, value, onChange, className = '' }) => {
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`} role="tablist">
      {items.map((item) => {
        const key = typeof item === 'string' ? item : item.value
        const label = typeof item === 'string' ? item : item.label
        const active = value === key
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(key)}
            className={`px-3.5 py-2 min-h-[40px] sm:min-h-[34px] rounded-lg text-[13px] font-medium transition-colors duration-150 ease-out border ${
              active
                ? 'bg-accent text-accent-fg border-accent'
                : 'bg-surface text-muted border-line hover:text-ink hover:bg-subtle'
            }`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

export default Tabs
