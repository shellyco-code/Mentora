const MentoraLogo = ({ className = 'h-7 w-7 text-accent' }) => {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M 100 32 L 168 152 L 32 152 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinejoin="round"
      />
      <path
        d="M 100 64 L 138 132"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M 100 84 L 122 132"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle cx="100" cy="32" r="10" fill="currentColor" />
    </svg>
  )
}

export default MentoraLogo
