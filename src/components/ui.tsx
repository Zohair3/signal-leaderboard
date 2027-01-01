import type { CSSProperties, ReactNode } from 'react'
import { Check, Info } from 'lucide-react'
import { PROVENANCE, type MetricKind } from '../lib/benchmarks'
import { confidenceLabel } from '../lib/scoring'
import type { Creator } from '../lib/types'
import { formatPct } from '../lib/format'

const CREATOR_BRAND_ACCENT: Record<string, string> = {
  anthropic: '#e08b67',
  openai: '#34d399',
  google: '#60a5fa',
  deepseek: '#818cf8',
  meta: '#38bdf8',
  mistral: '#fb923c',
  xai: '#e2e8f0',
  alibaba: '#a78bfa',
  kimi: '#22d3ee',
  minimax: '#f472b6',
  nvidia: '#4ade80',
  zai: '#f59e0b',
  aws: '#fbbf24',
  'thinking-machines': '#c084fc',
  tencent: '#3b82f6',
  baidu: '#60a5fa',
  xiaomi: '#fb923c',
  upstage: '#a78bfa',
}

function creatorMonogram(name: string): string {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

function CreatorSymbol({ slug, name }: { slug: string; name: string }) {
  switch (slug) {
    case 'anthropic':
      // Iconic Anthropic slanted A + angled parallel right stroke
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M13.9 5h2.55l4.55 14h-2.55L13.9 5Z" />
          <path d="M7.55 5h2.6l4.55 14h-2.58l-.92-3.05H6.48L5.55 19H3l4.55-14Zm-.37 8.75h3.3l-1.65-5.4-1.65 5.4Z" />
        </svg>
      )
    case 'openai':
      // 6-petal interwoven geometric blossom
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4.2a3.6 3.6 0 0 1 3.12 1.8l2.58 4.46a3.6 3.6 0 0 1-1.32 4.92l-4.46 2.58a3.6 3.6 0 0 1-4.92-1.32L4.42 12.18A3.6 3.6 0 0 1 5.74 7.26l4.46-2.58A3.6 3.6 0 0 1 12 4.2Z" />
          <path d="M12 8.2 15.3 10.1v3.8L12 15.8l-3.3-1.9v-3.8L12 8.2Z" />
          <path d="M12 4.2v4M18.7 8.1l-3.4 2M18.7 15.9l-3.4-2M12 19.8v-4M5.3 15.9l3.4-2M5.3 8.1l3.4 2" />
        </svg>
      )
    case 'google':
      // Smooth 4-pointed Gemini concave star
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.5c.85 5.1 4.4 8.65 9.5 9.5-5.1.85-8.65 4.4-9.5 9.5-.85-5.1-4.4-8.65-9.5-9.5 5.1-.85 8.65-4.4 9.5-9.5Z" />
        </svg>
      )
    case 'deepseek':
      // Crisp whale/wave silhouette crest
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.2 9.4c-1.4-2.1-4.2-3.4-7.4-3.4-4.7 0-8.3 2.9-8.8 6.8-.1.9.4 1.8 1.2 2.2 1.8.9 4.2 1.4 6.8 1.4 3.4 0 6.5-1.1 8.4-3.1.5-.5.6-1.3.2-2l-.4-1.9Zm-4.9 1.9a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z" />
          <path d="M4.2 17.5c2.2 1.1 4.9 1.6 7.8 1.6 2.9 0 5.6-.6 7.8-1.6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    case 'meta':
      // Smooth Meta Mobius infinity mark
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7.3 16.2c-2.3 0-3.8-1.9-3.8-4.2s1.6-4.2 3.8-4.2c3.2 0 6.2 8.4 9.4 8.4 2.2 0 3.8-1.9 3.8-4.2s-1.5-4.2-3.8-4.2c-3.2 0-6.2 8.4-9.4 8.4Z" />
        </svg>
      )
    case 'mistral':
      // Authentic Mistral stepped pixel M mark
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <rect x="3.5" y="4.5" width="3.8" height="3.2" rx="0.5" />
          <rect x="16.7" y="4.5" width="3.8" height="3.2" rx="0.5" />
          <rect x="3.5" y="8.6" width="7.2" height="3.2" rx="0.5" />
          <rect x="13.3" y="8.6" width="7.2" height="3.2" rx="0.5" />
          <rect x="3.5" y="12.7" width="17" height="3.2" rx="0.5" />
          <rect x="3.5" y="16.8" width="3.8" height="3.2" rx="0.5" />
          <rect x="10.1" y="16.8" width="3.8" height="3.2" rx="0.5" />
          <rect x="16.7" y="16.8" width="3.8" height="3.2" rx="0.5" />
        </svg>
      )
    case 'xai':
      // Iconic bold diagonal xAI slash mark
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M16.9 4h2.9L13.1 13.3 19.6 20h-2.9l-5-5.3L6.6 20H3.7l7.2-10.1L4.7 4h2.9l4.6 4.8L16.9 4Z" />
        </svg>
      )
    case 'alibaba':
      // Faceted hexagonal Qwen prism
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
          <polygon points="12,3.2 19.8,7.6 19.8,16.4 12,20.8 4.2,16.4 4.2,7.6" />
          <polygon points="12,7.4 16.1,9.8 16.1,14.2 12,16.6 7.9,14.2 7.9,9.8" fill="currentColor" stroke="none" opacity="0.85" />
        </svg>
      )
    case 'kimi':
      // Crescent moon & star
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M14.7 4.2A8.1 8.1 0 1 0 19.8 15a6.6 6.6 0 0 1-5.1-10.8Z" />
          <path d="M18 5.2l.65 1.85L20.5 7.7l-1.85.65L18 10.2l-.65-1.85-1.85-.65 1.85-.65L18 5.2Z" />
        </svg>
      )
    case 'minimax':
      // Dynamic acoustic pulse bars
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <rect x="3.5" y="9.5" width="2.5" height="5" rx="1.25" />
          <rect x="7.8" y="6" width="2.5" height="12" rx="1.25" />
          <rect x="12.1" y="3.5" width="2.5" height="17" rx="1.25" />
          <rect x="16.4" y="7" width="2.5" height="10" rx="1.25" />
        </svg>
      )
    case 'nvidia':
      // Spiral precision eye mark
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12c2.2-4 5.4-6 9-6s6.8 2 9 6c-2.2 4-5.4 6-9 6s-6.8-2-9-6Z" />
          <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'zai':
      // Sharp precision Z lightning mark
      return (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M5 5.5h14v2.6L9.2 15.9H19v2.6H5v-2.6l9.8-7.8H5V5.5Z" />
        </svg>
      )
    case 'aws':
      // Precision isometric cube
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3.5 19.2 7.6v8.8L12 20.5 4.8 16.4V7.6L12 3.5Z" />
          <path d="M12 12 19.2 7.6M12 12 4.8 7.6M12 12v8.5" />
        </svg>
      )
    case 'thinking-machines':
      // Concentric orbital rings
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85">
          <circle cx="12" cy="12" r="7.8" />
          <circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none" />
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
