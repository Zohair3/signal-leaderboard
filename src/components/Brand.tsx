export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <a className={`brand${compact ? ' brand--compact' : ''}`} href="#/" aria-label="Signal — home">
      <span className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 38 26" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M2 15.5h5.2l3.1-9.3 5.2 15.2 5.3-12.1 3.5 7.1 3.4-4.3H36"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="35" cy="11.8" r="2.2" fill="var(--acid)" />
        </svg>
      </span>
      <span className="brand__word">
        Signal<span className="brand__period">.</span>
      </span>
      {!compact && <span className="brand__meta">model intelligence</span>}
    </a>
  )
}
