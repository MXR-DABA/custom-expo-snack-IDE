// To use your own logo later, replace the <svg> with <img src="/logo.svg" alt="" className={className} />
export default function Logo({ className = 'size-8' }) {
    return (
      <svg viewBox="0 0 30 30" fill="none" aria-hidden="true" className={className}>
        <rect width="30" height="30" rx="8" className="fill-primary" />
        <path
          d="M12.5 10 8 15l4.5 5M17.5 10 22 15l-4.5 5"
          className="stroke-primary-content"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }