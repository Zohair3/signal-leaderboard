export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <a className={`brand${compact ? ' brand--compact' : ''}`} href="/">
      <span className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" width="16" height="16">
          <rect x="2.5" y="13" width="4" height="8" rx="1.2" fill="var(--pillar-capability)" />
          <rect x="10" y="8" width="4" height="13" rx="1.2" fill="var(--pillar-human)" />
          <rect x="17.5" y="3" width="4" height="18" rx="1.2" fill="var(--pillar-ops)" />
        </svg>
      </span>
      <span className="brand__word">
        Signal<span className="brand__dot">.</span>
      </span>
    </a>
  )
}
