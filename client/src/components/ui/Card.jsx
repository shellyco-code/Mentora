const Card = ({ children, className = '', padding = 'p-5 sm:p-6', ...props }) => {
  return (
    <div
      className={`bg-surface border border-line rounded-xl ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

export default Card
