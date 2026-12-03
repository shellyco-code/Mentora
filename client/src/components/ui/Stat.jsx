const Stat = ({ label, value, helper, className = '' }) => {
  return (
    <div className={`bg-surface border border-line rounded-xl px-4 py-3.5 ${className}`}>
      <p className="text-[13px] text-muted font-medium">{label}</p>
      <p className="text-2xl font-serif font-medium text-ink mt-1">{value}</p>
      {helper && <p className="text-xs text-muted mt-1">{helper}</p>}
    </div>
  )
}

export default Stat
