import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  GitCompareArrows,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import {
  DIMENSIONS,
  DIMENSION_BY_ID,
  METRICS,
  metricSampleLabel,
  type MetricDef,
} from '../lib/benchmarks'
import {
  formatContext,
  formatDate,
  formatDuration,
  formatMetricValue,
  formatPct,
  formatScore,
  formatSpeed,
  formatUsd,
} from '../lib/format'
import {
  modelAvailability,
  modelTaskClock,
  monthlyCost,
  providerTimeRange,
  providerTimeSpread,
  taskCost,
} from '../lib/operations'
import type { Profile } from '../lib/profiles'
import type { ScoreSet, ScoredModel } from '../lib/scoring'
import { RadarChart, type RadarSeries } from '../components/charts'
import {
  CreatorGlyph,
  EvidenceBadge,
  ProvenanceBadge,
  ScoreBar,
  ScoreDial,
  SectionLabel,
  StatusChip,
} from '../components/ui'

const COMPARE_COLORS = ['#4F6BED', '#B08900', '#6D4A9E', '#2F6F8F']

const PRACTICAL_ROWS: Array<{
  id: string
  label: string
  hint: string
  value: (result: ScoredModel) => string
  detail?: (result: ScoredModel) => string
  score?: (result: ScoredModel) => number | null
  better?: 'higher' | 'lower'
}> = [
  {
    id: 'signal',
    label: 'Signal score',
    hint: 'Your weighted score after the missing-data penalty.',
    value: (result) => formatScore(result.score),
    detail: (result) => `Rank #${result.rank} of cohort`,
    score: (result) => result.score,
    better: 'higher',
  },
  {
    id: 'evidence',
    label: 'Evidence coverage',
    hint: 'Share of your active weight that has a reported result.',
    value: (result) => formatPct(result.coverage * 100),
    detail: (result) => result.confidenceLabel,
    score: (result) => result.coverage,
    better: 'higher',
  },
  {
    id: 'human',
    label: 'Arena overall',
    hint: 'LMArena style-controlled human preference. A vote, not a controlled test.',
    value: (result) =>
      result.model.arena ? String(Math.round(result.model.arena.overall.rating)) : 'unrated',
    detail: (result) =>
      result.model.arena
        ? `${result.model.arena.overall.votes.toLocaleString()} votes · rank ${result.model.arena.overall.rank}`
        : 'No matched Arena row',
    score: (result) => result.model.arena?.overall.rating ?? null,
    better: 'higher',
  },
  {
    id: 'speed',
    label: 'Task time',
    hint: 'Modelled wall-clock time for the Signal standard task: 4,000 working tokens, 1,000 answer tokens, four tool calls, two command runs and 10% retries. Lower is better.',
    value: (result) => {
      const clock = modelTaskClock(result.model)
      return clock ? `${formatDuration(clock.total)} / task` : 'no clock'
    },
    detail: (result) => {
      const clock = modelTaskClock(result.model)
      if (!clock) return 'No measured throughput'
      const spread = providerTimeSpread(result.model)
      if (spread) {
        const range = providerTimeRange(result.model)
        return range
          ? `${formatDuration(range.low)}–${formatDuration(
              range.high,
            )} across endpoints · ${spread.toFixed(1)}× spread`
          : `${spread.toFixed(1)}× endpoint spread`
      }
      return clock.rangeSource === 'percentile'
        ? `${formatDuration(clock.low)}–${formatDuration(clock.high)} response range`
        : `${formatSpeed(clock.throughput)} tok/s · single estimate`
    },
    score: (result) => modelTaskClock(result.model)?.total ?? null,
    better: 'lower',
  },
  {
    id: 'cost',
    label: 'Cost per task',
    hint: 'Modelled cost to complete the AA Intelligence Index task set. The detail adds the Standard monthly subscription-equivalent, not a vendor plan.',
    value: (result) => `${formatUsd(taskCost(result.model))} / task`,
    detail: (result) => {
      const monthly = monthlyCost(result.model)
      if (monthly != null) {
        return `${formatUsd(monthly)}/mo standard · 10M in / 2.5M out`
      }
      return result.model.cost.inputPrice != null &&
        result.model.cost.inputPrice > 0 &&
        result.model.cost.outputPrice != null &&
        result.model.cost.outputPrice > 0
        ? `$${result.model.cost.inputPrice} in / $${result.model.cost.outputPrice} out per 1M`
        : 'Token prices missing'
    },
    score: (result) => taskCost(result.model),
    better: 'lower',
  },
  {
    id: 'context',
    label: 'Context window',
    hint: 'Stated maximum. Effective recall can be lower; this is a reach number.',
    value: (result) => formatContext(result.model.contextWindow),
    detail: (result) => `${modelAvailability(result.model).label} · stated maximum`,
    score: (result) => result.model.contextWindow,
    better: 'higher',
  },
  {
    id: 'availability',
    label: 'Availability',
    hint: 'Measured endpoints or self-hostability in this snapshot. Coverage, not an uptime promise.',
    value: (result) => modelAvailability(result.model).label,
    detail: (result) => {
      const availability = modelAvailability(result.model)
      return availability.detail
    },
  },
  {
    id: 'provider',
    label: 'Endpoint time spread',
    hint: 'Slowest measured endpoint divided by the fastest for the same model.',
    value: (result) => {
      const spread = providerTimeSpread(result.model)
      return spread ? `${spread.toFixed(1)}×` : 'not measured'
    },
    detail: (result) =>
      result.model.providers?.length
        ? `${result.model.providers.length} endpoints`
        : 'No provider table',
    score: (result) => providerTimeSpread(result.model),
    better: 'lower',
  },
  {
    id: 'intelligence',
    label: 'AA Intelligence Index',
    hint: 'Third-party composite. Used as one signal, not a universal truth.',
    value: (result) => result.model.intelligenceIndex.toFixed(1),
    detail: (result) => (result.model.intelligenceEstimated ? 'estimated by AA' : 'reported'),
    score: (result) => result.model.intelligenceIndex,
    better: 'higher',
  },
  {
    id: 'release',
    label: 'Released',
    hint: 'Public release date in the snapshot.',
    value: (result) => formatDate(result.model.releaseDate),
    detail: (result) => (result.model.isReasoning ? 'reasoning model' : 'standard model'),
  },
  {
    id: 'license',
    label: 'Access',
    hint: 'Open weights can be downloaded or self-hosted. Hosted-only is not a value judgment.',
    value: (result) => (result.model.isOpenWeights ? result.model.license : 'Proprietary'),
    detail: (result) =>
      result.model.parameters
        ? `${result.model.parameters}B parameters`
        : result.model.isOpenWeights
          ? 'open weights'
          : 'hosted only',
  },
]

function selectBest(
  results: ScoredModel[],
  row: (typeof PRACTICAL_ROWS)[number],
): ScoredModel | null {
  if (!row.score || !row.better) return null
  const scored = results
    .map((result) => ({ result, value: row.score?.(result) ?? null }))
    .filter((entry): entry is { result: ScoredModel; value: number } => entry.value != null)
  if (scored.length < 2) return null
  return scored.sort((a, b) =>
    row.better === 'higher' ? b.value - a.value : a.value - b.value,
  )[0].result
}

function CompareCard({
  result,
  index,
  onRemove,
  profile,
}: {
  result: ScoredModel
  index: number
  onRemove: () => void
  profile: Profile
}) {
  const model = result.model
  const spread = providerTimeSpread(model)
  const clock = modelTaskClock(model)
  const monthly = monthlyCost(model)
  return (
    <article
      className="compare-card"
      style={{ '--compare-color': COMPARE_COLORS[index] } as CSSProperties}
    >
      <div className="compare-card__rail">
        <span className="compare-card__index">0{index + 1}</span>
        <button
          type="button"
          className="icon-button compare-card__remove"
          onClick={onRemove}
          aria-label={`Remove ${model.name} from comparison`}
          title="Remove from comparison"
        >
          <X size={15} />
        </button>
      </div>
      <div className="compare-card__identity">
        <CreatorGlyph creator={model.creator} size="lg" />
        <div>
          <span className="eyebrow">{model.creator.name}</span>
          <a href={`#/model/${model.slug}`} className="compare-card__name">
            {model.name}
            <ArrowUpRight size={14} />
          </a>
          <span className="compare-card__variant">
            {model.variant ?? 'base'} · {model.isOpenWeights ? model.license : 'proprietary'}
          </span>
        </div>
      </div>
      <div className="compare-card__score">
        <ScoreDial score={result.score} size="sm" label="Signal" />
        <div className="compare-card__score-copy">
          <span className="compare-card__rank">#{result.rank} under {profile.name}</span>
          <EvidenceBadge coverage={result.coverage} />
        </div>
      </div>
      <div className="compare-card__stats">
        <span>
          <small>Human</small>
          <b>{model.arena ? Math.round(model.arena.overall.rating) : '—'}</b>
        </span>
        <span>
          <small>Task time</small>
          <b>{clock ? formatDuration(clock.total) : '—'}</b>
        </span>
        <span>
          <small>Cost/task</small>
          <b>{formatUsd(taskCost(model))}</b>
          {monthly != null && <small className="compare-card__sub">{formatUsd(monthly)}/mo</small>}
        </span>
        <span>
          <small>Context</small>
          <b>{formatContext(model.contextWindow)}</b>
        </span>
      </div>
      <div className="compare-card__footer">
        {spread ? (
          <span className="status-chip status-chip--neutral">{spread.toFixed(1)}× endpoint spread</span>
        ) : (
          <span className="status-chip status-chip--neutral">
            {clock ? 'task-time estimate' : 'no task clock'}
          </span>
        )}
        {model.isReasoning && <StatusChip tone="violet">reasoning</StatusChip>}
        {model.arena && <StatusChip tone="teal">{model.arena.overall.votes.toLocaleString()} votes</StatusChip>}
      </div>
    </article>
  )
}

function HeadToHead({ results, profile }: { results: ScoredModel[]; profile: Profile }) {
  if (results.length < 2) return null
  const [a, b] = results
  const aIndex = 0
  const bIndex = 1

  const dimensionRows: Array<{
    dimension: (typeof DIMENSIONS)[number]
    a: number
    b: number
    weight: number
  }> = []
  for (const dimension of DIMENSIONS) {
    const aScore = a.dimensions[dimension.id].score
    const bScore = b.dimensions[dimension.id].score
    const weight = Math.max(0, profile.weights[dimension.id])
    if (aScore == null || bScore == null || weight <= 0) continue
    dimensionRows.push({
      dimension,
      a: aScore,
      b: bScore,
      weight,
    })
  }
  const aDimensionWins = dimensionRows.filter((row) => row.a > row.b + 0.01)
  const bDimensionWins = dimensionRows.filter((row) => row.b > row.a + 0.01)
  const aDimensionWeight = aDimensionWins.reduce((sum, row) => sum + row.weight, 0)
  const bDimensionWeight = bDimensionWins.reduce((sum, row) => sum + row.weight, 0)
  const dimensionWeightTotal = aDimensionWeight + bDimensionWeight
  const aDimensionShare =
    dimensionWeightTotal > 0 ? (aDimensionWeight / dimensionWeightTotal) * 100 : 50

  const metricPairs: Array<{ metric: MetricDef; a: number; b: number }> = []
  for (const dimension of DIMENSIONS) {
    if (profile.weights[dimension.id] <= 0) continue
    const bMetrics = new Map(
      b.dimensions[dimension.id].metrics.map((item) => [item.metric.id, item]),
    )
    for (const item of a.dimensions[dimension.id].metrics) {
      const other = bMetrics.get(item.metric.id)
      if (
        !item.available ||
        !other?.available ||
        item.effectiveWeight <= 0 ||
        other.effectiveWeight <= 0 ||
        item.percentile == null ||
        other.percentile == null
      ) {
        continue
      }
      metricPairs.push({
        metric: item.metric,
        a: item.percentile,
        b: other.percentile,
      })
    }
  }
  const aMetricWins = metricPairs.filter((pair) => pair.a > pair.b + 0.01).length
  const bMetricWins = metricPairs.filter((pair) => pair.b > pair.a + 0.01).length
  const metricTies = metricPairs.length - aMetricWins - bMetricWins
  const metricTotal = Math.max(1, metricPairs.length)

  const aCost = taskCost(a.model)
  const bCost = taskCost(b.model)
  const aClock = modelTaskClock(a.model)
  const bClock = modelTaskClock(b.model)
  const aTime = aClock?.total ?? null
  const bTime = bClock?.total ?? null
  const aContext = a.model.contextWindow
  const bContext = b.model.contextWindow

  const scoreGap = Math.abs(a.score - b.score)
  const leader = a.score >= b.score ? a : b
  const dimensionLeader =
    aDimensionWins.length === bDimensionWins.length
      ? null
      : aDimensionWins.length > bDimensionWins.length
        ? a
        : b
  const costLeader =
    aCost != null && bCost != null ? (aCost < bCost ? a : bCost < aCost ? b : null) : null
  const timeLeader =
    aTime != null && bTime != null ? (aTime < bTime ? a : bTime < aTime ? b : null) : null
  const contextLeader =
    aContext != null && bContext != null && aContext !== bContext
      ? aContext > bContext
        ? a
        : b
      : null

  const edges: Array<{ label: string; winner: ScoredModel; detail: string }> = []
  if (costLeader) {
    const low = Math.min(aCost as number, bCost as number)
    const high = Math.max(aCost as number, bCost as number)
    edges.push({
      label: 'Cheaper per task',
      winner: costLeader,
      detail: `${formatUsd(low)} vs ${formatUsd(high)}`,
    })
  }
  if (timeLeader) {
    const low = Math.min(aTime as number, bTime as number)
    const high = Math.max(aTime as number, bTime as number)
    edges.push({
      label: 'Faster task clock',
      winner: timeLeader,
      detail: `${formatDuration(low)} vs ${formatDuration(high)}`,
    })
  }
  if (contextLeader && aContext != null && bContext != null) {
    const low = Math.min(aContext, bContext)
    const high = Math.max(aContext, bContext)
    edges.push({
      label: 'Larger context',
      winner: contextLeader,
      detail: `${formatContext(low)} vs ${formatContext(high)}`,
    })
  }
  const evidenceLeader =
    Math.abs(a.coverage - b.coverage) > 0.005
      ? a.coverage > b.coverage
        ? a
        : b
      : null
  if (evidenceLeader) {
    edges.push({
      label: 'Stronger evidence',
      winner: evidenceLeader,
      detail: `${formatPct(Math.max(a.coverage, b.coverage) * 100)} vs ${formatPct(
        Math.min(a.coverage, b.coverage) * 100,
      )}`,
    })
  }

  return (
    <section className="compare-section head-to-head">
      <div className="compare-section__head">
        <div>
          <SectionLabel index="02">Head to head</SectionLabel>
          <h2>A direct matchup.</h2>
          <p>
            The first two selected models under your current lens. A “win” is a comparison inside
            this snapshot and these weights, not a universal verdict. Benchmark wins use cohort
            percentiles, so the units stay comparable.
          </p>
        </div>
      </div>

      <div className="head-to-head__fighters">
        {[a, b].map((result, position) => {
          const index = results.indexOf(result)
          return (
            <article
              className={`head-to-head__fighter${position === 0 ? ' is-left' : ' is-right'}`}
              key={result.model.slug}
              style={{ '--fighter-color': COMPARE_COLORS[index] } as CSSProperties}
            >
              <span className="head-to-head__index">0{index + 1}</span>
              <div className="head-to-head__identity">
                <CreatorGlyph creator={result.model.creator} size="lg" />
                <div>
                  <a href={`#/model/${result.model.slug}`} className="head-to-head__name">
                    {result.model.name}
                    <ArrowUpRight size={12} />
                  </a>
                  <span>
                    {result.model.creator.name} · {result.model.variant ?? 'base'}
                  </span>
                </div>
              </div>
              <b className="head-to-head__score">{formatScore(result.score)}</b>
              <EvidenceBadge coverage={result.coverage} />
            </article>
          )
        })}
        <span className="head-to-head__vs">VS</span>
      </div>

      <div className="head-to-head__bars">
        <div className="head-to-head__bar-block">
          <div className="head-to-head__bar-head">
            <span>Dimension wins</span>
            <b>
              {aDimensionWins.length} — {bDimensionWins.length}
            </b>
          </div>
          <div className="head-to-head__bar">
            <i
              style={{
                width: `${aDimensionShare}%`,
                background: COMPARE_COLORS[aIndex],
              }}
            />
            <i
              style={{
                width: `${100 - aDimensionShare}%`,
                background: COMPARE_COLORS[bIndex],
              }}
            />
          </div>
          <span className="head-to-head__bar-note">
            Weighted by your lens · {dimensionRows.length} active dimensions
          </span>
        </div>

        <div className="head-to-head__bar-block">
          <div className="head-to-head__bar-head">
            <span>Benchmark wins</span>
            <b>
              {aMetricWins} — {bMetricWins}
            </b>
          </div>
          <div className="head-to-head__bar">
            <i
              style={{
                width: `${(aMetricWins / metricTotal) * 100}%`,
                background: COMPARE_COLORS[aIndex],
              }}
            />
            <i
              style={{
                width: `${(bMetricWins / metricTotal) * 100}%`,
                background: COMPARE_COLORS[bIndex],
              }}
            />
          </div>
          <span className="head-to-head__bar-note">
            {metricPairs.length} active benchmark entries · {metricTies} ties
          </span>
        </div>
      </div>

      {edges.length > 0 && (
        <div className="head-to-head__edges">
          {edges.map((edge) => (
            <span key={edge.label}>
              <b>{edge.label}</b>
              <em>{edge.winner.model.name}</em>
              <small>{edge.detail}</small>
            </span>
          ))}
        </div>
      )}

      <p className="head-to-head__verdict">
        {scoreGap < 0.05 ? (
          'The two models are effectively tied on this lens.'
        ) : (
          <>
            <b>{leader.model.name}</b> leads this lens by {scoreGap.toFixed(1)} points.
          </>
        )}
        {dimensionLeader
          ? ` ${dimensionLeader.model.name} wins more shared dimensions.`
          : ' They split the shared dimensions.'}
        {costLeader ? ` ${costLeader.model.name} is cheaper per task.` : ''}
        {timeLeader ? ` ${timeLeader.model.name} has the shorter standard task clock.` : ''}
        {contextLeader ? ` ${contextLeader.model.name} has the larger context window.` : ''}
      </p>
    </section>
  )
}

function DimensionTable({
  results,
  profile,
}: {
  results: ScoredModel[]
  profile: Profile
}) {
  const rows = DIMENSIONS.filter((dimension) =>
    results.some((result) => result.dimensions[dimension.id].score != null),
  )
  return (
    <div className="compare-table-wrap">
      <table className="compare-table">
        <thead>
          <tr>
            <th scope="col">Dimension</th>
            <th scope="col">Your weight</th>
            {results.map((result, index) => (
              <th scope="col" key={result.model.slug}>
                <span
                  className="compare-table__swatch"
                  style={{ background: COMPARE_COLORS[index] }}
                />
                {result.model.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((dimension) => {
            const values = results
              .map((result) => result.dimensions[dimension.id].score)
              .filter((value): value is number => value != null)
            const best = values.length > 1 ? Math.max(...values) : null
            return (
              <tr key={dimension.id}>
                <th scope="row">
                  <span className="compare-table__dim">
                    <i style={{ background: dimension.color }} />
                    {dimension.label}
                  </span>
                  <small>{dimension.question}</small>
                </th>
                <td>
                  <span className="compare-table__weight">
                    {formatPct(result0Weight(profile, dimension.id), 0)}
                  </span>
                </td>
                {results.map((result) => {
                  const score = result.dimensions[dimension.id].score
                  const isBest = score != null && best != null && Math.abs(score - best) < 0.01
                  return (
                    <td key={result.model.slug} className={isBest ? 'is-best' : undefined}>
                      {score == null ? (
                        <span className="muted">no evidence</span>
                      ) : (
                        <span className="compare-table__score">
                          <b>{Math.round(score)}</b>
                          <ScoreBar value={score} color={dimension.color} />
                          {isBest && <Trophy size={12} className="best-icon" />}
                        </span>
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function result0Weight(profile: Profile, id: keyof Profile['weights']): number {
  const total = Object.values(profile.weights).reduce((sum, value) => sum + Math.max(0, value), 0)
  return total ? (Math.max(0, profile.weights[id]) / total) * 100 : 0
}

function PracticalTable({ results }: { results: ScoredModel[] }) {
  return (
    <div className="compare-table-wrap">
      <table className="compare-table compare-table--practical">
        <thead>
          <tr>
            <th scope="col">Signal</th>
            {results.map((result, index) => (
              <th scope="col" key={result.model.slug}>
                <span
                  className="compare-table__swatch"
                  style={{ background: COMPARE_COLORS[index] }}
                />
                {result.model.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PRACTICAL_ROWS.map((row) => {
            const best = selectBest(results, row)
            return (
              <tr key={row.id}>
                <th scope="row">
                  {row.label}
                  <small>{row.hint}</small>
                </th>
                {results.map((result) => {
                  const isBest = best?.model.slug === result.model.slug
                  return (
                    <td key={result.model.slug} className={isBest ? 'is-best' : undefined}>
                      <span className="compare-table__value">
                        {row.value(result)}
                        {isBest && <span className="compare-table__best">best</span>}
                      </span>
                      {row.detail && <small>{row.detail(result)}</small>}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function BenchmarkTable({ results }: { results: ScoredModel[] }) {
  const [query, setQuery] = useState('')
  const [dimension, setDimension] = useState<'all' | string>('all')
  const rows = useMemo(() => {
    const metrics = Object.values(METRICS).filter((metric) => {
      if (dimension !== 'all' && metric.dimension !== dimension) return false
      if (
        !results.some(
          (result) => result.dimensions[metric.dimension]?.metrics.some(
            (item) => item.metric.id === metric.id && item.raw != null,
          ),
        )
      ) {
        return false
      }
      if (!query.trim()) return true
      const haystack = `${metric.label} ${metric.benchmark} ${metric.source}`.toLowerCase()
      return haystack.includes(query.trim().toLowerCase())
    })
    return metrics
  }, [results, query, dimension])

  return (
    <div className="benchmark-compare">
      <div className="benchmark-compare__filters">
        <div className="filter-search">
          <Search size={14} />
          <input
            type="search"
            placeholder="Search benchmarks…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search benchmarks"
          />
          {query && (
            <button
              type="button"
              className="filter-search__clear"
              onClick={() => setQuery('')}
              aria-label="Clear benchmark search"
            >
              <X size={12} />
            </button>
          )}
        </div>
        <label className="filter-select">
          <span>Dimension</span>
          <select value={dimension} onChange={(event) => setDimension(event.target.value)}>
            <option value="all">All dimensions</option>
            {DIMENSIONS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <span className="benchmark-compare__count">{rows.length} benchmarks in view</span>
      </div>
      <div className="compare-table-wrap">
        <table className="compare-table compare-table--benchmarks">
          <thead>
            <tr>
              <th scope="col">Benchmark</th>
              <th scope="col">Provenance</th>
              {results.map((result, index) => (
                <th scope="col" key={result.model.slug}>
                  <span
                    className="compare-table__swatch"
                    style={{ background: COMPARE_COLORS[index] }}
                  />
                  {result.model.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((metric: MetricDef) => (
              <tr key={metric.id}>
                <th scope="row">
                  <span className="compare-table__dim">
                    <i style={{ background: DIMENSION_BY_ID[metric.dimension].color }} />
                    {metric.label}
                  </span>
                  <small>{metric.sample}</small>
                </th>
                <td>
                  <ProvenanceBadge kind={metric.kind} short />
                </td>
                {results.map((result) => {
                  const row = result.dimensions[metric.dimension]?.metrics.find(
                    (item) => item.metric.id === metric.id,
                  )
                  const raw = row?.raw ?? null
                  const percentile = row?.percentile ?? null
                  return (
                    <td key={result.model.slug} className={raw == null ? 'is-missing' : undefined}>
                      {raw == null ? (
                        <span className="muted">not reported</span>
                      ) : (
                        <>
                          <span className="compare-table__value">
                            {formatMetricValue(metric.unit, raw)}
                          </span>
                          <small>
                            {metricSampleLabel(metric, result.model)}
                            {percentile != null && ` · p${Math.round(percentile)}`}
                          </small>
                        </>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Takeaways({ results }: { results: ScoredModel[] }) {
  const byScore = [...results].sort((a, b) => b.score - a.score)
  const leader = byScore[0]
  const challenger = byScore[1]
  const fastest = [...results]
    .map((result) => ({ result, clock: modelTaskClock(result.model) }))
    .filter(
      (entry): entry is { result: ScoredModel; clock: NonNullable<ReturnType<typeof modelTaskClock>> } =>
        entry.clock != null,
    )
    .sort((a, b) => (a.clock?.total ?? 0) - (b.clock?.total ?? 0))[0]
  const cheapest = [...results]
    .filter((result) => result.model.cost.perTask != null && result.model.cost.perTask > 0)
    .sort((a, b) => (a.model.cost.perTask ?? 0) - (b.model.cost.perTask ?? 0))[0]
  const human = [...results]
    .filter((result) => result.model.arena)
    .sort(
      (a, b) =>
        (b.model.arena?.overall.rating ?? 0) - (a.model.arena?.overall.rating ?? 0),
    )[0]
  const widest = [...results]
    .map((result) => ({ result, spread: providerTimeSpread(result.model) }))
    .filter((entry): entry is { result: ScoredModel; spread: number } => entry.spread != null)
    .sort((a, b) => b.spread - a.spread)[0]

  const items = [
    leader && {
      label: 'On your lens',
      value: leader.model.name,
      detail: `${formatScore(leader.score)} · ${formatPct(leader.coverage * 100)} evidence${
        challenger
          ? ` · ${(leader.score - challenger.score).toFixed(1)} ahead of ${challenger.model.name}`
          : ''
      }`,
      tone: 'ink',
    },
    human && {
      label: 'Human favourite',
      value: human.model.name,
      detail: `${Math.round(human.model.arena?.overall.rating ?? 0)} Arena Elo from ${human.model.arena?.overall.votes.toLocaleString()} votes`,
      tone: 'teal',
    },
    fastest && {
      label: 'Shortest task clock',
      value: fastest.result.model.name,
      detail: `${formatDuration(fastest.clock.total)} per standard task ${
        widest?.result.model.slug === fastest.result.model.slug
          ? `· ${widest.spread.toFixed(1)}× endpoint spread`
          : '· model-level estimate'
      }`,
      tone: 'olive',
    },
    cheapest && {
      label: 'Cheapest task',
      value: cheapest.model.name,
      detail: `${formatUsd(taskCost(cheapest.model))} per task · ${
        cheapest.model.cost.inputPrice != null &&
        cheapest.model.cost.inputPrice > 0 &&
        cheapest.model.cost.outputPrice != null &&
        cheapest.model.cost.outputPrice > 0
          ? `$${cheapest.model.cost.inputPrice} in / $${cheapest.model.cost.outputPrice} out per 1M`
          : 'token prices missing'
      }`,
      tone: 'rust',
    },
  ].filter(Boolean) as Array<{ label: string; value: string; detail: string; tone: string }>

  const tradeoff = leader && fastest && leader.model.slug !== fastest.result.model.slug
    ? `${fastest.result.model.name} is the speed play; ${leader.model.name} is the quality play. The gap is not free — read the cost and evidence rows before deciding which one you can live with.`
    : leader && cheapest && leader.model.slug !== cheapest.model.slug
      ? `${cheapest.model.name} is the budget play; ${leader.model.name} is the quality play. On this lens, that is the trade you are being asked to make.`
      : 'These models are close on this lens. The honest answer may be that the choice depends on a constraint this table does not capture.'

  return (
    <div className="compare-takeaways">
      <div className="compare-takeaways__head">
        <SectionLabel index="07">What the comparison says</SectionLabel>
        <h2>Trade-offs, not winners.</h2>
        <p>{tradeoff}</p>
      </div>
      <div className="compare-takeaways__grid">
        {items.map((item) => (
          <div className={`compare-takeaway compare-takeaway--${item.tone}`} key={item.label}>
            <span className="eyebrow">{item.label}</span>
            <strong>{item.value}</strong>
            <p>{item.detail}</p>
          </div>
        ))}
      </div>
      <p className="compare-takeaways__note">
        These are descriptions of this snapshot under your current weights, not recommendations.
        Cost is a modelled task cost; task time is a stated standard task; human preference is a
        noisy vote. Change the lens and the ranking can change.
      </p>
    </div>
  )
}

export function Compare({
  scoreSet,
  profile,
  compare,
  onCompareChange,
  onOpenStudio,
}: {
  scoreSet: ScoreSet
  profile: Profile
  compare: string[]
  onCompareChange: (slugs: string[]) => void
  onOpenStudio: () => void
}) {
  const results = compare
    .map((slug) => scoreSet.bySlug[slug])
    .filter((result): result is ScoredModel => result != null)
  const available = scoreSet.results.filter((result) => !compare.includes(result.model.slug))
  const suggestions = scoreSet.results.slice(0, 6)

  const radarSeries: RadarSeries[] = results.map((result, index) => ({
    label: result.model.name,
    color: COMPARE_COLORS[index],
    values: Object.fromEntries(
      DIMENSIONS.filter((dimension) =>
        ['reasoning', 'coding', 'agentic', 'knowledge', 'science', 'human', 'writing', 'design', 'spatial', 'cyber', 'trust'].includes(
          dimension.id,
        ),
      ).map((dimension) => [dimension.id, result.dimensions[dimension.id].score ?? null]),
    ),
  }))

  const addModel = (slug: string) => {
    if (!slug || compare.includes(slug) || compare.length >= 4) return
    onCompareChange([...compare, slug])
  }

  const removeModel = (slug: string) => {
    onCompareChange(compare.filter((candidate) => candidate !== slug))
  }

  if (!results.length) {
    return (
      <div className="compare-page page-shell">
        <header className="page-hero compare-hero">
          <SectionLabel index="01">Compare</SectionLabel>
          <h1>
            Put the claims
            <br />
            <em>side by side.</em>
          </h1>
          <p className="page-hero__deck">
            Select up to four models. Compare their scores, evidence, task time, cost and human
            signal without collapsing the trade-offs into a single number.
          </p>
        </header>
        <div className="compare-empty">
          <div className="compare-empty__copy">
            <GitCompareArrows size={22} />
            <h2>Nothing selected yet.</h2>
            <p>
              Start with the top of your current board, or add any two models from the{' '}
              {scoreSet.cohortSize}-model cohort. Your comparison is kept locally.
            </p>
            <button
              type="button"
              className="button button--dark"
              onClick={() => onCompareChange(suggestions.slice(0, 3).map((result) => result.model.slug))}
            >
              <Sparkles size={14} />
              Add the current top three
            </button>
          </div>
          <div className="compare-suggestions">
            <span className="eyebrow">Popular starting points</span>
            {suggestions.map((result, index) => (
              <button
                type="button"
                className="compare-suggestion"
                key={result.model.slug}
                onClick={() => addModel(result.model.slug)}
              >
                <span className="compare-suggestion__rank">0{index + 1}</span>
                <CreatorGlyph creator={result.model.creator} size="sm" />
                <span className="compare-suggestion__copy">
                  <strong>{result.model.name}</strong>
                  <small>{result.model.creator.name} · {formatScore(result.score)} signal</small>
                </span>
                <Plus size={14} />
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="compare-page page-shell">
      <header className="page-hero compare-hero">
        <SectionLabel index="01">Compare · {results.length} of 4 slots</SectionLabel>
        <h1>
          Put the claims
          <br />
          <em>side by side.</em>
        </h1>
        <p className="page-hero__deck">
          Scores respond to your lens. Evidence, task time, cost and human signal keep their
          original units so the trade-offs stay visible.
        </p>
        <div className="page-hero__actions">
          <button type="button" className="button button--ghost" onClick={onOpenStudio}>
            <SlidersHorizontal size={14} />
            Tune the lens
          </button>
          <a href="#/method" className="text-link">
            How to read the comparison
            <ArrowRight size={12} />
          </a>
        </div>
      </header>

      <div className="compare-builder">
        <div className="compare-builder__slots">
          {[0, 1, 2, 3].map((slot) => {
            const result = results[slot]
            if (!result) {
              return (
                <div className="compare-slot compare-slot--empty" key={slot}>
                  <span className="compare-slot__index">0{slot + 1}</span>
                  <Plus size={17} />
                  <span>{slot === results.length ? 'Add a model' : 'Open slot'}</span>
                </div>
              )
            }
            return (
              <div className="compare-slot" key={result.model.slug}>
                <span
                  className="compare-slot__color"
                  style={{ background: COMPARE_COLORS[slot] }}
                />
                <span className="compare-slot__index">0{slot + 1}</span>
                <span className="compare-slot__name">{result.model.name}</span>
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => removeModel(result.model.slug)}
                  aria-label={`Remove ${result.model.name}`}
                >
                  <X size={13} />
                </button>
              </div>
            )
          })}
        </div>
        <div className="compare-builder__add">
          <label className="field field--inline">
            <span className="field__label">
              <Plus size={13} /> Add model
            </span>
            <select
              className="select"
              value=""
              disabled={compare.length >= 4}
              onChange={(event) => addModel(event.target.value)}
            >
              <option value="" disabled>
                {compare.length >= 4 ? 'Four slots filled' : 'Choose a model…'}
              </option>
              {available.map((result) => (
                <option key={result.model.slug} value={result.model.slug}>
                  {result.model.name} · {result.model.creator.name} · {formatScore(result.score)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="text-button"
            onClick={() => onCompareChange([])}
          >
            <X size={12} />
            Clear all
          </button>
        </div>
      </div>

      <section className="compare-grid" aria-label="Selected models">
        {results.map((result, index) => (
          <CompareCard
            key={result.model.slug}
            result={result}
            index={index}
            profile={profile}
            onRemove={() => removeModel(result.model.slug)}
          />
        ))}
      </section>

      {results.length === 1 && (
        <div className="compare-prompt">
          <Plus size={18} />
          <div>
            <strong>Add a second model to make this a comparison.</strong>
            <p>The radar, dimension table and trade-off notes appear when there are two or more.</p>
          </div>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => {
              const next = scoreSet.results.find(
                (candidate) => candidate.model.slug !== results[0].model.slug,
              )
              if (next) addModel(next.model.slug)
            }}
          >
            Add next on the board
            <ArrowRight size={13} />
          </button>
        </div>
      )}

      {results.length >= 2 && (
        <>
          <HeadToHead results={results} profile={profile} />

          <section className="compare-radar-section">
            <div className="compare-radar-copy">
              <SectionLabel index="03">Shape, not score</SectionLabel>
              <h2>Where each one bends.</h2>
              <p>
                Eleven cohort percentiles. A spike is a strength; a collapsed edge is missing evidence,
                not a zero. The radar never feeds the ranking formula.
              </p>
              <div className="compare-radar-legend">
                {results.map((result, index) => (
                  <a href={`#/model/${result.model.slug}`} key={result.model.slug}>
                    <span style={{ background: COMPARE_COLORS[index] }} />
                    {result.model.name}
                    <ArrowUpRight size={11} />
                  </a>
                ))}
              </div>
              <div className="compare-radar-note">
                <strong>Read with care.</strong> Missing dimensions are drawn at the centre because
                a radar cannot draw a hole. The dimension table below shows the real gaps.
              </div>
            </div>
            <div className="compare-radar-chart">
              <RadarChart series={radarSeries} />
            </div>
          </section>

          <section className="compare-section">
            <div className="compare-section__head">
              <div>
                <SectionLabel index="04">Dimension by dimension</SectionLabel>
                <h2>Score anatomy.</h2>
                <p>
                  Percentiles are computed across all {scoreSet.cohortSize} models, not just this
                  selection. The trophy marks the highest score in the comparison.
                </p>
              </div>
            </div>
            <DimensionTable results={results} profile={profile} />
          </section>

          <section className="compare-section">
            <div className="compare-section__head">
              <div>
                <SectionLabel index="05">Practicalities</SectionLabel>
                <h2>The bill and the wait.</h2>
                <p>
                  Price and task time keep their own units. A “best” tag here means best among
                  these models only, on that row — not a recommendation.
                </p>
              </div>
            </div>
            <PracticalTable results={results} />
          </section>

          <section className="compare-section">
            <div className="compare-section__head">
              <div>
                <SectionLabel index="06">The ledger</SectionLabel>
                <h2>Benchmarks, without borrowing.</h2>
                <p>
                  Raw reported values, provenance and sample context. A blank cell means the
                  benchmark was not reported for that model in the snapshot; nothing is imputed.
                </p>
              </div>
            </div>
            <BenchmarkTable results={results} />
          </section>

          <Takeaways results={results} />
        </>
      )}

      <div className="compare-more">
        <div>
          <span className="eyebrow">Not seeing a model?</span>
          <p>
            Add one above, or open the full board and use the comparison toggles. Four models is the
            limit; the constraint is intentional.
          </p>
        </div>
        <a href="#/" className="button button--dark">
          Back to the board
          <ArrowRight size={14} />
        </a>
      </div>
    </div>
  )
}
