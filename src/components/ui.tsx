import type { CSSProperties, ReactNode } from 'react'
import { Check, Info } from 'lucide-react'
import { PROVENANCE, type MetricKind } from '../lib/benchmarks'
import { confidenceLabel } from '../lib/scoring'
import type { Creator } from '../lib/types'
import { formatPct } from '../lib/format'
import { LAB_LOGOS } from './labLogos'

const CREATOR_BRAND_ACCENT: Record<string, string> = {
  anthropic: '#c97b59',
  openai: '#3f9c7b',
  google: '#5887d8',
  deepseek: '#5b72d6',
  meta: '#4b86d4',
  mistral: '#cf7c3c',
  xai: '#9aa4b2',
  alibaba: '#7c6fd4',
  kimi: '#3a98b0',
  minimax: '#c46888',
  nvidia: '#63a33f',
  zai: '#4c7cc7',
  aws: '#c98a38',
  stepfun: '#4a85c9',
  tencent: '#467cd1',
  baidu: '#4d73cc',
  xiaomi: '#cf7438',
  upstage: '#7a6cc4',
  reflection: '#7284a8',
  'agnes-ai': '#8c72bd',
  inclusionai: '#4a9688',
  'thinking-machines': '#8c78bf',
}

function creatorMonogram(name: string): string {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

function CreatorSymbol({ slug, name }: { slug: string; name: string }) {
  const logo = LAB_LOGOS[slug]
  if (logo) {
    return (
      <svg viewBox={logo.viewBox} fill="currentColor" fillRule={logo.fillRule}>
        {logo.paths.map((p, idx) => (
          <path key={idx} d={p.d} clipRule={p.clipRule} fillRule={p.fillRule} />
        ))}
      </svg>
    )
  }
  return <span>{creatorMonogram(name)}</span>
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
  const accent = CREATOR_BRAND_ACCENT[creator.slug] ?? creator.color
  const style = {
    '--creator-color': accent,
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
