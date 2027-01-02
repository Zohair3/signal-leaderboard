import { Fragment, useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ArrowUpRight, Box, Scan, Sigma, Waves } from 'lucide-react'
import {
  DIMENSIONS,
  DIMENSION_BY_ID,
  type DimensionId,
} from '../lib/benchmarks'
import {
  formatContext,
  formatDuration,
  formatPct,
  formatScore,
  formatSpeed,
  formatUsd,
  ordinal,
} from '../lib/format'
import { navigate, usePersistentState } from '../lib/hooks'
import { modelTaskClock, providerTaskClock } from '../lib/operations'
import { normalizeWeights, type Profile } from '../lib/profiles'
import {
  simulateRankStability,
  type ScoreSet,
  type ScoredModel,
} from '../lib/scoring'

const INK = 'var(--ink)'
const INK_3 = 'var(--ink-3)'
const LINE = 'var(--line)'
const GRID = 'var(--grid)'
const ACID = 'var(--acid)'
const LEADER = 'var(--chart-leader)'
const PAPER = 'var(--paper-raised)'

interface ActiveChartPoint {
  slug: string
  cx: number
  cy: number
  content: ReactNode
}

function ChartTooltip({
  point,
  width,
  height,
  children,
}: {
  point: ActiveChartPoint
  width: number
  height: number
  children?: ReactNode
}) {
  const alignLeft = point.cx > width * 0.62
  const below = point.cy < height * 0.32
  return (
    <div
      className={`chart-tip${alignLeft ? ' chart-tip--left' : ''}${below ? ' chart-tip--below' : ''}`}
      style={
        {
          left: `${(point.cx / width) * 100}%`,
          top: `${(point.cy / height) * 100}%`,
        } as CSSProperties
      }
    >
      {point.content}
      {children}
    </div>
  )
}

function ChartLegend({
  items,
}: {
  items: Array<{ label: string; color: string; hollow?: boolean }>
}) {
  return (
    <div className="chart-legend">
      {items.map((item) => (
        <span className="chart-legend__item" key={item.label}>
          <span
            className={`chart-legend__swatch${item.hollow ? ' is-hollow' : ''}`}
            style={{ '--swatch-color': item.color } as CSSProperties}
          />
          {item.label}
        </span>
      ))}
    </div>
  )
}

function axisMoney(value: number): string {
  if (value < 0.1) return `$${value.toFixed(2)}`
  if (value < 1) return `$${value.toFixed(2)}`
  if (value < 10) return `$${value.toFixed(value < 2 ? 1 : 0)}`
  return `$${Math.round(value)}`
}

function axisTime(value: number): string {
  if (value < 60) return `${Math.round(value)}s`
  if (value < 3600) return `${Math.round(value / 60)}m`
  return `${(value / 3600).toFixed(1)}h`
}

function truncateText(value: string, max = 17): string {
  if (value.length <= max) return value
  return `${value.slice(0, max - 1)}…`
}

function modelChartLabel(model: ScoredModel['model']): string {
  const words = model.name.split(/\s+/)
  if (words.length <= 2) return model.name
  return `${words[0]} ${words[1]}`
}

/* ------------------------------------------------------------------ */
/* Capability / cost map                                              */
/* ------------------------------------------------------------------ */

export function CapabilityCostMap({
  results,
  compact = false,
}: {
  results: ScoredModel[]
  compact?: boolean
}) {
  const [active, setActive] = useState<string | null>(null)
  const width = 880
  const height = compact ? 430 : 500
  const margin = { top: 32, right: 28, bottom: 58, left: 64 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const points = useMemo(
    () =>
      results
        .filter((result) => (result.model.cost.perTask ?? 0) > 0)
        .map((result) => ({
          result,
          cost: result.model.cost.perTask as number,
          context: result.model.contextWindow ?? 0,
          open: result.model.isOpenWeights,
        })),
    [results],
  )
  const missingCost = results.length - points.length

  const domains = useMemo(() => {
    if (!points.length) {
      return { xMin: 0, xMax: 10, yMin: 0, yMax: 100 }
    }
    const costs = points.map((point) => point.cost).sort((a, b) => a - b)
    const scores = points.map((point) => point.result.score)
    const rawMax = costs[costs.length - 1]
    const xMax = Math.max(1, Math.ceil(rawMax * 1.08))
    const yMin = Math.max(0, Math.floor((Math.min(...scores) - 8) / 10) * 10)
    const yMax = Math.min(100, Math.ceil((Math.max(...scores) + 6) / 10) * 10)
    return { xMin: 0, xMax, yMin, yMax }
  }, [points])

  const xFor = (cost: number) =>
    margin.left + ((cost - domains.xMin) / Math.max(0.01, domains.xMax - domains.xMin)) * innerW
  const yFor = (score: number) =>
    margin.top + innerH - ((score - domains.yMin) / (domains.yMax - domains.yMin)) * innerH

  const xTicks = useMemo(() => {
    const step = domains.xMax <= 5 ? 1 : domains.xMax <= 15 ? 3 : domains.xMax <= 30 ? 5 : Math.ceil(domains.xMax / 5)
    const ticks: number[] = []
    for (let v = 0; v <= domains.xMax; v += step) ticks.push(v)
    if (ticks[ticks.length - 1] < domains.xMax) ticks.push(domains.xMax)
    return ticks
  }, [domains.xMax])
  const yTickValues: number[] = []
  for (let tick = domains.yMin; tick <= domains.yMax; tick += 10) yTickValues.push(tick)

  const frontier = useMemo(() => {
    const sorted = [...points].sort((a, b) => a.cost - b.cost)
    const result: typeof sorted = []
    let best = -1
    for (const point of sorted) {
      if (point.result.score > best) {
        best = point.result.score
        result.push(point)
      }
    }
    return result
  }, [points])

  const activePoint = points.find((point) => point.result.model.slug === active)
  const activeChart = activePoint
    ? {
        slug: activePoint.result.model.slug,
        cx: xFor(activePoint.cost),
        cy: yFor(activePoint.result.score),
        content: (
          <>
            <span className="chart-tip__eyebrow">{activePoint.result.model.creator.name}</span>
            <strong>{activePoint.result.model.name}</strong>
            <div className="chart-tip__rows">
              <span>Signal score</span>
              <b>{formatScore(activePoint.result.score)}</b>
              <span>Cost / task</span>
              <b>{formatUsd(activePoint.cost)}</b>
              <span>Task time</span>
              <b>
                {modelTaskClock(activePoint.result.model)
                  ? formatDuration(modelTaskClock(activePoint.result.model)?.total ?? 0)
                  : '—'}
              </b>
              <span>Context</span>
              <b>{formatContext(activePoint.result.model.contextWindow)}</b>
            </div>
            <span className="chart-tip__cta">
              Open model <ArrowUpRight size={11} />
            </span>
          </>
        ),
      }
    : null

  const labelled = [...points]
    .sort((a, b) => b.result.score - a.result.score)
    .slice(0, 3)
  if (!points.length) {
    return (
      <div className="chart-empty">
        <p>No models with cost data in this view.</p>
      </div>
    )
  }

  return (
    <div className="chart-block">
      <div className="chart-stage">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Scatter plot of Signal score against cost per task. Higher and further left is better."
          className="chart-svg"
        >
          <title>Capability versus cost</title>
          <desc>
            Each point is a model. The horizontal axis is linear cost per task. The vertical
            axis is the Signal score under your current lens.
          </desc>
          {yTickValues.map((tick) => (
            <g key={`y-${tick}`}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={yFor(tick)}
                y2={yFor(tick)}
                stroke={GRID}
                strokeWidth={0.8}
              />
              <text x={margin.left - 12} y={yFor(tick) + 3} textAnchor="end" className="chart-axis">
                {tick}
              </text>
            </g>
          ))}
          {xTicks.map((tick) => (
            <g key={`x-${tick}`}>
              <line
                x1={xFor(tick)}
                x2={xFor(tick)}
                y1={margin.top}
                y2={margin.top + innerH}
                stroke={GRID}
                strokeWidth={0.8}
              />
              <text
                x={xFor(tick)}
                y={margin.top + innerH + 20}
                textAnchor="middle"
                className="chart-axis"
              >
                {axisMoney(tick)}
              </text>
            </g>
          ))}

          <text
            x={margin.left}
            y={margin.top - 13}
            className="chart-axis chart-axis--label"
            textAnchor="start"
          >
            SIGNAL SCORE ↑
          </text>
          <text
            x={width - margin.right}
            y={margin.top + innerH + 44}
            className="chart-axis chart-axis--label"
            textAnchor="end"
          >
            COST PER TASK → (LINEAR)
          </text>

          <path
            d={frontier
              .map((point, index) => {
                const x = xFor(point.cost)
                const y = yFor(point.result.score)
                if (index === 0) return `M ${x} ${y}`
                const previous = frontier[index - 1]
                const prevY = yFor(previous.result.score)
                return `L ${x} ${prevY} L ${x} ${y}`
              })
              .join(' ')}
            fill="none"
            stroke={INK_3}
            strokeWidth={1.2}
            strokeDasharray="3 5"
            opacity={0.8}
          />
          <text
            x={
              frontier.length
                ? xFor(frontier[Math.floor(frontier.length / 2)].cost) + 8
                : margin.left
            }
            y={
              frontier.length
                ? yFor(frontier[Math.floor(frontier.length / 2)].result.score) - 12
                : margin.top
            }
            className="chart-annotation"
          >
            efficient edge
          </text>

          {points.map((point) => {
            const x = xFor(point.cost)
            const y = yFor(point.result.score)
            const radius =
              4.5 + Math.min(4.5, Math.log10(Math.max(1, point.context / 100_000)) * 1.8)
            const isActive = point.result.model.slug === active
            return (
              <g
                key={point.result.model.slug}
                className={`chart-point${isActive ? ' is-active' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${point.result.model.name}: score ${point.result.score.toFixed(
                  1,
                )}, ${formatUsd(point.cost)} per task`}
                onMouseEnter={() => setActive(point.result.model.slug)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(point.result.model.slug)}
                onBlur={() => setActive(null)}
                onClick={() => navigate({ name: 'model', slug: point.result.model.slug })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    navigate({ name: 'model', slug: point.result.model.slug })
                  }
                }}
              >
                <circle cx={x} cy={y} r={radius + 8} fill="transparent" />
                {isActive && (
                  <circle
                    cx={x}
                    cy={y}
                    r={radius + 5}
                    fill="none"
                    stroke={ACID}
                    strokeWidth={2}
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={radius}
                  fill={point.open ? PAPER : point.result.model.creator.color}
                  stroke={point.result.model.creator.color}
                  strokeWidth={point.open ? 1.8 : 0.8}
                  opacity={active && !isActive ? 0.34 : 0.92}
                />
                {labelled.some(
                  (labelPoint) => labelPoint.result.model.slug === point.result.model.slug,
                ) && (
                  <text
                    x={x + radius + 6}
                    y={y - 4}
                    className="chart-point-label"
                    opacity={active && !isActive ? 0.2 : 1}
                  >
                    {modelChartLabel(point.result.model)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        {activeChart && <ChartTooltip point={activeChart} width={width} height={height} />}
      </div>
      <div className="chart-footer">
        <ChartLegend
          items={[
            { label: 'Open weights', color: 'var(--ink)', hollow: true },
            { label: 'Proprietary', color: 'var(--ink)' },
            { label: 'Bubble = context reach', color: 'var(--ink-3)' },
          ]}
        />
        <span className="chart-note">
          n={points.length} with cost data
          {missingCost > 0 ? ` · ${missingCost} missing cost` : ''}
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Capability / task-time map                                         */
/* ------------------------------------------------------------------ */

export function CapabilityTimeMap({
  results,
  compact = false,
}: {
  results: ScoredModel[]
  compact?: boolean
}) {
  const [active, setActive] = useState<string | null>(null)
  const width = 880
  const height = compact ? 430 : 500
  const margin = { top: 32, right: 28, bottom: 58, left: 64 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  type TimePoint = { result: ScoredModel; time: number; context: number; open: boolean }

  const points = useMemo(() => {
    const rows: TimePoint[] = []
    for (const result of results) {
      const clock = modelTaskClock(result.model)
      if (!clock || clock.total <= 0) continue
      rows.push({
        result,
        time: clock.total,
        context: result.model.contextWindow ?? 0,
        open: result.model.isOpenWeights,
      })
    }
    return rows
  }, [results])
  const missingTime = results.length - points.length

  const domains = useMemo(() => {
    if (!points.length) {
      return { xMin: 10, xMax: 3600, yMin: 0, yMax: 100 }
    }
    const times = points.map((point) => point.time).sort((a, b) => a - b)
    const scores = points.map((point) => point.result.score)
    const xMin = Math.max(10, times[0] * 0.75)
    const xMax = Math.max(times[times.length - 1] * 1.35, xMin * 2)
    const yMin = Math.max(0, Math.floor((Math.min(...scores) - 8) / 10) * 10)
    const yMax = Math.min(100, Math.ceil((Math.max(...scores) + 6) / 10) * 10)
    return { xMin, xMax, yMin, yMax }
  }, [points])

  const logMin = Math.log10(domains.xMin)
  const logMax = Math.log10(domains.xMax)
  const xFor = (time: number) =>
    margin.left + ((Math.log10(time) - logMin) / (logMax - logMin)) * innerW
  const yFor = (score: number) =>
    margin.top + innerH - ((score - domains.yMin) / (domains.yMax - domains.yMin)) * innerH

  const xTicks = [15, 30, 60, 120, 300, 600, 1200, 2400, 3600, 7200].filter(
    (tick) => tick >= domains.xMin && tick <= domains.xMax,
  )
  const yTickValues: number[] = []
  for (let tick = domains.yMin; tick <= domains.yMax; tick += 10) yTickValues.push(tick)

  const frontier = useMemo(() => {
    const sorted = [...points].sort((a, b) => a.time - b.time)
    const result: typeof sorted = []
    let best = -1
    for (const point of sorted) {
      if (point.result.score > best) {
        best = point.result.score
        result.push(point)
      }
    }
    return result
  }, [points])

  const activePoint = points.find((point) => point.result.model.slug === active)
  const activeChart = activePoint
    ? {
        slug: activePoint.result.model.slug,
        cx: xFor(activePoint.time),
        cy: yFor(activePoint.result.score),
        content: (
          <>
            <span className="chart-tip__eyebrow">{activePoint.result.model.creator.name}</span>
            <strong>{activePoint.result.model.name}</strong>
            <div className="chart-tip__rows">
              <span>Signal score</span>
              <b>{formatScore(activePoint.result.score)}</b>
              <span>Task time</span>
              <b>{formatDuration(activePoint.time)}</b>
              <span>Cost / task</span>
              <b>{formatUsd(activePoint.result.model.cost.perTask ?? 0)}</b>
              <span>Context</span>
              <b>{formatContext(activePoint.result.model.contextWindow)}</b>
            </div>
            <span className="chart-tip__cta">
              Open model <ArrowUpRight size={11} />
            </span>
          </>
        ),
      }
    : null

  const labelled = [...points]
    .sort((a, b) => b.result.score - a.result.score)
    .slice(0, 2)

  if (!points.length) {
    return (
      <div className="chart-empty">
        <p>No models with task-time data in this view.</p>
      </div>
    )
  }

  return (
    <div className="chart-block">
      <div className="chart-stage">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Scatter plot of Signal score against modelled task time. Higher and further left is better."
          className="chart-svg"
        >
          <title>Capability versus task time</title>
          <desc>
            Each point is a model. The horizontal axis is logarithmic modelled task time. The
            vertical axis is the Signal score under your current lens.
          </desc>
          {yTickValues.map((tick) => (
            <g key={`y-${tick}`}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={yFor(tick)}
                y2={yFor(tick)}
                stroke={GRID}
                strokeWidth={0.8}
              />
              <text x={margin.left - 12} y={yFor(tick) + 3} textAnchor="end" className="chart-axis">
                {tick}
              </text>
            </g>
          ))}
          {xTicks.map((tick) => (
            <g key={`x-${tick}`}>
              <line
                x1={xFor(tick)}
                x2={xFor(tick)}
                y1={margin.top}
                y2={margin.top + innerH}
                stroke={GRID}
                strokeWidth={0.8}
              />
              <text
                x={xFor(tick)}
                y={margin.top + innerH + 20}
                textAnchor="middle"
                className="chart-axis"
              >
                {axisTime(tick)}
              </text>
            </g>
          ))}

          <text
            x={margin.left}
            y={margin.top - 13}
            className="chart-axis chart-axis--label"
            textAnchor="start"
          >
            SIGNAL SCORE ↑
          </text>
          <text
            x={width - margin.right}
            y={margin.top + innerH + 44}
            className="chart-axis chart-axis--label"
            textAnchor="end"
          >
            TASK TIME → (LOG) · LOWER IS FASTER
          </text>

          <path
            d={frontier
              .map((point, index) => {
                const x = xFor(point.time)
                const y = yFor(point.result.score)
                if (index === 0) return `M ${x} ${y}`
                const previous = frontier[index - 1]
                const prevY = yFor(previous.result.score)
                return `L ${x} ${prevY} L ${x} ${y}`
              })
              .join(' ')}
            fill="none"
            stroke={INK_3}
            strokeWidth={1.2}
            strokeDasharray="3 5"
            opacity={0.8}
          />
          <text
            x={
              frontier.length
                ? xFor(frontier[Math.floor(frontier.length / 2)].time) + 8
                : margin.left
            }
            y={
              frontier.length
                ? yFor(frontier[Math.floor(frontier.length / 2)].result.score) - 12
                : margin.top
            }
            className="chart-annotation"
          >
            efficient edge
          </text>

          {points.map((point) => {
            const x = xFor(point.time)
            const y = yFor(point.result.score)
            const radius =
              4.5 + Math.min(4.5, Math.log10(Math.max(1, point.context / 100_000)) * 1.8)
            const isActive = point.result.model.slug === active
            return (
              <g
                key={point.result.model.slug}
                className={`chart-point${isActive ? ' is-active' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${point.result.model.name}: score ${point.result.score.toFixed(
                  1,
                )}, ${formatDuration(point.time)} task time`}
                onMouseEnter={() => setActive(point.result.model.slug)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(point.result.model.slug)}
                onBlur={() => setActive(null)}
                onClick={() => navigate({ name: 'model', slug: point.result.model.slug })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    navigate({ name: 'model', slug: point.result.model.slug })
                  }
                }}
              >
                <circle cx={x} cy={y} r={radius + 8} fill="transparent" />
                {isActive && (
                  <circle
                    cx={x}
                    cy={y}
                    r={radius + 5}
                    fill="none"
                    stroke={ACID}
                    strokeWidth={2}
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={radius}
                  fill={point.open ? PAPER : point.result.model.creator.color}
                  stroke={point.result.model.creator.color}
                  strokeWidth={point.open ? 1.8 : 0.8}
                  opacity={active && !isActive ? 0.34 : 0.92}
                />
                {labelled.some(
                  (labelPoint) => labelPoint.result.model.slug === point.result.model.slug,
                ) && (
                  <text
                    x={x + radius + 6}
                    y={y - 4}
                    className="chart-point-label"
                    opacity={active && !isActive ? 0.2 : 1}
                  >
                    {modelChartLabel(point.result.model)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        {activeChart && <ChartTooltip point={activeChart} width={width} height={height} />}
      </div>
      <div className="chart-footer">
        <ChartLegend
          items={[
            { label: 'Open weights', color: 'var(--ink)', hollow: true },
            { label: 'Proprietary', color: 'var(--ink)' },
            { label: 'Bubble = context reach', color: 'var(--ink-3)' },
          ]}
        />
        <span className="chart-note">
          n={points.length} with task-time data
          {missingTime > 0 ? ` · ${missingTime} missing clock` : ''}
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Human signal gap                                                   */
/* ------------------------------------------------------------------ */

export function HumanSignalGap({ results }: { results: ScoredModel[] }) {
  const [active, setActive] = useState<string | null>(null)
  const width = 880
  const height = 500
  const margin = { top: 36, right: 32, bottom: 58, left: 62 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const rated = results.filter((result) => result.model.arena != null)
  const ranked = [...rated].sort((a, b) => {
    const left = a.model.arena?.overall.rating ?? 0
    const right = b.model.arena?.overall.rating ?? 0
    return left - right
  })
  const arenaPercentile = new Map<string, number>()
  for (let index = 0; index < ranked.length; index += 1) {
    const slug = ranked[index].model.slug
    const previous = index > 0 ? ranked[index - 1] : null
    const next = index < ranked.length - 1 ? ranked[index + 1] : null
    const rating = ranked[index].model.arena?.overall.rating ?? 0
    let start = index
    let end = index
    while (
      previous &&
      start > 0 &&
      (ranked[start - 1].model.arena?.overall.rating ?? 0) === rating
    ) {
      start -= 1
    }
    while (
      next &&
      end < ranked.length - 1 &&
      (ranked[end + 1].model.arena?.overall.rating ?? 0) === rating
    ) {
      end += 1
    }
    arenaPercentile.set(slug, ranked.length > 1 ? (100 * (start + end)) / 2 / (ranked.length - 1) : 50)
  }

  const points = rated.map((result) => {
    const x = result.dimensions.reasoning.score ?? 50
    const y = arenaPercentile.get(result.model.slug) ?? 50
    return { result, x, y }
  })

  const xFor = (value: number) => margin.left + (value / 100) * innerW
  const yFor = (value: number) => margin.top + innerH - (value / 100) * innerH

  const outliers = [...points]
    .sort((a, b) => Math.abs(b.x - b.y) - Math.abs(a.x - a.y))
    .slice(0, 4)
    .map((point) => point.result.model.slug)

  const activePoint = points.find((point) => point.result.model.slug === active)
  const activeChart = activePoint
    ? {
        slug: activePoint.result.model.slug,
        cx: xFor(activePoint.x),
        cy: yFor(activePoint.y),
        content: (
          <>
            <span className="chart-tip__eyebrow">
              {activePoint.result.model.creator.name} · {activePoint.result.model.arena?.overall.votes.toLocaleString()} votes
            </span>
            <strong>{activePoint.result.model.name}</strong>
            <div className="chart-tip__rows">
              <span>Arena percentile</span>
              <b>{Math.round(activePoint.y)}</b>
              <span>AA benchmark percentile</span>
              <b>{Math.round(activePoint.x)}</b>
              <span>Human edge</span>
              <b>
                {activePoint.y - activePoint.x >= 0 ? '+' : ''}
                {Math.round(activePoint.y - activePoint.x)}
              </b>
            </div>
            <span className="chart-tip__cta">
              Open model <ArrowUpRight size={11} />
            </span>
          </>
        ),
      }
    : null

  const tickValues = [0, 25, 50, 75, 100]
  const missing = results.length - rated.length

  return (
    <div className="chart-block">
      <div className="chart-stage">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Scatter plot comparing human Arena preference with benchmark performance."
          className="chart-svg"
        >
          <title>Human signal versus benchmarks</title>
          <desc>
            The horizontal axis is the model's intelligence benchmark percentile. The vertical
            axis is its LMArena human preference percentile. Ratings without human votes are
            excluded.
          </desc>
          {tickValues.map((tick) => (
            <g key={tick}>
              <line
                x1={xFor(tick)}
                x2={xFor(tick)}
                y1={margin.top}
                y2={margin.top + innerH}
                stroke={GRID}
              />
              <line
                x1={margin.left}
                x2={margin.left + innerW}
                y1={yFor(tick)}
                y2={yFor(tick)}
                stroke={GRID}
              />
              <text x={xFor(tick)} y={margin.top + innerH + 20} textAnchor="middle" className="chart-axis">
                {tick}
              </text>
              <text x={margin.left - 12} y={yFor(tick) + 3} textAnchor="end" className="chart-axis">
                {tick}
              </text>
            </g>
          ))}
          <line
            x1={xFor(50)}
            x2={xFor(50)}
            y1={margin.top}
            y2={margin.top + innerH}
            stroke={INK_3}
            strokeDasharray="4 5"
            strokeWidth={1}
          />
          <line
            x1={margin.left}
            x2={margin.left + innerW}
            y1={yFor(50)}
            y2={yFor(50)}
            stroke={INK_3}
            strokeDasharray="4 5"
            strokeWidth={1}
          />
          <line
            x1={xFor(0)}
            y1={yFor(0)}
            x2={xFor(100)}
            y2={yFor(100)}
            stroke={INK_3}
            strokeWidth={0.8}
            opacity={0.45}
          />

          <text x={xFor(50) + 8} y={margin.top + 16} className="chart-quadrant">
             HUMAN FAVOURITES
          </text>
          <text x={xFor(50) + 8} y={margin.top + innerH - 10} className="chart-quadrant">
            CONSENSUS PICKS
          </text>
          <text x={xFor(2)} y={margin.top + 16} className="chart-quadrant">
            OUTSIDE THE BENCHMARKS
          </text>
          <text x={xFor(2)} y={margin.top + innerH - 10} className="chart-quadrant">
            BENCHMARK DARLINGS
          </text>

          <text
            x={margin.left}
            y={margin.top - 14}
            textAnchor="start"
            className="chart-axis chart-axis--label"
          >
            ARENA HUMAN PERCENTILE ↑
          </text>
          <text
            x={width - margin.right}
            y={margin.top + innerH + 46}
            textAnchor="end"
            className="chart-axis chart-axis--label"
          >
            AA BENCHMARK PERCENTILE →
          </text>

          {points.map((point) => {
            const x = xFor(point.x)
            const y = yFor(point.y)
            const isActive = active === point.result.model.slug
            const isOutlier = outliers.includes(point.result.model.slug)
            return (
              <g
                key={point.result.model.slug}
                className={`chart-point${isActive ? ' is-active' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${point.result.model.name}: human percentile ${Math.round(
                  point.y,
                )}, benchmark percentile ${Math.round(point.x)}`}
                onMouseEnter={() => setActive(point.result.model.slug)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(point.result.model.slug)}
                onBlur={() => setActive(null)}
                onClick={() => navigate({ name: 'model', slug: point.result.model.slug })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    navigate({ name: 'model', slug: point.result.model.slug })
                  }
                }}
              >
                <circle cx={x} cy={y} r={18} fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r={isActive ? 8 : 5.5}
                  fill={point.result.model.creator.color}
                  stroke={PAPER}
                  strokeWidth={1.5}
                  opacity={active && !isActive ? 0.32 : 1}
                />
                {isActive && (
                  <circle
                    cx={x}
                    cy={y}
                    r={12}
                    fill="none"
                    stroke={ACID}
                    strokeWidth={2}
                  />
                )}
                {isOutlier && (
                  <text
                    x={x + (point.x > 70 ? -8 : 9)}
                    y={y - 9}
                    textAnchor={point.x > 70 ? 'end' : 'start'}
                    className="chart-point-label"
                    opacity={active && !isActive ? 0.2 : 1}
                  >
                    {truncateText(modelChartLabel(point.result.model), 14)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        {activeChart && <ChartTooltip point={activeChart} width={width} height={height} />}
      </div>
      <div className="chart-footer">
        <span className="chart-note">
          n={rated.length} with human votes · {missing} unrated · dots above the diagonal get more
          love than their benchmarks predict.
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 3D capability volume                                                */
/* ------------------------------------------------------------------ */

type VolumeAxisId = 'capability' | 'cost' | 'time'

interface VolumeWeights {
  capability: number
  cost: number
  time: number
}

const DEFAULT_VOLUME_WEIGHTS: VolumeWeights = {
  capability: 50,
  cost: 25,
  time: 25,
}

const VOLUME_AXES: Array<{ id: VolumeAxisId; label: string; shortLabel: string }> = [
  { id: 'capability', label: 'Capability', shortLabel: 'Capability' },
  { id: 'cost', label: 'Cost', shortLabel: 'Cost' },
  { id: 'time', label: 'Time', shortLabel: 'Time' },
]

function isVolumeWeights(value: unknown): value is VolumeWeights {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<VolumeWeights>
  return (['capability', 'cost', 'time'] as const).every(
    (key) => typeof candidate[key] === 'number' && Number.isFinite(candidate[key]),
  )
}

function capabilityScoreFor(
  result: ScoredModel,
  normalized: Record<string, number>,
): number | null {
  const dimensions = DIMENSIONS.filter((dimension) => dimension.group === 'capability')
  const available = dimensions
    .map((dimension) => ({
      score: result.dimensions[dimension.id].score,
      weight: Math.max(0, normalized[dimension.id] ?? 0),
    }))
    .filter(
      (entry): entry is { score: number; weight: number } => entry.score != null,
    )
  if (!available.length) return null
  const totalWeight = available.reduce((sum, entry) => sum + entry.weight, 0)
  if (totalWeight <= 0) {
    return available.reduce((sum, entry) => sum + entry.score, 0) / available.length
  }
  return (
    available.reduce((sum, entry) => sum + entry.score * entry.weight, 0) / totalWeight
  )
}

interface VolumeEntry {
  result: ScoredModel
  scores: [number, number, number]
  factors: [number, number, number]
  rawVolume: number
  volume: number
}

export function VolumeChart({
  results,
  profile,
}: {
  results: ScoredModel[]
  profile: Profile
}) {
  const [active, setActive] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [weights, setWeights] = usePersistentState<VolumeWeights>(
    'signal:volume-weights:v1',
    DEFAULT_VOLUME_WEIGHTS,
    isVolumeWeights,
  )

  const normalized = useMemo(() => normalizeWeights(profile.weights), [profile.weights])
  const weightTotal = weights.capability + weights.cost + weights.time
  const shares: VolumeWeights =
    weightTotal > 0
      ? {
          capability: weights.capability / weightTotal,
          cost: weights.cost / weightTotal,
          time: weights.time / weightTotal,
        }
      : { capability: 1 / 3, cost: 1 / 3, time: 1 / 3 }
  const shareValues = [shares.capability, shares.cost, shares.time]
  const axisInfo = VOLUME_AXES.map((axis, index) => ({
    ...axis,
    weight: shareValues[index],
  }))
  const axisLabels = axisInfo.map((axis) => axis.label)

  const eligible = (() => {
    const weightByAxis = [shares.capability, shares.cost, shares.time]
    const entries = results
      .map((result) => {
        const capabilityScore = capabilityScoreFor(result, normalized)
        const costScore = result.dimensions.cost.score
        const timeScore = result.dimensions.speed.score
        if (capabilityScore == null || costScore == null || timeScore == null) return null
        const scores: [number, number, number] = [capabilityScore, costScore, timeScore]
        const factors = scores.map(
          (score, index) =>
            0.25 + 0.75 * (score / 100) * (0.3 + 0.7 * weightByAxis[index]),
        ) as [number, number, number]
        const rawVolume =
          Math.pow(scores[0] / 100, shares.capability) *
          Math.pow(scores[1] / 100, shares.cost) *
          Math.pow(scores[2] / 100, shares.time)
        return {
          result,
          scores,
          factors,
          rawVolume,
          volume: 0,
        } satisfies VolumeEntry
      })
      .filter((entry): entry is VolumeEntry => entry != null)
    const maxVolume = entries.reduce((max, entry) => Math.max(max, entry.rawVolume), 0)
    return entries
      .map((entry) => ({
        ...entry,
        volume: maxVolume ? (entry.rawVolume / maxVolume) * 100 : 0,
      }))
      .sort((a, b) => b.volume - a.volume)
  })()

  const shown = showAll ? eligible : eligible.slice(0, 12)
  const columns = showAll ? 5 : 3
  const rows = Math.ceil(shown.length / columns)
  const width = 1000
  const height = 96 + rows * 176
  const cellWidth = 860 / columns
  const startX = 70 + cellWidth / 2

  const setWeight = (id: VolumeAxisId, value: number) => {
    const next = Math.max(0, Math.min(100, Math.round(value)))
    setWeights((current) => ({ ...current, [id]: next }))
  }

  const resetWeights = () => setWeights(DEFAULT_VOLUME_WEIGHTS)

  const positioned = shown.map((entry, index) => {
    const column = index % columns
    const row = Math.floor(index / columns)
    const baseX = startX + column * cellWidth
    const baseY = 238 + row * 176
    return { ...entry, baseX, baseY, index }
  })

  const activeEntry = positioned.find((entry) => entry.result.model.slug === active)
  const activeChart = activeEntry
    ? {
        slug: activeEntry.result.model.slug,
        cx: activeEntry.baseX,
        cy: activeEntry.baseY - 40,
        content: (
          <>
            <span className="chart-tip__eyebrow">Volume rank #{activeEntry.index + 1}</span>
            <strong>{activeEntry.result.model.name}</strong>
            <div className="chart-tip__rows">
              <span>Volume index</span>
              <b>{activeEntry.volume.toFixed(0)}</b>
              {axisInfo.map((axis, index) => (
                <Fragment key={axis.id}>
                  <span>
                    {axis.label} · {formatPct(axis.weight * 100, 0)} weight
                  </span>
                  <b>{Math.round(activeEntry.scores[index])}</b>
                </Fragment>
              ))}
              <span>Signal score</span>
              <b>{formatScore(activeEntry.result.score)}</b>
            </div>
            <span className="chart-tip__cta">
              Open model <ArrowUpRight size={11} />
            </span>
          </>
        ),
      }
    : null

  if (!eligible.length) {
    return (
      <div className="chart-empty">
        <p>
          No models in this view have capability, cost and task-time evidence under this lens.
        </p>
      </div>
    )
  }

  return (
    <div className="volume-chart">
      <div className="volume-weight-controls">
        <div className="volume-weight-controls__head">
          <span className="eyebrow">Field weights</span>
          <button type="button" className="text-button" onClick={resetWeights}>
            Reset
          </button>
        </div>
        <div className="volume-weight-grid">
          {axisInfo.map((axis) => (
            <label className="volume-weight" key={axis.id}>
              <span>
                {axis.label}
                <b>{formatPct(axis.weight * 100, 0)}</b>
              </span>
              <input
                className="range-input"
                type="range"
                min={0}
                max={100}
                step={1}
                value={weights[axis.id]}
                style={{ '--range-fill': `${weights[axis.id]}%` } as CSSProperties}
                onChange={(event) => setWeight(axis.id, Number(event.target.value))}
                aria-label={`${axis.label} volume weight`}
              />
            </label>
          ))}
        </div>
        <p className="volume-weight-note">
          These weights change only the volume field, not the leaderboard score. Set an axis to 0
          to remove its influence. If all three are 0, the field uses equal weights.
        </p>
      </div>
      <div className="volume-scale" aria-label="Scale for the three volume axes">
        {axisInfo.map((axis) => (
          <div className="volume-scale__item" key={axis.id}>
            <span className="volume-scale__label">{axis.label}</span>
            <span className="volume-scale__bar">
              <span />
            </span>
            <span className="volume-scale__ticks">
              <span>0</span>
              <span>50</span>
              <span>100</span>
            </span>
          </div>
        ))}
      </div>
      <div className="volume-chart__head">
        <div className="volume-chart__legend">
          <span>
            <Box size={13} /> Height · Capability {formatPct(axisInfo[0].weight * 100, 0)}
          </span>
          <span>
            <Scan size={13} /> Width · Cost {formatPct(axisInfo[1].weight * 100, 0)}
          </span>
          <span>
            <Waves size={13} /> Depth · Time {formatPct(axisInfo[2].weight * 100, 0)}
          </span>
          <span className="volume-legend__volume">
            <Sigma size={13} /> Volume = capability^{axisInfo[0].weight.toFixed(2)} × cost^
            {axisInfo[1].weight.toFixed(2)} × time^{axisInfo[2].weight.toFixed(2)} · leader = 100
          </span>
        </div>
        <button
          type="button"
          className="text-button"
          onClick={() => setShowAll((current) => !current)}
        >
          {showAll ? 'Show top 12' : `Show all ${eligible.length}`}
        </button>
      </div>
      <div className="chart-scroll">
        <div className="chart-stage volume-chart__stage" style={{ minWidth: 640 }}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Three-dimensional volume chart of capability, cost and task time under your current lens and volume weights."
            className="chart-svg"
          >
            <defs>
              <pattern id="cal-grid" width="80" height="44" patternUnits="userSpaceOnUse">
                <path d="M80 0H0V44" fill="none" stroke="var(--grid)" strokeWidth="1" />
              </pattern>
              <pattern id="cal-grid-major" width="400" height="176" patternUnits="userSpaceOnUse">
                <path d="M400 0H0V176" fill="none" stroke="var(--line-strong)" strokeWidth="1" opacity="0.55" />
              </pattern>
            </defs>
            <title>Your lens volume field</title>
            <desc>
              Each model becomes a cuboid. Height encodes Capability, width encodes Cost, and depth
              encodes Time. The volume index is the weighted geometric mean of those three scores,
              normalised to the best model in the view.
            </desc>
            <text x={70} y={30} className="chart-axis chart-axis--label">
              VOLUME FIELD · {showAll ? 'ALL ELIGIBLE' : 'TOP 12 BY VOLUME'}
            </text>
            <text x={930} y={30} className="chart-axis" textAnchor="end">
              block volume = weighted geomean · best in view = 100
            </text>
            <line x1={70} x2={930} y1={46} y2={46} stroke={LINE} />
            <rect x={40} y={56} width={920} height={height - 62} fill="url(#cal-grid)" />
            <rect x={40} y={56} width={920} height={height - 62} fill="url(#cal-grid-major)" />

            {positioned
              .slice()
              .sort((a, b) => {
                if (a.baseY !== b.baseY) return b.baseY - a.baseY
                return a.baseX - b.baseX
              })
              .map((entry) => {
                const isActive = active === entry.result.model.slug
                const compactCube = showAll
                const w = compactCube
                  ? 30 + entry.factors[1] * 48
                  : 42 + entry.factors[1] * 66
                const d = compactCube
                  ? 18 + entry.factors[2] * 32
                  : 26 + entry.factors[2] * 46
                const h = compactCube ? 26 + entry.factors[0] * 62 : 34 + entry.factors[0] * 84
                const dx = w * 0.5
                const dy = w * 0.28
                const ex = d * 0.5
                const ey = d * 0.28
                const cx = entry.baseX
                const cy = entry.baseY
                const front = { x: cx, y: cy }
                const right = { x: cx + dx, y: cy - dy }
                const back = { x: cx + dx - ex, y: cy - dy - ey }
                const left = { x: cx - ex, y: cy - ey }
                const topFront = { x: front.x, y: front.y - h }
                const topRight = { x: right.x, y: right.y - h }
                const topBack = { x: back.x, y: back.y - h }
                const topLeft = { x: left.x, y: left.y - h }
                const isTop = entry.index === 0
                const opacity = active && !isActive ? 0.42 : 1
                const measure = entry.scores.map((score) => Math.round(score)).join('/')
                const visibleLabel = truncateText(
                  modelChartLabel(entry.result.model),
                  showAll ? 12 : 18,
                )

                return (
                  <g
                    key={entry.result.model.slug}
                    className={`volume-cube${isActive ? ' is-active' : ''}`}
                    opacity={opacity}
                    tabIndex={0}
                    role="button"
                    aria-label={`${visibleLabel}, vol ${entry.volume.toFixed(0)} · ${measure}. ${entry.result.model.name}, ${ordinal(entry.index + 1)} volume rank, capability ${Math.round(entry.scores[0])}, cost ${Math.round(entry.scores[1])}, time ${Math.round(entry.scores[2])}`}
                    onMouseEnter={() => setActive(entry.result.model.slug)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(entry.result.model.slug)}
                    onBlur={() => setActive(null)}
                    onClick={() => navigate({ name: 'model', slug: entry.result.model.slug })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        navigate({ name: 'model', slug: entry.result.model.slug })
                      }
                    }}
                  >
                    <ellipse
                      cx={cx - ex / 2}
                      cy={cy + 5}
                      rx={w * 0.46}
                      ry={d * 0.3}
                      fill="var(--chart-shadow)"
                    />
                    <polygon
                      points={`${front.x},${front.y} ${left.x},${left.y} ${topLeft.x},${topLeft.y} ${topFront.x},${topFront.y}`}
                      fill="var(--chart-cube-side)"
                      stroke={isTop ? LEADER : 'var(--chart-cube-stroke)'}
                      strokeWidth={isTop ? 1.2 : 0.7}
                    />
                    <polygon
                      points={`${front.x},${front.y} ${right.x},${right.y} ${topRight.x},${topRight.y} ${topFront.x},${topFront.y}`}
                      fill="var(--chart-cube-front)"
                      stroke={isTop ? LEADER : 'var(--chart-cube-stroke)'}
                      strokeWidth={isTop ? 1.2 : 0.7}
                    />
                    <polygon
                      points={`${topFront.x},${topFront.y} ${topRight.x},${topRight.y} ${topBack.x},${topBack.y} ${topLeft.x},${topLeft.y}`}
                      fill="var(--chart-cube-top)"
                      stroke={isTop ? LEADER : 'var(--chart-cube-stroke)'}
                      strokeWidth={isTop ? 1.4 : 0.8}
                    />
                    {isActive && (
                      <polygon
                        points={`${topFront.x},${topFront.y} ${topRight.x},${topRight.y} ${topBack.x},${topBack.y} ${topLeft.x},${topLeft.y}`}
                        fill="none"
                        stroke={LEADER}
                        strokeWidth={2.4}
                      />
                    )}
                    <text
                      x={cx}
                      y={cy + 31}
                      textAnchor="middle"
                      className="volume-label"
                    >
                      {visibleLabel}
                    </text>
                    <text
                      x={cx}
                      y={cy + 43}
                      textAnchor="middle"
                      className="volume-label volume-label--meta"
                    >
                      vol {entry.volume.toFixed(0)} · {measure}
                    </text>
                    {entry.index < 3 && (
                      <text
                        x={cx - w * 0.5 - ex * 0.1}
                        y={cy - h - 8}
                        className="volume-rank"
                        textAnchor="middle"
                      >
                        {ordinal(entry.index + 1)}
                      </text>
                    )}
                  </g>
                )
              })}
          </svg>
          {activeChart && (
            <ChartTooltip point={activeChart} width={width} height={height} />
          )}
        </div>
      </div>
      <span className="scroll-cue volume-chart__swipe" aria-hidden="true">
        Swipe to explore the field →
      </span>
      <div className="chart-footer">
        <span className="chart-note">
          n={eligible.length} with capability, cost and time · measures under each block ={' '}
          {axisLabels.join(' / ')} · scale 0–100 · missing inputs excluded.
        </span>
        <span className="chart-formula">
          V = Capability^{formatPct(axisInfo[0].weight * 100, 0)} × Cost^
          {formatPct(axisInfo[1].weight * 100, 0)} × Time^
          {formatPct(axisInfo[2].weight * 100, 0)}
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Smart / cheap / fast ternary map                                    */
/* ------------------------------------------------------------------ */

interface TernaryWeights {
  smart: number
  cheap: number
  fast: number
}

const DEFAULT_TERNARY_WEIGHTS: TernaryWeights = {
  smart: 50,
  cheap: 25,
  fast: 25,
}

function isTernaryWeights(value: unknown): value is TernaryWeights {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<TernaryWeights>
  return (['smart', 'cheap', 'fast'] as const).every(
    (key) => typeof candidate[key] === 'number' && Number.isFinite(candidate[key]),
  )
}

interface TernaryPoint {
  result: ScoredModel
  smart: number
  cheap: number
  fast: number
  x: number
  y: number
  radius: number
}

export function TernaryChart({
  results,
  profile,
}: {
  results: ScoredModel[]
  profile: Profile
}) {
  const [active, setActive] = useState<string | null>(null)
  const [weights, setWeights] = usePersistentState<TernaryWeights>(
    'signal:ternary-weights:v1',
    DEFAULT_TERNARY_WEIGHTS,
    isTernaryWeights,
  )
  const normalized = useMemo(() => normalizeWeights(profile.weights), [profile.weights])

  const total = weights.smart + weights.cheap + weights.fast
  const shares: TernaryWeights =
    total > 0
      ? {
          smart: weights.smart / total,
          cheap: weights.cheap / total,
          fast: weights.fast / total,
        }
      : { smart: 1 / 3, cheap: 1 / 3, fast: 1 / 3 }

  const width = 1000
  const height = 640
  const top = { x: 500, y: 64 }
  const left = { x: 90, y: 556 }
  const right = { x: 910, y: 556 }
  const pointFor = (smart: number, cheap: number, fast: number) => ({
    x: smart * top.x + cheap * left.x + fast * right.x,
    y: smart * top.y + cheap * left.y + fast * right.y,
  })

  const points = results
    .map((result) => {
      const smart = capabilityScoreFor(result, normalized)
      const cheap = result.dimensions.cost.score
      const fast = result.dimensions.speed.score
      if (smart == null || cheap == null || fast == null) return null
      const rawSmart = (smart / 100) * shares.smart
      const rawCheap = (cheap / 100) * shares.cheap
      const rawFast = (fast / 100) * shares.fast
      const rawTotal = rawSmart + rawCheap + rawFast
      if (rawTotal <= 0) return null
      const position = pointFor(
        rawSmart / rawTotal,
        rawCheap / rawTotal,
        rawFast / rawTotal,
      )
      return {
        result,
        smart,
        cheap,
        fast,
        x: position.x,
        y: position.y,
        radius: 4 + (smart / 100) * 9,
      } satisfies TernaryPoint
    })
    .filter((point): point is TernaryPoint => point != null)

  const labeled = new Set(
    [...points]
      .sort((a, b) => b.result.score - a.result.score)
      .reduce<TernaryPoint[]>((kept, point) => {
        if (kept.length >= 10) return kept
        if (kept.some((candidate) => Math.hypot(candidate.x - point.x, candidate.y - point.y) < 34)) {
          return kept
        }
        kept.push(point)
        return kept
      }, [])
      .map((point) => point.result.model.slug),
  )

  const families = useMemo(() => {
    const groups = new Map<string, TernaryPoint[]>()
    for (const point of points) {
      const key = point.result.model.creator.slug
      const group = groups.get(key) ?? []
      group.push(point)
      groups.set(key, group)
    }
    return [...groups.entries()]
      .filter(([, group]) => group.length >= 2)
      .map(([creator, group]) => ({
        creator,
        color: group[0].result.model.creator.color,
        points: [...group].sort((a, b) => b.smart - a.smart),
      }))
  }, [points])

  const activePoint = points.find((point) => point.result.model.slug === active)
  const activeChart = activePoint
    ? {
        slug: activePoint.result.model.slug,
        cx: activePoint.x,
        cy: activePoint.y,
        content: (
          <>
            <span className="chart-tip__eyebrow">{activePoint.result.model.creator.name}</span>
            <strong>{activePoint.result.model.name}</strong>
            <div className="chart-tip__rows">
              <span>Smart · {formatPct(shares.smart * 100, 0)} weight</span>
              <b>{Math.round(activePoint.smart)}</b>
              <span>Cheap · {formatPct(shares.cheap * 100, 0)} weight</span>
              <b>{Math.round(activePoint.cheap)}</b>
              <span>Fast · {formatPct(shares.fast * 100, 0)} weight</span>
              <b>{Math.round(activePoint.fast)}</b>
              <span>Signal score</span>
              <b>{formatScore(activePoint.result.score)}</b>
              <span>Access</span>
              <b>{activePoint.result.model.isOpenWeights ? 'open weights' : 'hosted'}</b>
            </div>
            <span className="chart-tip__cta">
              Open model <ArrowUpRight size={11} />
            </span>
          </>
        ),
      }
    : null

  const setWeight = (id: keyof TernaryWeights, value: number) => {
    const next = Math.max(0, Math.min(100, Math.round(value)))
    setWeights((current) => ({ ...current, [id]: next }))
  }

  if (!points.length) {
    return (
      <div className="chart-empty">
        <p>
          No models in this view have capability, cost and task-time evidence for a ternary
          position.
        </p>
      </div>
    )
  }

  return (
    <div className="ternary-chart">
      <div className="ternary-weight-controls">
        <div className="ternary-weight-controls__head">
          <span className="eyebrow">Triangle weights</span>
          <button
            type="button"
            className="text-button"
            onClick={() => setWeights(DEFAULT_TERNARY_WEIGHTS)}
          >
            Reset
          </button>
        </div>
        <div className="ternary-weight-grid">
          {(
            [
              ['smart', 'Smart'],
              ['cheap', 'Cheap'],
              ['fast', 'Fast'],
            ] as const
          ).map(([id, label]) => (
            <label className="ternary-weight" key={id}>
              <span>
                {label}
                <b>{formatPct(shares[id] * 100, 0)}</b>
              </span>
              <input
                className="range-input"
                type="range"
                min={0}
                max={100}
                step={1}
                value={weights[id]}
                style={{ '--range-fill': `${weights[id]}%` } as CSSProperties}
                onChange={(event) => setWeight(id, Number(event.target.value))}
                aria-label={`${label} triangle weight`}
              />
            </label>
          ))}
        </div>
        <p className="ternary-weight-note">
          Position is the weighted share of Smart, Cheap and Fast. These weights change only this
          chart, not the leaderboard score.
        </p>
      </div>
      <div className="ternary-legend">
        <span>
          <span className="ternary-size-scale" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Dot size = capability
        </span>
        <span>
          <span className="ternary-legend__ring" /> Hollow = open weights
        </span>
        <span>
          <span className="ternary-legend__line" /> Line = same creator
        </span>
      </div>
      <div className="chart-scroll">
        <div className="chart-stage ternary-stage" style={{ minWidth: 760 }}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Ternary chart of capability, cost efficiency and task time under your current lens and triangle weights."
            className="chart-svg"
          >
            <title>Smart, cheap and fast triangle</title>
            <desc>
              The top vertex is Smart, bottom-left is Cheap, and bottom-right is Fast. Each model is
              placed at the weighted share of those three scores. Lines connect models from the same
              creator; hollow rings are open weights.
            </desc>
            <polygon
              points={`${top.x},${top.y} ${left.x},${left.y} ${right.x},${right.y}`}
              fill={PAPER}
              fillOpacity={0.72}
              stroke={INK}
              strokeWidth={1.4}
            />
            {[0.25, 0.5, 0.75].map((tick) => {
              const a = pointFor(tick, 1 - tick, 0)
              const b = pointFor(tick, 0, 1 - tick)
              const c = pointFor(1 - tick, tick, 0)
              const d = pointFor(0, tick, 1 - tick)
              const e = pointFor(1 - tick, 0, tick)
              const f = pointFor(0, 1 - tick, tick)
              return (
                <g key={tick}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={GRID} strokeDasharray="2 4" />
                  <line x1={c.x} y1={c.y} x2={d.x} y2={d.y} stroke={GRID} strokeDasharray="2 4" />
                  <line x1={e.x} y1={e.y} x2={f.x} y2={f.y} stroke={GRID} strokeDasharray="2 4" />
                </g>
              )
            })}
            <text x={top.x} y={28} textAnchor="middle" className="chart-axis chart-axis--label">
              SMART
            </text>
            <text x={top.x} y={44} textAnchor="middle" className="chart-axis">
              capability under your lens
            </text>
            <text x={left.x} y={590} textAnchor="middle" className="chart-axis chart-axis--label">
              CHEAP
            </text>
            <text x={left.x} y={606} textAnchor="middle" className="chart-axis">
              cost efficiency
            </text>
            <text x={right.x} y={590} textAnchor="middle" className="chart-axis chart-axis--label">
              FAST
            </text>
            <text x={right.x} y={606} textAnchor="middle" className="chart-axis">
              task time
            </text>
            <text x={500} y={628} textAnchor="middle" className="chart-axis">
              0–100 percentiles · S + C + F = 100% of the plotted position
            </text>

            {families.map((family) => (
              <polyline
                key={family.creator}
                points={family.points.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="none"
                stroke={family.color}
                strokeWidth={1.4}
                opacity={0.32}
              />
            ))}

            {points.map((point) => {
              const isActive = active === point.result.model.slug
              const color = point.result.model.creator.color
              const open = point.result.model.isOpenWeights
              return (
                <g
                  key={point.result.model.slug}
                  className={`ternary-point${isActive ? ' is-active' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${point.result.model.name}: smart ${Math.round(point.smart)}, cheap ${Math.round(point.cheap)}, fast ${Math.round(point.fast)}, ${open ? 'open weights' : 'hosted'}`}
                  onMouseEnter={() => setActive(point.result.model.slug)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(point.result.model.slug)}
                  onBlur={() => setActive(null)}
                  onClick={() => navigate({ name: 'model', slug: point.result.model.slug })}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      navigate({ name: 'model', slug: point.result.model.slug })
                    }
                  }}
                >
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={point.radius + 7}
                    fill="transparent"
                  />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={isActive ? point.radius + 2 : point.radius}
                    fill={open ? PAPER : color}
                    stroke={open ? color : PAPER}
                    strokeWidth={open ? 2 : 1}
                    opacity={active && !isActive ? 0.45 : 0.95}
                  />
                  {isActive && (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={point.radius + 5}
                      fill="none"
                      stroke={ACID}
                      strokeWidth={2}
                    />
                  )}
                  {labeled.has(point.result.model.slug) && (
                    <text
                      x={point.x + (point.x < 500 ? -8 : 8)}
                      y={point.y - 7}
                      textAnchor={point.x < 500 ? 'end' : 'start'}
                      className="ternary-label"
                    >
                      {truncateText(modelChartLabel(point.result.model), 18)}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
          {activeChart && <ChartTooltip point={activeChart} width={width} height={height} />}
        </div>
      </div>
      <div className="chart-footer">
        <span className="chart-note">
          n={points.length} with capability, cost and time · labels show the top 10 by Signal score
          · points missing an axis are excluded.
        </span>
        <span className="chart-formula">
          position = weighted Smart / Cheap / Fast share
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Rank stability                                                     */
/* ------------------------------------------------------------------ */

export function RankStabilityChart({
  scoreSet,
  limit = 12,
}: {
  scoreSet: ScoreSet
  limit?: number
}) {
  const [active, setActive] = useState<string | null>(null)
  const bands = useMemo(() => simulateRankStability(scoreSet, 120), [scoreSet])
  const entries = scoreSet.results.slice(0, limit)
  const width = 880
  const rowHeight = 34
  const height = 78 + entries.length * rowHeight
  const margin = { left: 190, right: 68, top: 54 }
  const innerW = width - margin.left - margin.right
  const maxRank = scoreSet.cohortSize
  const xFor = (rank: number) =>
    margin.left + ((rank - 1) / Math.max(1, maxRank - 1)) * innerW
  const ticks = [1, 5, 10, 15, 20, 25, maxRank].filter(
    (tick, index, all) => tick <= maxRank && all.indexOf(tick) === index,
  )

  const activeResult = entries.find((entry) => entry.model.slug === active)
  const activeBand = active ? bands[active] : null
  const activeChart =
    activeResult && activeBand
      ? {
          slug: activeResult.model.slug,
          cx: xFor(activeBand.median),
          cy: margin.top + entries.indexOf(activeResult) * rowHeight + rowHeight / 2,
          content: (
            <>
              <span className="chart-tip__eyebrow">Under weight uncertainty</span>
              <strong>{activeResult.model.name}</strong>
              <div className="chart-tip__rows">
                <span>Current rank</span>
                <b>#{activeResult.rank}</b>
                <span>80% rank band</span>
                <b>
                  #{Math.round(activeBand.low)}–#{Math.round(activeBand.high)}
                </b>
                <span>Median simulated</span>
                <b>#{Math.round(activeBand.median)}</b>
              </div>
            </>
          ),
        }
      : null

  return (
    <div className="chart-block">
      <div className="chart-stage">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Rank stability chart showing the 10th to 90th percentile rank of the top models under perturbed profile weights."
          className="chart-svg"
        >
          <title>Rank stability under weight uncertainty</title>
          <desc>
            Horizontal lines show the 80 percent range of ranks across 120 simulated versions of
            your weights. The marker is the current rank.
          </desc>
          <text x={margin.left - 16} y={26} textAnchor="end" className="chart-axis chart-axis--label">
            MODEL
          </text>
          <text x={width - margin.right} y={26} textAnchor="end" className="chart-axis chart-axis--label">
            RANK →
          </text>
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={xFor(tick)}
                x2={xFor(tick)}
                y1={margin.top}
                y2={height - 24}
                stroke={GRID}
              />
              <text
                x={xFor(tick)}
                y={height - 8}
                textAnchor="middle"
                className="chart-axis"
              >
                {tick}
              </text>
            </g>
          ))}
          {entries.map((entry, index) => {
            const band = bands[entry.model.slug]
            if (!band) return null
            const y = margin.top + index * rowHeight + rowHeight / 2
            const isActive = active === entry.model.slug
            return (
              <g
                key={entry.model.slug}
                className={`stability-row${isActive ? ' is-active' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${entry.model.name}: current rank ${entry.rank}, simulated range ${Math.round(
                  band.low,
                )} to ${Math.round(band.high)}`}
                onMouseEnter={() => setActive(entry.model.slug)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(entry.model.slug)}
                onBlur={() => setActive(null)}
                onClick={() => navigate({ name: 'model', slug: entry.model.slug })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    navigate({ name: 'model', slug: entry.model.slug })
                  }
                }}
              >
                <rect
                  x={0}
                  y={y - rowHeight / 2}
                  width={width}
                  height={rowHeight}
                  fill={isActive ? 'var(--ink-a04)' : 'transparent'}
                />
                <text x={margin.left - 14} y={y + 3} textAnchor="end" className="stability-label">
                  <tspan className="stability-index">{String(entry.rank).padStart(2, '0')}</tspan>
                  <tspan dx="7">{truncateText(entry.model.name, 21)}</tspan>
                </text>
                <line
                  x1={xFor(band.low)}
                  x2={xFor(band.high)}
                  y1={y}
                  y2={y}
                  stroke={entry.model.creator.color}
                  strokeWidth={7}
                  strokeLinecap="round"
                  opacity={0.24}
                />
                <line
                  x1={xFor(band.low)}
                  x2={xFor(band.high)}
                  y1={y}
                  y2={y}
                  stroke={entry.model.creator.color}
                  strokeWidth={1.1}
                  opacity={0.75}
                />
                <circle
                  cx={xFor(band.median)}
                  cy={y}
                  r={3.2}
                  fill={entry.model.creator.color}
                />
                <path
                  d={`M ${xFor(entry.rank)} ${y - 6} l 6 6 l -6 6 l -6 -6 z`}
                  fill={ACID}
                  stroke={INK}
                  strokeWidth={1}
                />
                <text
                  x={width - margin.right + 18}
                  y={y + 3}
                  className="stability-range"
                >
                  {Math.round(band.low)}–{Math.round(band.high)}
                </text>
              </g>
            )
          })}
        </svg>
        {activeChart && <ChartTooltip point={activeChart} width={width} height={height} />}
      </div>
      <div className="chart-footer">
        <ChartLegend
          items={[
            { label: 'Current rank', color: 'var(--acid)' },
            { label: 'Median of 120 simulations', color: 'var(--ink)' },
            { label: '10th–90th percentile band', color: 'var(--ink-3)' },
          ]}
        />
        <span className="chart-note">Weights perturbed ±36% (log-normal). All {maxRank} models.</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Provider lottery                                                   */
/* ------------------------------------------------------------------ */

export function ProviderLottery({ results }: { results: ScoredModel[] }) {
  const [active, setActive] = useState<ProviderPoint | null>(null)
  const width = 880
  const height = 480
  const margin = { top: 34, right: 28, bottom: 56, left: 64 }
  const innerW = width - margin.left - margin.right
  const innerH = height - margin.top - margin.bottom

  const points = useMemo(() => {
    const rows: ProviderPoint[] = []
    for (const result of results) {
      for (const provider of result.model.providers ?? []) {
        const clock = providerTaskClock(provider)
        if (!clock || !provider.speed || !provider.costPerTask) continue
        rows.push({
          model: result.model,
          provider,
          time: clock.total,
          cost: provider.costPerTask,
        })
      }
    }
    return rows
  }, [results])

  if (!points.length) {
    return (
      <div className="chart-empty">
        <p>No provider-level telemetry in this view.</p>
      </div>
    )
  }

  const times = points.map((point) => point.time)
  const costs = points.map((point) => point.cost)
  const xMin = Math.max(1, Math.min(...times) * 0.72)
  const xMax = Math.max(...times) * 1.35
  const yMin = Math.max(0.05, Math.min(...costs) * 0.7)
  const yMax = Math.max(...costs) * 1.45
  const logXMin = Math.log10(xMin)
  const logXMax = Math.log10(xMax)
  const logYMin = Math.log10(yMin)
  const logYMax = Math.log10(yMax)
  const xFor = (value: number) =>
    margin.left + ((Math.log10(value) - logXMin) / (logXMax - logXMin)) * innerW
  const yFor = (value: number) =>
    margin.top + innerH - ((Math.log10(value) - logYMin) / (logYMax - logYMin)) * innerH

  const xTicks = [5, 10, 20, 30, 60, 120, 300, 600].filter(
    (tick) => tick >= xMin && tick <= xMax,
  )
  const yTicks = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].filter(
    (tick) => tick >= yMin && tick <= yMax,
  )

  const activeChart = active
    ? {
        slug: active.model.slug,
        cx: xFor(active.time),
        cy: yFor(active.cost),
        content: (
          <>
            <span className="chart-tip__eyebrow">{active.model.name}</span>
            <strong>{active.provider.provider}</strong>
            <div className="chart-tip__rows">
              <span>Task time</span>
              <b>{formatDuration(active.time)}</b>
              <span>Cost per task</span>
              <b>{formatUsd(active.cost)}</b>
              <span>Throughput</span>
              <b>{formatSpeed(active.provider.speed)} tok/s</b>
              <span>Time to first token</span>
              <b>{formatDuration(active.provider.ttft)}</b>
              <span>Input / output price</span>
              <b>
                ${active.provider.inputPrice} / ${active.provider.outputPrice}
              </b>
            </div>
            <span className="chart-tip__cta">
              Open model <ArrowUpRight size={11} />
            </span>
          </>
        ),
      }
    : null

  const legendModels = results.filter((result) =>
    points.some((point) => point.model.slug === result.model.slug),
  )

  return (
    <div className="chart-block">
      <div className="chart-stage">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Scatter plot of provider task time against provider cost per task, showing spread for open models."
          className="chart-svg"
        >
          <title>The provider lottery</title>
          <desc>
            Each point is one inference provider endpoint. Shorter task time is left, cheaper is
            lower. The same model can appear many times at very different positions.
          </desc>
          {yTicks.map((tick) => (
            <g key={`y-${tick}`}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={yFor(tick)}
                y2={yFor(tick)}
                stroke={GRID}
              />
              <text x={margin.left - 12} y={yFor(tick) + 3} textAnchor="end" className="chart-axis">
                {axisMoney(tick)}
              </text>
            </g>
          ))}
          {xTicks.map((tick) => (
            <g key={`x-${tick}`}>
              <line
                x1={xFor(tick)}
                x2={xFor(tick)}
                y1={margin.top}
                y2={margin.top + innerH}
                stroke={GRID}
              />
              <text x={xFor(tick)} y={margin.top + innerH + 20} textAnchor="middle" className="chart-axis">
                {tick}s
              </text>
            </g>
          ))}
          <text x={margin.left} y={margin.top - 13} className="chart-axis chart-axis--label">
            COST PER TASK ↑ (LOG)
          </text>
          <text
            x={width - margin.right}
            y={margin.top + innerH + 44}
            textAnchor="end"
            className="chart-axis chart-axis--label"
          >
            TASK TIME → (SECONDS, LOG) · FASTER ←
          </text>

          {legendModels.map((result) => {
            const modelPoints = points.filter(
              (point) => point.model.slug === result.model.slug,
            )
            if (modelPoints.length < 2) return null
            const sorted = [...modelPoints].sort((a, b) => a.time - b.time)
            const fastest = sorted[sorted.length - 1]
            const slowest = sorted[0]
            return (
              <g key={result.model.slug}>
                <line
                  x1={xFor(slowest.time)}
                  x2={xFor(fastest.time)}
                  y1={yFor((slowest.cost + fastest.cost) / 2)}
                  y2={yFor((slowest.cost + fastest.cost) / 2)}
                  stroke={result.model.creator.color}
                  strokeWidth={1}
                  strokeDasharray="2 4"
                  opacity={0.25}
                />
              </g>
            )
          })}

          {points.map((point, index) => {
            const isActive =
              active?.provider.providerSlug === point.provider.providerSlug &&
              active?.model.slug === point.model.slug &&
              active?.time === point.time
            return (
              <g
                key={`${point.model.slug}-${point.provider.providerSlug}-${point.provider.speed}-${index}`}
                className={`chart-point${isActive ? ' is-active' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${point.provider.provider} hosting ${point.model.name}: ${formatDuration(
                  point.time,
                )} per task, ${formatUsd(point.cost)} per task`}
                onMouseEnter={() => setActive(point)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(point)}
                onBlur={() => setActive(null)}
                onClick={() => navigate({ name: 'model', slug: point.model.slug })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    navigate({ name: 'model', slug: point.model.slug })
                  }
                }}
              >
                <circle
                  cx={xFor(point.time)}
                  cy={yFor(point.cost)}
                  r={12}
                  fill="transparent"
                />
                <circle
                  cx={xFor(point.time)}
                  cy={yFor(point.cost)}
                  r={isActive ? 7 : 4.4}
                  fill={point.model.creator.color}
                  stroke={PAPER}
                  strokeWidth={1.1}
                  opacity={active && !isActive ? 0.36 : 0.9}
                />
                {isActive && (
                  <circle
                    cx={xFor(point.time)}
                    cy={yFor(point.cost)}
                    r={11}
                    fill="none"
                    stroke={ACID}
                    strokeWidth={2}
                  />
                )}
              </g>
            )
          })}
        </svg>
        {activeChart && <ChartTooltip point={activeChart} width={width} height={height} />}
      </div>
      <div className="chart-footer chart-footer--wrap">
        <ChartLegend
          items={legendModels.map((result) => ({
            label: result.model.name,
            color: result.model.creator.color,
          }))}
        />
        <span className="chart-note">
          {points.length} endpoints across {legendModels.length} models. Duplicate providers are
          distinct endpoint variants.
        </span>
      </div>
    </div>
  )
}

interface ProviderPoint {
  model: ScoredModel['model']
  provider: NonNullable<ScoredModel['model']['providers']>[number]
  time: number
  cost: number
}

/* ------------------------------------------------------------------ */
/* Radar                                                              */
/* ------------------------------------------------------------------ */

const RADAR_DIMENSIONS: DimensionId[] = [
  'reasoning',
  'coding',
  'agentic',
  'knowledge',
  'science',
  'human',
  'writing',
  'design',
  'spatial',
  'cyber',
  'trust',
]

export interface RadarSeries {
  label: string
  color: string
  values: Partial<Record<DimensionId, number | null>>
}

export function RadarChart({
  series,
  showValues = false,
}: {
  series: RadarSeries[]
  showValues?: boolean
}) {
  const width = 560
  const height = 460
  const cx = 280
  const cy = 226
  const radius = 128
  const labelRadius = 158
  const count = RADAR_DIMENSIONS.length

  const pointFor = (index: number, value: number) => {
    const angle = -Math.PI / 2 + (index / count) * Math.PI * 2
    const r = (Math.max(0, Math.min(100, value)) / 100) * radius
    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r,
      lx: cx + Math.cos(angle) * labelRadius,
      ly: cy + Math.sin(angle) * labelRadius,
    }
  }

  if (!series.length) {
    return (
      <div className="chart-empty">
        <p>Select a model to draw its fingerprint.</p>
      </div>
    )
  }

  return (
    <div className="radar-chart">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Capability radar comparing ${series.map((item) => item.label).join(', ')}`}
        className="chart-svg"
      >
        <title>Capability fingerprint</title>
        <desc>
          Percentile scores from zero to one hundred across eleven capability and human-signal
          dimensions. Missing values are plotted at the centre, not estimated.
        </desc>
        {[20, 40, 60, 80, 100].map((level) => {
          const points = RADAR_DIMENSIONS.map((_, index) => {
            const point = pointFor(index, level)
            return `${point.x},${point.y}`
          }).join(' ')
          return (
            <polygon
              key={level}
              points={points}
              fill="none"
              stroke={level === 100 ? LINE : GRID}
              strokeWidth={level === 100 ? 1 : 0.7}
            />
          )
        })}
        {RADAR_DIMENSIONS.map((dimensionId, index) => {
          const point = pointFor(index, 100)
          const label = pointFor(index, 100)
          const dimension = DIMENSION_BY_ID[dimensionId]
          return (
            <g key={dimensionId}>
              <line x1={cx} y1={cy} x2={point.x} y2={point.y} stroke={GRID} />
              <text
                x={label.lx}
                y={label.ly + 3}
                textAnchor={
                  Math.abs(label.lx - cx) < 8 ? 'middle' : label.lx > cx ? 'start' : 'end'
                }
                className="radar-label"
              >
                {dimension.shortLabel}
                {showValues && series.length === 1 && (
                  <tspan className="radar-label__value" x={label.lx} dy={12}>
                    {series[0].values[dimensionId] == null
                      ? 'n/a'
                      : Math.round(series[0].values[dimensionId] as number)}
                  </tspan>
                )}
              </text>
            </g>
          )
        })}
        {series.map((item) => {
          const points = RADAR_DIMENSIONS.map((dimensionId, index) => {
            const point = pointFor(index, item.values[dimensionId] ?? 0)
            return `${point.x},${point.y}`
          }).join(' ')
          return (
            <g key={item.label}>
              <polygon
                points={points}
                fill={item.color}
                fillOpacity={series.length > 1 ? 0.06 : 0.09}
                stroke={item.color}
                strokeWidth={series.length > 1 ? 1.5 : 2}
                strokeLinejoin="round"
              />
              {series.length === 1 &&
                RADAR_DIMENSIONS.map((dimensionId, index) => {
                  const point = pointFor(index, item.values[dimensionId] ?? 0)
                  return (
                    <circle
                      key={dimensionId}
                      cx={point.x}
                      cy={point.y}
                      r={2.8}
                      fill={item.color}
                    />
                  )
                })}
            </g>
          )
        })}
        <text x={cx} y={cy} textAnchor="middle" className="radar-center">
          {series.length === 1 ? 'YOUR COHORT' : `${series.length} MODELS`}
        </text>
      </svg>
      <div className="radar-legend">
        {series.map((item) => (
          <span key={item.label} className="radar-legend__item">
            <span
              className="radar-legend__swatch"
              style={{ '--swatch-color': item.color } as CSSProperties}
            />
            {item.label}
          </span>
        ))}
      </div>
      <p className="radar-note">
        Cohort percentiles · missing values are drawn at zero, never imputed. Radar is a
        fingerprint, not the ranking formula.
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Small comparator chart                                             */
/* ------------------------------------------------------------------ */

export function DimensionWinnerBars({
  results,
  dimensionIds,
}: {
  results: ScoredModel[]
  dimensionIds: DimensionId[]
}) {
  return (
    <div className="dimension-winners">
      {dimensionIds.map((dimensionId) => {
        const dimension = DIMENSION_BY_ID[dimensionId]
        const ranked = results
          .filter((result) => result.dimensions[dimensionId].score != null)
          .sort(
            (a, b) =>
              (b.dimensions[dimensionId].score ?? 0) -
              (a.dimensions[dimensionId].score ?? 0),
          )
        const winner = ranked[0]
        return (
          <div className="dimension-winner" key={dimensionId}>
            <div className="dimension-winner__top">
              <span className="dimension-winner__label">{dimension.label}</span>
              <span className="dimension-winner__score">
                {winner ? Math.round(winner.dimensions[dimensionId].score ?? 0) : '—'}
              </span>
            </div>
            <div className="dimension-winner__bars">
              {results.map((result) => {
                const value = result.dimensions[dimensionId].score
                return (
                  <div className="dimension-winner__bar-row" key={result.model.slug}>
                    <span>{result.model.name}</span>
                    <span className="dimension-winner__track">
                      {value != null && (
                        <span
                          className="dimension-winner__fill"
                          style={{
                            width: `${value}%`,
                            background: result.model.creator.color,
                          }}
                        />
                      )}
                    </span>
                    <span>{value == null ? '—' : Math.round(value)}</span>
                  </div>
                )
              })}
            </div>
            <span className="dimension-winner__winner">
              {winner ? (
                <>
                  <span style={{ background: winner.model.creator.color }} />
                  {winner.model.name} leads
                </>
              ) : (
                'No comparable data'
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tiny labelled stat used by chart sidebars                          */
/* ------------------------------------------------------------------ */

export function InsightStrip({
  items,
}: {
  items: Array<{ label: string; value: string; detail: string }>
}) {
  return (
    <div className="insight-strip">
      {items.map((item) => (
        <div className="insight-strip__item" key={item.label}>
          <span className="insight-strip__label">{item.label}</span>
          <strong>{item.value}</strong>
          <span className="insight-strip__detail">{item.detail}</span>
        </div>
      ))}
    </div>
  )
}
