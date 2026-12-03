import { Link } from 'react-router-dom'

const VARIANTS = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover border border-transparent',
  secondary: 'bg-surface text-ink border border-line hover:bg-subtle',
  ghost: 'bg-transparent text-muted hover:text-ink hover:bg-subtle border border-transparent',
  danger: 'bg-danger text-white hover:opacity-90 border border-transparent'
}

const SIZES = {
  sm: 'text-[13px] px-3 py-2 min-h-[38px] sm:min-h-[34px]',
  md: 'text-sm px-4 py-2.5 min-h-[44px] sm:min-h-[40px]',
  lg: 'text-[15px] px-6 py-3 min-h-[46px]'
}

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) => {
  const baseCls = [
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 ease-out',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    className
  ].join(' ')

  if (to) {
    return (
      <Link to={to} className={baseCls} {...props}>
        {children}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={baseCls} {...props}>
        {children}
      </a>
    )
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={baseCls}
      {...props}
    >
      {loading && (
        <span
          className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  )
}

export default Button
