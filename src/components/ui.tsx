import type { CSSProperties, ReactNode } from 'react'
import { Check, Info } from 'lucide-react'
import { PROVENANCE, type MetricKind } from '../lib/benchmarks'
import { confidenceLabel } from '../lib/scoring'
import type { Creator } from '../lib/types'
import { formatPct } from '../lib/format'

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
      <span>{creator.name.slice(0, 1)}</span>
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
  index,
  tone = 'default',
}: {
  children: ReactNode
  index?: string
  tone?: 'default' | 'acid'
}) {
  return (
    <div className={`section-label${tone === 'acid' ? ' section-label--acid' : ''}`}>
      {index && <span className="section-label__index">{index}</span>}
      <span>{children}</span>
    </div>
  )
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
  const style = {
    '--score': `${Math.max(0, Math.min(100, score)) * 3.6}deg`,
  } as CSSProperties
  return (
    <div
      className={`score-dial score-dial--${size}`}
      style={style}
      role="img"
      aria-label={`${label}: ${score.toFixed(1)} out of 100`}
    >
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
