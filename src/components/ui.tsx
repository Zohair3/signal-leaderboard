import type { CSSProperties, ReactNode } from 'react'
import { Check, Info } from 'lucide-react'
import { PROVENANCE, type MetricKind } from '../lib/benchmarks'
import { confidenceLabel } from '../lib/scoring'
import type { Creator } from '../lib/types'
import { formatPct } from '../lib/format'

function creatorMonogram(name: string): string {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

function CreatorSymbol({ slug, name }: { slug: string; name: string }) {
  switch (slug) {
    case 'anthropic':
      // Stylized geometric A-peak mark
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4.5 19 19.5M12 4.5 5 19.5M7.8 14.2h8.4" />
        </svg>
      )
    case 'openai':
      // Minimalist hexagonal aperture
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="7.5" />
          <path d="M12 4.5 15.2 10 20.5 12M12 19.5 8.8 14 3.5 12M6.2 7.2 12 8.2M17.8 16.8 12 15.8" />
        </svg>
      )
    case 'google':
      // Clean 4-point star sparkle
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3.2c.6 4.7 4.1 8.2 8.8 8.8-4.7.6-8.2 4.1-8.8 8.8-.6-4.7-4.1-8.2-8.8-8.8 4.7-.6 8.2-4.1 8.8-8.8Z" />
        </svg>
      )
    case 'deepseek':
      // Crisp wave crest mark
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 14c2.4-4 5.2-6 8.5-6 3.5 0 6.1 2.4 8.5 6" />
          <path d="M5.5 17c2.1-2.2 4.3-3.2 6.5-3.2s4.4 1 6.5 3.2" />
          <circle cx="16.5" cy="9.2" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'meta':
      // Clean infinity loop
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7.5 16c-2.2 0-3.8-1.8-3.8-4s1.6-4 3.8-4c3 0 6 8 9 8 2.2 0 3.8-1.8 3.8-4s-1.6-4-3.8-4c-3 0-6 8-9 8Z" />
        </svg>
      )
    case 'mistral':
      // Minimalist stacked pixel bars
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <rect x="4" y="5" width="4" height="3.5" rx="0.6" />
          <rect x="16" y="5" width="4" height="3.5" rx="0.6" />
          <rect x="4" y="10.25" width="16" height="3.5" rx="0.6" />
          <rect x="4" y="15.5" width="4" height="3.5" rx="0.6" />
          <rect x="10" y="15.5" width="4" height="3.5" rx="0.6" />
          <rect x="16" y="15.5" width="4" height="3.5" rx="0.6" />
        </svg>
      )
    case 'xai':
      // Clean diagonal slash mark
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
          <path d="M5.5 18.5 18.5 5.5" />
          <path d="M6.5 6.5 10.5 10.5M13.5 13.5 17.5 17.5" />
        </svg>
      )
    case 'alibaba':
      // Clean geometric diamond bracket
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12,4 19.5,12 12,20 4.5,12" />
          <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'kimi':
      // Crescent moon + orbital dot
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M14.8 4.4A8 8 0 1 0 19.6 15a6.5 6.5 0 0 1-4.8-10.6Z" />
          <circle cx="17.8" cy="7.2" r="1.5" />
        </svg>
      )
    case 'minimax':
      // Audio/wave vertical bars
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <rect x="4" y="10" width="2.4" height="4" rx="1.2" />
          <rect x="8.2" y="6.5" width="2.4" height="11" rx="1.2" />
          <rect x="12.4" y="4" width="2.4" height="16" rx="1.2" />
          <rect x="16.6" y="7.5" width="2.4" height="9" rx="1.2" />
        </svg>
      )
    case 'nvidia':
      // Precision eye-arc geometry
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 12s3.5-5.5 8.5-5.5S20.5 12 20.5 12s-3.5 5.5-8.5 5.5S3.5 12 3.5 12Z" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'zai':
      // Clean precision Z bolt
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 6.5h12l-12 11h12" />
        </svg>
      )
    case 'aws':
      // Clean isometric cube
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3.8 19 7.8v8.4L12 20.2 5 16.2V7.8L12 3.8Z" />
          <path d="M12 12 19 7.8M12 12 5 7.8M12 12v8.2" />
        </svg>
      )
    case 'thinking-machines':
      // Concentric precision rings
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="7.5" />
          <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none" />
        </svg>
      )
    default:
      return <span>{creatorMonogram(name)}</span>
  }
}

export function CreatorGlyph({
  creator,
  size = 'md',
  muted = false,
}: {
  creator: Creator
  size?: 'sm' | 'md' | 'lg' | 'xl'
  muted?: boolean
}) {
  const style = {
    '--creator-color': creator.color,
  } as CSSProperties
  return (
    <span
      className={`creator-glyph creator-glyph--${size}${muted ? ' is-muted' : ''}`}
      style={style}
      aria-hidden="true"
    >
      <CreatorSymbol slug={creator.slug} name={creator.name} />
    </span>
  )
}

export function ProvenanceBadge({ kind, short = false }: { kind: MetricKind; short?: boolean }) {
  const meta = PROVENANCE[kind]
  return (
    <span className={`provenance provenance--${meta.tone}`} title={meta.description}>
      <span className="provenance__dot" aria-hidden="true" />
      {short ? meta.short : meta.label}
    </span>
  )
}

export function EvidenceBadge({
  coverage,
  showPercent = true,
}: {
  coverage: number
  showPercent?: boolean
}) {
  const level =
    coverage >= 0.85 ? 'high' : coverage >= 0.65 ? 'good' : coverage >= 0.45 ? 'thin' : 'sparse'
  return (
    <span className={`evidence evidence--${level}`} title="Share of your selected weights with evidence">
      <span className="evidence__dot" aria-hidden="true" />
      {confidenceLabel(coverage)}
      {showPercent && <span className="evidence__pct">{formatPct(coverage * 100)}</span>}
    </span>
  )
}

export function InfoTip({ text, label = 'More information' }: { text: string; label?: string }) {
  return (
    <span className="info-tip" tabIndex={0} role="note" aria-label={`${label}: ${text}`}>
      <Info size={12} strokeWidth={1.8} aria-hidden="true" />
      <span className="info-tip__bubble">{text}</span>
    </span>
  )
}

export function SectionLabel({
  children,
}: {
  children: ReactNode
  index?: string
  tone?: 'default' | 'acid'
}) {
  return <div className="section-label">{children}</div>
}

export function ScoreDial({
  score,
  size = 'md',
  label = 'Signal score',
}: {
  score: number
  size?: 'sm' | 'md' | 'lg'
  label?: string
}) {
  const clamped = Math.max(0, Math.min(100, score))
  const radius = 43
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)
  const strokeColor =
    clamped >= 78 ? 'var(--gold)' : clamped >= 55 ? 'var(--accent)' : 'var(--ink-3)'

  return (
    <div
      className={`score-dial score-dial--${size}`}
      role="img"
      aria-label={`${label}: ${score.toFixed(1)} out of 100`}
    >
      <svg className="score-dial__svg" viewBox="0 0 100 100" aria-hidden="true">
        <circle
          className="score-dial__track"
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="5.5"
        />
        <circle
          className="score-dial__arc"
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <div className="score-dial__inner">
        <span className="score-dial__value">{score.toFixed(1)}</span>
        <span className="score-dial__label">{label}</span>
      </div>
    </div>
  )
}

export function ScoreBar({
  value,
  color = 'var(--ink)',
  track = true,
}: {
  value: number
  color?: string
  track?: boolean
}) {
  return (
    <span
      className={`score-bar${track ? ' score-bar--tracked' : ''}`}
      aria-hidden="true"
      style={
        {
          '--bar-value': `${Math.max(0, Math.min(100, value))}%`,
          '--bar-color': color,
        } as CSSProperties
      }
    >
      <span className="score-bar__fill" />
    </span>
  )
}

export function StatusChip({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) {
  return <span className={`status-chip status-chip--${tone}`}>{children}</span>
}

export function XIcon({ size = 12 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

export function CheckMark({ checked }: { checked: boolean }) {
  return (
    <span className={`check-mark${checked ? ' is-checked' : ''}`} aria-hidden="true">
      {checked && <Check size={12} strokeWidth={2.7} />}
    </span>
  )
}

export function WeightChip({
  label,
  value,
  color,
}: {
  label: string
  value: number
  color?: string
}) {
  return (
    <span className="weight-chip" title={`${label}: ${value.toFixed(0)}% of your lens`}>
      <span className="weight-chip__swatch" style={{ background: color ?? 'var(--ink)' }} />
      {label}
      <span className="weight-chip__value">{value.toFixed(0)}</span>
    </span>
  )
}

export function EmptyState({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string
  title: string
  children?: ReactNode
}) {
  return (
    <div className="empty-state">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h3>{title}</h3>
      {children && <div className="empty-state__body">{children}</div>}
    </div>
  )
}
