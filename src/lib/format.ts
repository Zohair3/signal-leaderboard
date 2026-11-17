import type { MetricUnit } from './benchmarks'

const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function formatScore(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return decimal.format(value)
}

export function formatPercent(
  value: number | null | undefined,
  digits = 1,
  alreadyPercent = false,
): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const percent = alreadyPercent ? value : value * 100
  return `${percent.toFixed(digits)}%`
}

export function formatIndex(value: number | null | undefined, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return '-'
  if (Math.abs(value) >= 1000) return integer.format(value)
  return value.toFixed(digits)
}

export function formatElo(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return integer.format(value)
}

export function formatUsd(value: number | null | undefined, precise = false): string {
  if (value == null || !Number.isFinite(value)) return '-'
  if (value === 0) return '$0'
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  if (abs >= 1000) {
    return `${sign}$${abs.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
  }
  if (abs < 0.01) return `${sign}$${abs.toFixed(3)}`
  if (abs < 1) return `${sign}$${abs.toFixed(precise ? 3 : 2)}`
  if (abs < 10) return `${sign}$${abs.toFixed(2)}`
  return `${sign}$${abs.toFixed(precise ? 1 : 1)}`
}

export function formatSpeed(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (value < 10) return `${value.toFixed(1)}`
  return `${integer.format(value)}`
}

export function formatContext(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (value >= 1_000_000) {
    const millions = value / 1_000_000
    return `${millions >= 10 ? integer.format(millions) : millions.toFixed(millions % 1 === 0 ? 0 : 1)}M`
  }
  if (value >= 1_000) return `${Math.round(value / 1_000)}K`
  return integer.format(value)
}

export function formatTokens(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (value < 1000) return integer.format(value)
  return compact.format(value)
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return '—'
  if (seconds < 1) return `${Math.round(seconds * 1000)}ms`
  if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`
  if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60)
    const rest = Math.round(seconds % 60)
    return rest ? `${minutes}m ${rest}s` : `${minutes}m`
  }
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.round((seconds % 3600) / 60)
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`
}

export function formatDurationCompact(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return '—'
  if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`
  if (seconds < 3600) return `${(seconds / 60).toFixed(seconds < 600 ? 1 : 0)}m`
  return `${(seconds / 3600).toFixed(1)}h`
}

export function formatMs(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return '—'
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`
  return `${seconds.toFixed(1)} s`
}

export function formatMetricValue(unit: MetricUnit, value: number | null): string {
  if (value == null) return '—'
  switch (unit) {
    case 'percent':
      return formatPercent(value)
    case 'index':
      return formatIndex(value)
    case 'elo':
      return formatElo(value)
    case 'usd':
      return formatUsd(value)
    case 'speed':
      return `${formatSpeed(value)} tok/s`
    case 'duration':
      return formatDuration(value)
    case 'context':
      return formatContext(value)
    case 'score100':
      return value.toFixed(1)
    case 'rate':
      return formatPercent(value)
    default:
      return String(value)
  }
}

export function formatPct(value: number | null | undefined, digits = 0): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${value.toFixed(digits)}%`
}

/** One-decimal percentage with trailing `.0` removed. Used by the benchmark mix. */
export function formatMixPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const rounded = Math.round(value * 10) / 10
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`
}

export function ordinal(value: number): string {
  const mod10 = value % 10
  const mod100 = value % 100
  if (mod10 === 1 && mod100 !== 11) return `${value}st`
  if (mod10 === 2 && mod100 !== 12) return `${value}nd`
  if (mod10 === 3 && mod100 !== 13) return `${value}rd`
  return `${value}th`
}

export function formatDate(date: string | null | undefined): string {
  if (!date) return '—'
  const parsed = new Date(`${date}T12:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function formatShortDate(date: string | null | undefined): string {
  if (!date) return '—'
  const parsed = new Date(`${date}T12:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  })
}

export function relativeAge(date: string | null | undefined): string {
  if (!date) return '—'
  const parsed = new Date(`${date}T12:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return '—'
  const now = new Date('2026-10-31T12:00:00Z')
  const days = Math.max(0, Math.round((now.getTime() - parsed.getTime()) / 86_400_000))
  if (days === 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 30) return `${days}d ago`
  if (days < 365) return `${Math.round(days / 30)}mo ago`
  return `${(days / 365).toFixed(1)}y ago`
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural ?? `${singular}s`)
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function scaleLinear(
  value: number,
  inputMin: number,
  inputMax: number,
  outputMin: number,
  outputMax: number,
): number {
  if (inputMax === inputMin) return (outputMin + outputMax) / 2
  return (
    outputMin +
    ((value - inputMin) / (inputMax - inputMin)) * (outputMax - outputMin)
  )
}
