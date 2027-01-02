import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  CircleHelp,
  Clock,
  Copy,
  ExternalLink,
  GitCompareArrows,
  Info,
  Layers,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  TriangleAlert,
  Wallet,
} from 'lucide-react'
import {
  DIMENSIONS,
  DIMENSION_BY_ID,
  METRICS,
  getMetricValue,
  metricSampleLabel,
  type DimensionId,
  type MetricDef,
} from '../lib/benchmarks'
import {
  formatContext,
  formatDate,
  formatDuration,
  formatMetricValue,
  formatMs,
  formatPct,
  formatScore,
  formatSpeed,
  formatTokens,
  formatUsd,
} from '../lib/format'
import { useCopy } from '../lib/hooks'
import {
  SIGNAL_TASK,
  USAGE_TIERS,
  computeTaskClock,
  latencyBand,
  modelAvailability,
  modelTaskClock,
  monthlyCost,
  monthlyCostRange,
  providerTaskClock,
  providerTimeRange,
  providerTimeSpread,
  taskCost,
} from '../lib/operations'
import { scoringWeights, type Profile } from '../lib/profiles'
import type { ScoreSet, ScoredModel } from '../lib/scoring'
import type { Model, ProviderRow } from '../lib/types'
import { ProviderLottery, RadarChart } from '../components/charts'
import { LiveModelPriorsPanel } from '../components/PriorsPanels'
import {
  CreatorGlyph,
  EmptyState,
  EvidenceBadge,
  InfoTip,
  ProvenanceBadge,
  ScoreBar,
  ScoreDial,
  StatusChip,
} from '../components/ui'

const CATEGORY_LABELS: Record<string, string> = {
  coding: 'Coding',
  math: 'Math',
  creative_writing: 'Creative writing',
  instruction_following: 'Instruction following',
  hard_prompts: 'Hard prompts',
  multi_turn: 'Multi-turn',
  expert: 'Expert use',
}

const CAPABILITY_LABELS: Record<string, string> = {
  financeAndAccounting: 'Finance & accounting',
  strategyAndOps: 'Strategy & ops',
  legal: 'Legal',
  healthcareAndMedical: 'Healthcare & medical',
  engineering: 'Engineering',
  economics: 'Economics',
}

const PERSONALITY_LABELS: Array<{
  key: keyof NonNullable<Model['scores']['personality']>
  label: string
  inverse?: boolean
  note: string
}> = [
  { key: 'expressiveness', label: 'Expressiveness', note: 'Distinctive voice and phrasing' },
  { key: 'organization', label: 'Organization', note: 'Structure and scan-ability' },
  { key: 'informativeness', label: 'Informativeness', note: 'Substance per token' },
  { key: 'transparency', label: 'Transparency', note: 'Explains limits openly' },
  { key: 'warmth', label: 'Warmth', note: 'Approachable tone' },
  { key: 'conviction', label: 'Conviction', note: 'Willingness to take a position' },
  { key: 'imagination', label: 'Imagination', note: 'Range and originality' },
  { key: 'slop', label: 'Low slop', note: 'Formulaic filler, inverted', inverse: true },
]

function formatArenaCategory(id: string): string {
  return CATEGORY_LABELS[id] ?? id.replaceAll('_', ' ')
}

interface LedgerRow {
  metric: MetricDef
  dimension: DimensionId
  raw: number | null
  percentile: number | null
  withinWeight: number
  sample: string
}

function buildLedger(result: ScoredModel): { available: LedgerRow[]; missing: LedgerRow[] } {
  const available: LedgerRow[] = []
  const missing: LedgerRow[] = []
  const seenPaths = new Set<string>()

  for (const dimension of DIMENSIONS) {
    const metricResults = result.dimensions[dimension.id].metrics
    const totalWeight = metricResults.reduce((sum, item) => sum + item.effectiveWeight, 0)
    const dimensionMetrics = Object.values(METRICS).filter(
      (metric) => metric.dimension === dimension.id,
    )
    for (const metric of dimensionMetrics) {
      if (seenPaths.has(metric.path)) continue
      seenPaths.add(metric.path)
      const row = metricResults.find((item) => item.metric.id === metric.id)
      const raw = getMetricValue(result.model, metric)
      const percentile = row?.percentile ?? null
      const effectiveWeight = row?.effectiveWeight ?? 0
      const withinWeight = totalWeight > 0 ? (effectiveWeight / totalWeight) * 100 : 0
      const ledgerRow: LedgerRow = {
        metric,
        dimension: dimension.id,
        raw,
        percentile,
        withinWeight,
        sample: metricSampleLabel(metric, result.model),
      }
      if (raw == null) missing.push(ledgerRow)
      else available.push(ledgerRow)
    }
  }

  return { available, missing }
}

function ProviderVariant({ provider, model }: { provider: ProviderRow; model: Model }) {
  const match = provider.label.match(/\(([^)]+)\)/)
  return (
    <div className="provider-name-cell">
      <span>{provider.provider}</span>
      {match && <span className="provider-variant">{match[1]}</span>}
      {provider.label.includes('FAST') && <span className="small-badge">fast</span>}
      {provider.provider === model.creator.name && <span className="small-badge">first-party</span>}
    </div>
  )
}

function TimeCalculator({ model }: { model: Model }) {
  const providers = model.providers ?? []
  const [providerId, setProviderId] = useState('median')
  const [reasoningTokens, setReasoningTokens] = useState(SIGNAL_TASK.reasoningTokens)
  const [answerTokens, setAnswerTokens] = useState(SIGNAL_TASK.answerTokens)
  const [toolCalls, setToolCalls] = useState(SIGNAL_TASK.toolCalls)
  const [toolSeconds, setToolSeconds] = useState(SIGNAL_TASK.toolSeconds)
  const [commandRuns, setCommandRuns] = useState(SIGNAL_TASK.commandRuns)
  const [commandSeconds, setCommandSeconds] = useState(SIGNAL_TASK.commandSeconds)
  const [retryPct, setRetryPct] = useState(Math.round(SIGNAL_TASK.retryRate * 100))

  const provider =
    providerId === 'median' ? null : providers[Number(providerId)] ?? null
  const speed = provider?.speed ?? model.speed.median
  const ttft = Math.max(0, provider?.ttft ?? model.ttft.median ?? 0)
  const headline = model.publishedTimePerTask
  const clock = computeTaskClock({
    throughput: speed,
    ttft,
    profile: {
      reasoningTokens,
      answerTokens,
      toolCalls,
      toolSeconds,
      commandRuns,
      commandSeconds,
      retryRate: retryPct / 100,
    },
  })

  const reasoningSeconds = speed && speed > 0 ? reasoningTokens / speed : 0
  const answerSeconds = speed && speed > 0 ? answerTokens / speed : 0
  const total = clock?.total ?? 0
  const maxBar = Math.max(total, headline ?? 0, 1)
  const delta = headline != null ? total - headline : null
  const components = [
    { id: 'ttft', label: 'First token + resumes', value: clock?.turnWait ?? 0, color: '#4e6076' },
    { id: 'reasoning', label: 'Reasoning', value: reasoningSeconds, color: '#7a5d8e' },
    { id: 'answer', label: 'Answer', value: answerSeconds, color: '#58733b' },
    { id: 'tools', label: 'Tool calls', value: clock?.tools ?? 0, color: '#b67a2f' },
    { id: 'commands', label: 'Commands', value: clock?.commands ?? 0, color: '#8a6f3c' },
    { id: 'retries', label: 'Retries', value: clock?.retry ?? 0, color: '#a2546c' },
  ]

  const resetTokens = () => {
    setReasoningTokens(SIGNAL_TASK.reasoningTokens)
    setAnswerTokens(SIGNAL_TASK.answerTokens)
    setToolCalls(SIGNAL_TASK.toolCalls)
    setToolSeconds(SIGNAL_TASK.toolSeconds)
    setCommandRuns(SIGNAL_TASK.commandRuns)
    setCommandSeconds(SIGNAL_TASK.commandSeconds)
    setRetryPct(Math.round(SIGNAL_TASK.retryRate * 100))
    setProviderId('median')
  }

  if (!speed || !clock) {
    return (
      <EmptyState title="No speed reading">
        This model has no output-speed measurement in the snapshot, so a wall-clock estimate would
        be fiction. Nothing has been guessed.
      </EmptyState>
    )
  }

  return (
    <div className="calculator">
      <div className="calculator__controls">
        <label className="field">
          <span className="field__label">Provider endpoint</span>
          <select
            className="select"
            value={providerId}
            onChange={(event) => setProviderId(event.target.value)}
          >
            <option value="median">
              Cohort median ({formatDuration(modelTaskClock(model)?.total ?? 0)} per task)
            </option>
            {providers.map((candidate, index) => {
              const candidateClock = providerTaskClock(candidate)
              return (
                <option key={`${candidate.providerSlug}-${index}`} value={String(index)}>
                  {candidate.provider} ·{' '}
                  {candidateClock ? formatDuration(candidateClock.total) : 'no clock'} ·{' '}
                  {formatUsd(candidate.costPerTask)}
                </option>
              )
            })}
          </select>
          {provider ? (
            <span className="field__description">
              {provider.provider} · {formatSpeed(provider.speed)} tok/s · TTFT{' '}
              {formatMs(provider.ttft)} · {formatUsd(provider.costPerTask)} per task
            </span>
          ) : (
            <span className="field__description">
              The model-level median. Use a provider above to see the real spread.
            </span>
          )}
        </label>

        <div className="calculator__token-grid">
          <label className="field">
            <span className="field__label">Reasoning tokens</span>
            <input
              className="number-input"
              type="number"
              min={0}
              step={1000}
              value={reasoningTokens}
              onChange={(event) => setReasoningTokens(Math.max(0, Number(event.target.value)))}
            />
            <span className="field__description">{formatTokens(reasoningTokens)} tokens</span>
          </label>
          <label className="field">
            <span className="field__label">Answer tokens</span>
            <input
              className="number-input"
              type="number"
              min={0}
              step={500}
              value={answerTokens}
              onChange={(event) => setAnswerTokens(Math.max(0, Number(event.target.value)))}
            />
            <span className="field__description">{formatTokens(answerTokens)} tokens</span>
          </label>
        </div>

        <div className="calculator__token-grid">
          <label className="field">
            <span className="field__label">Tool calls</span>
            <input
              className="number-input"
              type="number"
              min={0}
              step={1}
              value={toolCalls}
              onChange={(event) => setToolCalls(Math.max(0, Number(event.target.value)))}
            />
            <span className="field__description">{toolCalls} tool round-trips</span>
          </label>
          <label className="field">
            <span className="field__label">Seconds per tool</span>
            <input
              className="number-input"
              type="number"
              min={0}
              step={1}
              value={toolSeconds}
              onChange={(event) => setToolSeconds(Math.max(0, Number(event.target.value)))}
            />
            <span className="field__description">External latency per call</span>
          </label>
        </div>

        <div className="calculator__token-grid">
          <label className="field">
            <span className="field__label">Command runs</span>
            <input
              className="number-input"
              type="number"
              min={0}
              step={1}
              value={commandRuns}
              onChange={(event) => setCommandRuns(Math.max(0, Number(event.target.value)))}
            />
            <span className="field__description">{commandRuns} terminal or code runs</span>
          </label>
          <label className="field">
            <span className="field__label">Seconds per command</span>
            <input
              className="number-input"
              type="number"
              min={0}
              step={1}
              value={commandSeconds}
              onChange={(event) => setCommandSeconds(Math.max(0, Number(event.target.value)))}
            />
            <span className="field__description">Execution wait per run</span>
          </label>
        </div>

        <label className="field">
          <span className="field__label">
            Retry overhead
            <span className="field__hint">{retryPct}%</span>
          </span>
          <input
            className="range-input"
            type="range"
            min={0}
            max={60}
            step={1}
            value={retryPct}
            style={{ '--range-fill': `${(retryPct / 60) * 100}%` } as CSSProperties}
            onChange={(event) => setRetryPct(Number(event.target.value))}
          />
          <span className="field__description">
            Duplicate work from failed calls, rate limits or validation.
          </span>
        </label>

        <button type="button" className="text-button" onClick={resetTokens}>
          <SlidersHorizontal size={12} />
          Reset to the Signal standard task
        </button>
      </div>

      <div className="calculator__result">
        <div className="calculator__headline">
          <span className="eyebrow">Signal wall-clock estimate</span>
          <strong>{formatDuration(total)}</strong>
          <span className="calculator__sub">
            {(total / 60).toFixed(1)} min per task ·{' '}
            {formatDuration(total * 100)} for 100 tasks
          </span>
        </div>
        {delta != null && (
          <p className={`calculator__delta${delta > 0 ? ' is-slow' : ' is-fast'}`}>
            <Clock size={13} />
            {delta > 0 ? '+' : '−'}
            {formatDuration(Math.abs(delta))} against the published AA task clock (
            {formatDuration(headline)}). The two cover different task sizes, and the published clock
            excludes tools and retries. Compare the shape, not the totals.
          </p>
        )}

        <div className="time-bars">
          <div className="time-bar">
            <div className="time-bar__head">
              <span>Signal estimate</span>
              <b>{formatDuration(total)}</b>
            </div>
            <div className="time-bar__track">
              <span
                className="time-bar__fill time-bar__fill--signal"
                style={{ width: `${(total / maxBar) * 100}%` }}
              />
            </div>
          </div>
          <div className="time-bar">
            <div className="time-bar__head">
              <span>Published task clock</span>
              <b>{formatDuration(headline)}</b>
            </div>
            <div className="time-bar__track">
              {headline != null && (
                <span
                  className="time-bar__fill time-bar__fill--published"
                  style={{ width: `${(headline / maxBar) * 100}%` }}
                />
              )}
            </div>
          </div>
        </div>

        <div className="time-breakdown" aria-label="Time breakdown">
          <div className="time-breakdown__bar">
            {components.map((component) => (
              <span
                key={component.id}
                style={{
                  width: `${total ? (component.value / total) * 100 : 0}%`,
                  background: component.color,
                }}
                title={`${component.label}: ${formatDuration(component.value)}`}
              />
            ))}
          </div>
          <div className="time-breakdown__legend">
            {components.map((component) => (
              <span key={component.id} title={formatDuration(component.value)}>
                <i style={{ background: component.color }} />
                {component.label}
              </span>
            ))}
          </div>
        </div>

        <p className="calculator__fineprint">
          Estimate only. Throughput and TTFT are snapshot medians; your queue, region, cache hit
          rate and reasoning effort will move the result. The published task clock is a benchmark
          decode-time concept, not your production wall clock. Lower task time is better on the
          board.
        </p>
      </div>
    </div>
  )
}

function ProviderSection({ result, scoreSet }: { result: ScoredModel; scoreSet: ScoreSet }) {
  const model = result.model
  const [sort, setSort] = useState<'time' | 'cost'>('time')
  const providers = useMemo(() => {
    const rows = [...(model.providers ?? [])]
    rows.sort((a, b) => {
      if (sort === 'cost') return a.costPerTask - b.costPerTask
      return (
        (providerTaskClock(a)?.total ?? Number.POSITIVE_INFINITY) -
        (providerTaskClock(b)?.total ?? Number.POSITIVE_INFINITY)
      )
    })
    return rows
  }, [model.providers, sort])
  const spread = providerTimeSpread(model)

  if (!model.providers?.length) {
    const examples = scoreSet.results
      .map((candidate) => ({
        candidate,
        spread: providerTimeSpread(candidate.model),
        range: providerTimeRange(candidate.model),
      }))
      .filter(
        (
          entry,
        ): entry is {
          candidate: ScoredModel
          spread: number
          range: { low: number; high: number }
        } => entry.spread != null && entry.range != null,
      )
      .sort((a, b) => b.spread - a.spread)
      .slice(0, 3)
    return (
      <div className="provider-gap">
        <div className="provider-gap__copy">
          <span className="eyebrow">Provider transparency</span>
          <h3>One endpoint is not the model.</h3>
          <p>
            This snapshot has no provider-level table for {model.name}. That does not mean one
            endpoint is representative; it means the provider lottery is unmeasured here. We leave
            it blank rather than invent a range.
          </p>
          <a href="/method" className="text-link">
            Why provider spread matters
            <ArrowRight size={12} />
          </a>
        </div>
        <div className="provider-gap__examples">
          <span className="eyebrow">What a spread looks like</span>
          {examples.map(({ candidate, spread: exampleSpread, range }) => (
            <a key={candidate.model.slug} href={`/model/${candidate.model.slug}`}>
              <span>{candidate.model.name}</span>
              <b>{exampleSpread.toFixed(1)}×</b>
              <small>
                {formatDuration(range.low)}–{formatDuration(range.high)} per task
              </small>
            </a>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="provider-section">
      <div className="provider-stats">
        <div>
          <span>Endpoints measured</span>
          <strong>{model.providers.length}</strong>
        </div>
        <div>
          <span>Task-time spread</span>
          <strong>{spread ? `${spread.toFixed(1)}×` : '—'}</strong>
        </div>
        <div>
          <span>Fastest endpoint</span>
          <strong>
            {formatDuration(
              Math.min(
                ...model.providers.map(
                  (provider) => providerTaskClock(provider)?.total ?? Number.POSITIVE_INFINITY,
                ),
              ),
            )}
          </strong>
        </div>
        <div>
          <span>Cheapest task</span>
          <strong>{formatUsd(Math.min(...model.providers.map((provider) => provider.costPerTask)))}</strong>
        </div>
      </div>

      <ProviderLottery results={[result]} />

      <div className="provider-table-wrap">
        <div className="provider-table-head">
          <div>
            <h4>All measured endpoints</h4>
            <p>Your inference bill and wait are provider decisions as much as model decisions.</p>
          </div>
          <div className="sort-toggle">
            <button
              type="button"
              className={sort === 'time' ? 'is-active' : ''}
              onClick={() => setSort('time')}
            >
              Fastest task
            </button>
            <button
              type="button"
              className={sort === 'cost' ? 'is-active' : ''}
              onClick={() => setSort('cost')}
            >
              Cheapest
            </button>
          </div>
        </div>
        <div className="provider-table-scroll">
          <table className="provider-table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Task time</th>
                <th>First token</th>
                <th>Cost / task</th>
                <th>Input / output</th>
                <th>Context</th>
              </tr>
            </thead>
            <tbody>
              {providers.map((provider, index) => {
                const clock = providerTaskClock(provider)
                return (
                  <tr key={`${provider.providerSlug}-${index}`}>
                    <td>
                      <ProviderVariant provider={provider} model={model} />
                    </td>
                    <td>
                      <span className="provider-speed">
                        {clock ? formatDuration(clock.total) : '—'}
                        <small>{formatSpeed(provider.speed)} tok/s</small>
                      </span>
                    </td>
                    <td>{formatMs(provider.ttft)}</td>
                    <td>{formatUsd(provider.costPerTask)}</td>
                    <td>
                      ${provider.inputPrice} / ${provider.outputPrice}
                    </td>
                    <td>{formatContext(provider.context)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="provider-table__note">
          Provider endpoints are distinct rows from Artificial Analysis. Duplicate providers can be
          different variants, regions or serving configurations. Prices are per million tokens;
          task time and cost/task are modelled. The underlying throughput is shown in small type.
        </p>
      </div>
    </div>
  )
}

function OperationsPanel({ model }: { model: Model }) {
  const clock = modelTaskClock(model)
  const availability = modelAvailability(model)
  const band = latencyBand(model)
  const costRange = monthlyCostRange(model)
  const tierCosts = USAGE_TIERS.map((tier) => ({
    tier,
    value: monthlyCost(model, tier),
  }))

  return (
    <div className="operations-panel">
      <div className="operations-grid">
        <article className="operations-card">
          <header className="operations-card__head">
            <Clock size={15} />
            <div>
              <span className="eyebrow">Task clock</span>
              <h3>The wait, itemised.</h3>
            </div>
          </header>
          {clock ? (
            <>
              <div className="operations-hero">
                <strong>{formatDuration(clock.total)}</strong>
                <span>
                  per standard task
                  {clock.rangeSource !== 'single' && (
                    <small>
                      {formatDuration(clock.low)}–{formatDuration(clock.high)} across{' '}
                      {clock.rangeSource === 'provider' ? 'measured endpoints' : 'the response range'}
                    </small>
                  )}
                </span>
              </div>
              <dl className="ops-breakdown">
                <div>
                  <dt>First token + resumes</dt>
                  <dd>{formatDuration(clock.turnWait)}</dd>
                </div>
                <div>
                  <dt>Reasoning + answer</dt>
                  <dd>{formatDuration(clock.decode)}</dd>
                </div>
                <div>
                  <dt>Tool calls</dt>
                  <dd>{formatDuration(clock.tools)}</dd>
                </div>
                <div>
                  <dt>Command runs</dt>
                  <dd>{formatDuration(clock.commands)}</dd>
                </div>
                <div>
                  <dt>Retry overhead</dt>
                  <dd>{formatDuration(clock.retry)}</dd>
                </div>
              </dl>
              <p className="operations-note">
                {clock.tokens.toLocaleString()} tokens at {formatSpeed(clock.throughput)} tok/s and{' '}
                {formatMs(clock.ttft)} TTFT, plus stated tools, commands and{' '}
                {Math.round(clock.profile.retryRate * 100)}% retries. Lower is better.
              </p>
            </>
          ) : (
            <p className="operations-empty">
              No measured throughput in the snapshot, so no task clock is shown. Signal does not
              estimate speed from a model’s size or release date.
            </p>
          )}
        </article>

        <article className="operations-card">
          <header className="operations-card__head">
            <Wallet size={15} />
            <div>
              <span className="eyebrow">Subscription equivalent</span>
              <h3>What this usage would list at.</h3>
            </div>
          </header>
          <div className="ops-tiers">
            {tierCosts.map(({ tier, value }) => (
              <div
                className={`ops-tier${tier.id === 'standard' ? ' is-standard' : ''}`}
                key={tier.id}
              >
                <span className="ops-tier__label">
                  {tier.label}
                  <small>{tier.note}</small>
                  <small>
                    {formatTokens(tier.inputTokens)} in / {formatTokens(tier.outputTokens)} out
                  </small>
                </span>
                <b>{formatUsd(value)}</b>
                /mo
              </div>
            ))}
          </div>
          <p className="operations-note">
            {costRange && costRange.low !== costRange.high
              ? `The Standard tier ranges ${formatUsd(costRange.low)}–${formatUsd(
                  costRange.high,
                )} across measured endpoints. `
              : ''}
            List prices only: no cache discounts, retries, taxes, minimums or vendor plans. This is
            a subscription-equivalent, not a quote.
          </p>
        </article>

        <article className="operations-card">
          <header className="operations-card__head">
            <Server size={15} />
            <div>
              <span className="eyebrow">Availability</span>
              <h3>Where it can run.</h3>
            </div>
          </header>
          <div className="ops-availability">
            <strong>{availability.label}</strong>
            <span>{availability.detail}</span>
          </div>
          <dl className="ops-facts">
            <div>
              <dt>Measured endpoints</dt>
              <dd>{availability.endpoints ?? 'unmeasured'}</dd>
            </div>
            <div>
              <dt>First-party endpoint</dt>
              <dd>
                {availability.firstParty == null
                  ? 'unmeasured'
                  : availability.firstParty
                    ? 'yes'
                    : 'no'}
              </dd>
            </div>
            <div>
              <dt>Self-hostable</dt>
              <dd>{availability.selfHostable ? 'yes · open weights' : 'no'}</dd>
            </div>
            <div>
              <dt>Provider context</dt>
              <dd>{formatContext(availability.maxProviderContext)}</dd>
            </div>
            <div>
              <dt>Inputs</dt>
              <dd>{availability.modalities.join(' · ')}</dd>
            </div>
          </dl>
          {availability.providers.length > 0 && (
            <p className="operations-note">
              Measured with {availability.providers.slice(0, 5).join(', ')}
              {availability.providers.length > 5
                ? ` and ${availability.providers.length - 5} more`
                : ''}
              .
            </p>
          )}
          <div className="ops-latency">
            <span>
              TTFT p05–p95 <b>{formatMs(band.ttftLow)}–{formatMs(band.ttftHigh)}</b>
            </span>
            <span>
              Throughput p05–p95 <b>{formatSpeed(band.speedLow)}–{formatSpeed(band.speedHigh)} tok/s</b>
            </span>
          </div>
        </article>
      </div>
      <p className="operations-disclaimer">
        Availability is measured coverage, not uptime. Signal never invents a service-level promise
        from a provider list.
      </p>
    </div>
  )
}

function BenchmarksSection({ result, cohortSize }: { result: ScoredModel; cohortSize: number }) {
  const [showMissing, setShowMissing] = useState(false)
  const { available, missing } = useMemo(() => buildLedger(result), [result])
  const grouped = useMemo(() => {
    const groups = new Map<DimensionId, LedgerRow[]>()
    for (const row of available) {
      const rows = groups.get(row.dimension) ?? []
      rows.push(row)
      groups.set(row.dimension, rows)
    }
    return groups
  }, [available])

  return (
    <div className="benchmarks-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">The ledger</span>
          <h2>Every result, with its passport.</h2>
          <p>
            {available.length} reported results across {grouped.size} dimensions. Percentiles are
            computed inside this {cohortSize}-configuration cohort, not against a rotating public pool.
          </p>
        </div>
        <div className="benchmark-counts">
          <span>
            <b>{available.length}</b> reported
          </span>
          <span>
            <b>{missing.length}</b> not reported
          </span>
        </div>
      </div>

      <div className="ledger">
        <div className="ledger__head">
          <span>Benchmark</span>
          <span>Provenance</span>
          <span>Result</span>
          <span>Percentile</span>
          <span>Lens weight</span>
          <span>Sample</span>
        </div>
        {[...grouped.entries()].map(([dimensionId, rows]) => {
          const dimension = DIMENSION_BY_ID[dimensionId]
          return (
            <div className="ledger-group" key={dimensionId}>
              <div className="ledger-group__head">
                <span className="ledger-group__swatch" style={{ background: dimension.color }} />
                <span>{dimension.label}</span>
                <span className="ledger-group__count">
                  {rows.length} result{rows.length === 1 ? '' : 's'}
                </span>
              </div>
              {rows.map((row) => (
                <div className="ledger-row" key={`${dimensionId}-${row.metric.id}`}>
                  <div className="ledger-benchmark">
                    <span className="ledger-benchmark__name">{row.metric.label}</span>
                    <span className="ledger-benchmark__description">
                      {row.metric.description}
                    </span>
                  </div>
                  <span>
                    <ProvenanceBadge kind={row.metric.kind} />
                  </span>
                  <span className="ledger-result">{formatMetricValue(row.metric.unit, row.raw)}</span>
                  <span className="ledger-percentile">
                    {row.percentile != null ? (
                      <>
                        <ScoreBar value={row.percentile} color={dimension.color} />
                        <span>{Math.round(row.percentile)}</span>
                      </>
                    ) : (
                      <span className="muted">not scored</span>
                    )}
                  </span>
                  <span className="ledger-weight">
                    {row.metric.scored === false ? 'display only' : `${row.withinWeight.toFixed(0)}%`}
                  </span>
                  <span className="ledger-sample">{row.sample}</span>
                </div>
              ))}
            </div>
          )
        })}
      </div>

      <div className="missing-evidence">
        <button
          type="button"
          className="missing-evidence__toggle"
          onClick={() => setShowMissing((current) => !current)}
          aria-expanded={showMissing}
        >
          <TriangleAlert size={15} />
          <span>
            {missing.length} benchmarks not reported for this model
            <small>Missing results reduce coverage. They are never entered as zero.</small>
          </span>
          <ChevronDown size={15} className={showMissing ? 'is-rotated' : ''} />
        </button>
        {showMissing && (
          <div className="missing-evidence__body">
            {[...new Set(missing.map((row) => row.metric.benchmark))].map((benchmark) => (
              <span key={benchmark}>{benchmark}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function ArenaSection({ result, scoreSet }: { result: ScoredModel; scoreSet: ScoreSet }) {
  const model = result.model
  if (!model.arena) {
    return (
      <div className="arena-empty">
        <EmptyState eyebrow="Human signal" title="No matched Arena entry">
          <p>
            This model has no style-controlled Arena row in the snapshot. We do not substitute a
            predecessor, a sibling variant, or an invented rating. Its human signal is genuinely
            missing.
          </p>
          <a href="/method" className="text-link">
            How missing data is handled
            <ArrowRight size={12} />
          </a>
        </EmptyState>
      </div>
    )
  }

  const categories = Object.entries(model.arena.categories).filter(([id]) => id !== 'overall')
  return (
    <div className="arena-section">
      <div className="arena-overall">
        <div>
          <span className="eyebrow">LMArena · style-controlled</span>
          <div className="arena-rating">
            {Math.round(model.arena.overall.rating)}
            <span>Elo</span>
          </div>
          <p>
            Rank {model.arena.overall.rank} on the full Arena text leaderboard ·{' '}
            {model.arena.overall.votes.toLocaleString()} votes
          </p>
        </div>
        <div className="arena-interval">
          <span>95% interval</span>
          <strong>
            {Math.round(model.arena.overall.lower)}–{Math.round(model.arena.overall.upper)}
          </strong>
          <span className="arena-matched">matched as “{model.arena.modelName}”</span>
        </div>
      </div>
      <div className="arena-categories">
        {categories.map(([id, row]) => {
          const values = scoreSet.results
            .map((candidate) => candidate.model.arena?.categories[id]?.rating)
            .filter((value): value is number => value != null)
          const min = Math.min(...values)
          const max = Math.max(...values)
          const width = max > min ? ((row.rating - min) / (max - min)) * 90 + 10 : 50
          return (
            <div className="arena-category" key={id}>
              <div className="arena-category__top">
                <span>{formatArenaCategory(id)}</span>
                <b>{Math.round(row.rating)}</b>
              </div>
              <div className="arena-category__track">
                <span style={{ width: `${width}%` }} />
              </div>
              <div className="arena-category__meta">
                <span>{row.votes.toLocaleString()} votes</span>
                <span>#{row.rank} overall</span>
              </div>
            </div>
          )
        })}
      </div>
      <p className="arena-footnote">
        Human vote, not a controlled evaluation. Style-controlled Arena uses anonymised pairwise
        comparisons; confidence intervals are shown because rankings within the interval are not
        meaningful.
      </p>
    </div>
  )
}

function CapabilityAndPersonality({ result }: { result: ScoredModel }) {
  const model = result.model
  const styleDimension = result.dimensions.style
  return (
    <div className="capability-personality">
      <section className="detail-panel">
        <div className="section-heading section-heading--compact">
          <div>
            <span className="eyebrow">Professional domains</span>
            <h3>Where the work lands.</h3>
          </div>
          <span className="detail-panel__note">0–100 · AA domain scores</span>
        </div>
        {model.capabilities ? (
          <div className="domain-bars">
            {Object.entries(model.capabilities)
              .sort(([, left], [, right]) => right - left)
              .map(([key, value]) => (
                <div className="domain-bar" key={key}>
                  <div className="domain-bar__top">
                    <span>{CAPABILITY_LABELS[key] ?? key}</span>
                    <b>{value.toFixed(1)}</b>
                  </div>
                  <ScoreBar value={value} color="var(--ink-2)" />
                </div>
              ))}
          </div>
        ) : (
          <p className="detail-empty">No domain capability scores in this snapshot.</p>
        )}
      </section>

      <section className="detail-panel">
        <div className="section-heading section-heading--compact">
          <div>
            <span className="eyebrow">Personality bench</span>
            <h3>The voice behind the answer.</h3>
          </div>
          <span className="detail-panel__note">
            Style lens: {formatScore(styleDimension.score)}
          </span>
        </div>
        {model.scores.personality ? (
          <div className="personality-bars">
            {PERSONALITY_LABELS.map((trait) => {
              const raw = model.scores.personality?.[trait.key] ?? null
              const value = raw == null ? null : trait.inverse ? 100 - raw : raw
              return (
                <div className="personality-bar" key={trait.key}>
                  <span title={trait.note}>{trait.label}</span>
                  <ScoreBar
                    value={value ?? 0}
                    color={trait.inverse ? 'var(--rust)' : 'var(--teal)'}
                  />
                  <b>{value == null ? '—' : value.toFixed(0)}</b>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="detail-empty">No personality evaluation in this snapshot.</p>
        )}
        <div className="personality-note">
          <Info size={12} /> Style is weighted only through your assistant-style dimension
          {styleDimension.weight > 0 ? ` (${formatPct(styleDimension.weightShare)} of your lens)` : ' (currently off)'}.
          It is not a proxy for correctness.
        </div>
      </section>
    </div>
  )
}

export function ModelPage({
  slug,
  scoreSet,
  profile,
  compare,
  onToggleCompare,
  onOpenStudio,
}: {
  slug: string
  scoreSet: ScoreSet
  profile: Profile
  compare: string[]
  onToggleCompare: (slug: string) => void
  onOpenStudio: () => void
}) {
  const result = scoreSet.bySlug[slug]
  const { copied, copy } = useCopy()

  if (!result) {
    return (
      <section className="page-shell not-found-page">
        <EmptyState eyebrow="404" title="That model is not on this board.">
          <p>The snapshot has no model with that identifier.</p>
          <a href="/" className="button button--dark">
            Back to the leaderboard
            <ArrowRight size={15} />
          </a>
        </EmptyState>
      </section>
    )
  }

  const model = result.model
  const selected = compare.includes(model.slug)
  const spread = providerTimeSpread(model)
  const clock = modelTaskClock(model)
  const monthly = monthlyCost(model)
  const availability = modelAvailability(model)
  const normalized = scoringWeights(profile)
  const activeDimensions = DIMENSIONS.filter((dimension) => normalized[dimension.id] > 0)
  const receiptRows = [...activeDimensions]
    .map((dimension) => result.dimensions[dimension.id])
    .sort((a, b) => {
      if (a.score == null && b.score == null) return 0
      if (a.score == null) return 1
      if (b.score == null) return -1
      return b.finalContribution - a.finalContribution
    })
  const nearest = scoreSet.results
    .filter((candidate) => candidate.model.slug !== model.slug)
    .sort((a, b) => Math.abs(a.score - result.score) - Math.abs(b.score - result.score))
    .slice(0, 3)
  const modalities = [
    model.modalities.image && 'image',
    model.modalities.video && 'video',
    model.modalities.speech && 'speech',
  ].filter(Boolean)

  const designStat = (() => {
    const design = model.scores.designArena
    if (design.overall != null) return { value: design.overall, note: 'DesignArena overall' }
    if (design.website != null) return { value: design.website, note: 'DesignArena website' }
    if (design.webapps != null) return { value: design.webapps, note: 'DesignArena web apps' }
    if (design.fullstack != null) return { value: design.fullstack, note: 'DesignArena full-stack' }
    if (design.game != null) return { value: design.game, note: 'DesignArena game dev' }
    if (design.threeD != null) return { value: design.threeD, note: 'DesignArena 3D' }
    return null
  })()
  const humanStat = model.arena
    ? {
        label: 'Human preference',
        value: Math.round(model.arena.overall.rating),
        note: `${model.arena.overall.votes.toLocaleString()} votes`,
      }
    : designStat
      ? {
          label: 'Design preference',
          value: Math.round(designStat.value),
          note: designStat.note,
        }
      : { label: 'Human preference', value: '—', note: 'unrated in snapshot' }

  const radarSeries = [
    {
      label: model.name,
      color: model.creator.color,
      values: Object.fromEntries(
        DIMENSIONS.filter((dimension) =>
          ['reasoning', 'coding', 'agentic', 'knowledge', 'science', 'human', 'writing', 'design', 'spatial', 'cyber', 'trust'].includes(dimension.id),
        ).map((dimension) => [dimension.id, result.dimensions[dimension.id].score ?? null]),
      ),
    },
  ]

  return (
    <>
      <section className="model-hero page-shell">
        <div className="breadcrumb">
          <a href="/">
            <ArrowLeft size={13} />
            Leaderboard
          </a>
          <span>/</span>
          <span>{model.creator.name}</span>
          <span>/</span>
          <span>{model.name}</span>
        </div>
        <div className="model-hero__grid">
          <div className="model-identity">
            <div className="model-identity__top">
              <CreatorGlyph creator={model.creator} size="xl" />
              <div>
                <span className="eyebrow">{model.creator.name} · {model.variant ?? 'base'}</span>
                <h1>{model.name}</h1>
                <p className="model-identity__full">{model.fullName}</p>
              </div>
            </div>
            <div className="model-badges">
              {model.isOpenWeights ? (
                <StatusChip tone="open">{model.license}</StatusChip>
              ) : (
                <StatusChip>Proprietary</StatusChip>
              )}
              {model.isReasoning && <StatusChip tone="violet">Reasoning</StatusChip>}
              {model.subscriptionOnly && (
                <StatusChip tone="amber">Subscription only</StatusChip>
              )}
              {model.intelligenceEstimated && <StatusChip tone="amber">Estimated index</StatusChip>}
              <StatusChip tone="neutral">
                <Calendar size={11} /> {formatDate(model.releaseDate)}
              </StatusChip>
              <StatusChip tone="neutral">{formatContext(model.contextWindow)} context</StatusChip>
              {model.parameters && <StatusChip tone="neutral">{model.parameters}B params</StatusChip>}
            </div>
            <div className="model-identity__meta">
              <span title="Input modalities">
                <Layers size={13} />
                {modalities.length ? modalities.join(' · ') : 'text'} input
              </span>
              <span title="Snapshot sources">
                <ShieldCheck size={13} />
                {model.intelligenceIndex == null ? 'AA unrated' : `AA ${model.source.aaSnapshot}`}
              </span>
              {model.arena && (
                <span title="Arena snapshot">
                  <Calendar size={13} />
                  Arena {model.source.arenaSnapshot}
                </span>
              )}
              {model.source.designArenaSnapshot && (
                <span title="DesignArena snapshot">
                  <Calendar size={13} />
                  Design {model.source.designArenaSnapshot}
                </span>
              )}
            </div>
            <div className="model-actions">
              <button
                type="button"
                className={`button ${selected ? 'button--dark' : 'button--acid'}`}
                onClick={() => onToggleCompare(model.slug)}
              >
                {selected ? <Check size={15} /> : <GitCompareArrows size={15} />}
                {selected ? 'In comparison' : 'Add to compare'}
              </button>
              <button
                type="button"
                className="button button--ghost"
                onClick={() => copy(window.location.href, 'Model link copied')}
              >
                <Copy size={14} />
                {copied ?? 'Share model'}
              </button>
              <a href="/method" className="button button--ghost">
                <CircleHelp size={14} />
                Method
              </a>
            </div>
          </div>

          <aside className="model-rank-card">
            <div className="model-rank-card__top">
              <span className="eyebrow">Under your lens</span>
              <span className="model-rank-card__profile">{profile.name}</span>
            </div>
            <div className="model-rank-card__main">
              <div className="model-rank">
                <span className="model-rank__hash">#</span>
                <span className="model-rank__number">{result.rankable ? result.rank : '—'}</span>
                <span className="model-rank__of">of {scoreSet.cohortSize}</span>
              </div>
              {result.rankable ? (
                <ScoreDial score={result.score} size="md" />
              ) : (
                <div className="model-rank-card__unranked">
                  <b>Unranked</b>
                  <small>Coverage below 25%</small>
                </div>
              )}
            </div>
            <EvidenceBadge coverage={result.coverage} />
            <div className="model-rank-card__stats">
              <span>
                Raw score <b>{result.rawScore.toFixed(1)}</b>
              </span>
              <span>
                Missing-data penalty <b>−{result.missingPenalty.toFixed(1)}</b>
              </span>
            </div>
            <button type="button" className="button button--ghost button--wide" onClick={onOpenStudio}>
              <SlidersHorizontal size={14} />
              Edit the lens
            </button>
          </aside>
        </div>

        <div className="model-stat-strip">
          <div>
            <span className="stat-kicker">AA Intelligence</span>
            <strong>{model.intelligenceIndex == null ? '—' : model.intelligenceIndex.toFixed(1)}</strong>
            <small>{model.intelligenceIndex == null ? 'not published' : 'third-party composite'}</small>
          </div>
          <div>
            <span className="stat-kicker">{humanStat.label}</span>
            <strong>{humanStat.value}</strong>
            <small>{humanStat.note}</small>
          </div>
          <div>
            <span className="stat-kicker">Signal task clock</span>
            <strong>{clock ? formatDuration(clock.total) : '—'}</strong>
            <small>
              {clock
                ? spread
                  ? `${spread.toFixed(1)}× endpoint spread`
                  : 'standard task · lower is better'
                : 'no measured throughput'}
            </small>
          </div>
          <div>
            <span className="stat-kicker">Cost per task</span>
            <strong>{formatUsd(taskCost(model))}</strong>
            <small>
              {monthly != null
                ? `${formatUsd(monthly)}/mo at standard usage`
                : model.cost.inputPrice != null &&
                    model.cost.inputPrice > 0 &&
                    model.cost.outputPrice != null &&
                    model.cost.outputPrice > 0
                  ? `$${model.cost.inputPrice} in / $${model.cost.outputPrice} out`
                  : 'pricing missing'}
            </small>
          </div>
          <div>
            <span className="stat-kicker">Context window</span>
            <strong>{formatContext(model.contextWindow)}</strong>
            <small>{availability.label} · stated maximum</small>
          </div>
          <div>
            <span className="stat-kicker">Evidence coverage</span>
            <strong>{formatPct(result.coverage * 100)}</strong>
            <small>{result.confidenceLabel}</small>
          </div>
        </div>
      </section>

      <div className="model-detail page-shell">
        <div className="detail-top-grid">
          <section className="detail-panel radar-panel">
            <div className="section-heading section-heading--compact">
              <div>
                <span className="eyebrow">Capability fingerprint</span>
                <h2>What it is good at.</h2>
                <p>Eleven dimensions, all cohort percentiles. A shape, not a verdict.</p>
              </div>
              <button type="button" className="text-button" onClick={onOpenStudio}>
                Tune weights
                <SlidersHorizontal size={12} />
              </button>
            </div>
            <div className="radar-panel__body">
              <RadarChart series={radarSeries} showValues />
              <div className="radar-summary">
                <div>
                  <span className="eyebrow">Strongest evidence</span>
                  {[...activeDimensions]
                    .filter((dimension) => result.dimensions[dimension.id].score != null)
                    .sort(
                      (a, b) =>
                        (result.dimensions[b.id].score ?? 0) -
                        (result.dimensions[a.id].score ?? 0),
                    )
                    .slice(0, 3)
                    .map((dimension) => (
                      <div className="radar-summary__row" key={dimension.id}>
                        <span style={{ background: dimension.color }} />
                        {dimension.shortLabel}
                        <b>{Math.round(result.dimensions[dimension.id].score ?? 0)}</b>
                      </div>
                    ))}
                </div>
                <div>
                  <span className="eyebrow">Evidence gaps</span>
                  {activeDimensions
                    .filter((dimension) => result.dimensions[dimension.id].score == null)
                    .slice(0, 4)
                    .map((dimension) => (
                      <div className="radar-summary__row is-missing" key={dimension.id}>
                        <span style={{ background: dimension.color }} />
                        {dimension.shortLabel}
                        <b>none</b>
                      </div>
                    ))}
                  {activeDimensions.every(
                    (dimension) => result.dimensions[dimension.id].score != null,
                  ) && (
                    <div className="radar-summary__empty">
                      Every selected dimension has some evidence.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          <aside className="receipt-panel">
            <div className="receipt-panel__head">
              <div>
                <span className="eyebrow">Score receipt</span>
                <h2>Why this rank.</h2>
              </div>
              <span className="receipt-panel__rank">{result.rankable ? `#${result.rank}` : '—'}</span>
            </div>
            <p className="receipt-panel__intro">
              Selected weights are shown as shares. Percentile scores are calculated against all{' '}
              {scoreSet.cohortSize} configurations.
            </p>
            <div className="receipt-rows">
              {receiptRows.map((dimension) => {
                const def = DIMENSION_BY_ID[dimension.id]
                const missing = dimension.score == null
                return (
                  <div
                    className={`receipt-row${missing ? ' is-missing' : ''}`}
                    key={dimension.id}
                    title={
                      missing
                        ? 'No evidence for this dimension. Its weight is renormalised away and counts against coverage.'
                        : `${def.description}`
                    }
                  >
                    <span className="receipt-row__label">
                      <i style={{ background: def.color }} />
                      {def.shortLabel}
                    </span>
                    <span className="receipt-row__weight">{formatPct(dimension.weightShare)}</span>
                    <span className="receipt-row__bar">
                      {dimension.score != null && (
                        <ScoreBar value={dimension.score} color={def.color} />
                      )}
                    </span>
                    <span className="receipt-row__score">
                      {dimension.score != null ? Math.round(dimension.score) : 'n/a'}
                    </span>
                    <span className="receipt-row__contribution">
                      {dimension.score != null ? `+${dimension.finalContribution.toFixed(1)}` : '—'}
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="receipt-total">
              <div>
                <span>Raw weighted score</span>
                <b>{result.rawScore.toFixed(1)}</b>
              </div>
              <div>
                <span>Missing-data penalty</span>
                <b>−{result.missingPenalty.toFixed(1)}</b>
              </div>
              <div className="receipt-total__final">
                <span>Signal score</span>
                <b>{result.rankable ? result.score.toFixed(1) : '—'}</b>
              </div>
            </div>
            <div className="receipt-formula">
              <Info size={12} />
              <span>
                raw = Σ(weight share × dimension percentile). Weights over missing evidence are
                renormalised. Penalty = raw × {Math.round(profile.coveragePenalty)}% × (1 −
                coverage).
              </span>
            </div>
            <div className="receipt-footer">
              <EvidenceBadge coverage={result.coverage} />
              <span>Percentiles are cohort-relative.</span>
            </div>
          </aside>
        </div>

        <ProviderSection result={result} scoreSet={scoreSet} />

        <LiveModelPriorsPanel modelName={model.name} modelSlug={model.slug} />

        <section className="detail-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Operating data</span>
              <h2>What it asks of your day and your card.</h2>
              <p>
                Time, subscription-equivalent spend and measured availability, each with its
                assumptions on the surface. Unmeasured stays blank.
              </p>
            </div>
            <InfoTip
              label="Operating model"
              text="Task time comes from measured throughput and TTFT plus the Signal standard task. Monthly cost uses list prices at three stated usage tiers. Availability counts measured endpoints and self-hostability; it is not an uptime guarantee."
            />
          </div>
          <OperationsPanel model={model} />
        </section>

        <section className="detail-section detail-section--calculator">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Time, honestly</span>
              <h2>The published clock is not your queue.</h2>
              <p>
                The usual time-per-task metric is a decode-time thought experiment. This calculator
                adds the first token, reasoning, tool calls, retries and the endpoint you actually
                call.
              </p>
            </div>
            <InfoTip
              label="Time model"
              text="Published task time is modelled from output tokens and throughput. It does not model your tool calls, retry rate, queueing or endpoint choice. The calculator here makes those assumptions explicit."
            />
          </div>
          <TimeCalculator model={model} />
        </section>

        <section className="detail-section detail-section--arena">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Human signal</span>
              <h2>What the room says.</h2>
              <p>
                Blind pairwise votes from real users. Useful, noisy, and never a substitute for a
                controlled evaluation.
              </p>
            </div>
            {model.arena && (
              <a href={model.arena.overall ? 'https://lmarena.ai' : '#'} target="_blank" rel="noopener noreferrer" className="text-link">
                Arena leaderboard
                <ExternalLink size={12} />
              </a>
            )}
          </div>
          <ArenaSection result={result} scoreSet={scoreSet} />
        </section>

        {model.vendorBenchmarks && (
          <section className="detail-section">
            <div className="section-heading section-heading--compact">
              <span className="eyebrow">Vendor benchmarks</span>
              <h2>What {model.creator.name} reports.</h2>
              <p>
                Run by the model vendor. These rows are shown for context and are not scored by
                Signal.
              </p>
            </div>
            <div className="vendor-grid">
              {model.vendorBenchmarks.rows.map((row) => (
                <div className="vendor-row" key={row.label}>
                  <span>{row.label}</span>
                  <b>{row.value.toFixed(1)}%</b>
                  {row.note && <small>{row.note}</small>}
                </div>
              ))}
            </div>
            <a className="text-link" href={model.vendorBenchmarks.url} target="_blank" rel="noreferrer">
              {model.vendorBenchmarks.source}
              <ArrowRight size={12} />
            </a>
          </section>
        )}

        <section className="detail-section">
          <BenchmarksSection result={result} cohortSize={scoreSet.cohortSize} />
        </section>

        <CapabilityAndPersonality result={result} />

        <section className="nearby-section">
          <div className="section-heading section-heading--compact">
            <div>
              <span className="eyebrow">Nearest neighbours</span>
              <h3>Close on this lens.</h3>
            </div>
            <a href="/" className="text-link">
              Full board
              <ArrowRight size={12} />
            </a>
          </div>
          <div className="nearby-grid">
            {nearest.map((candidate) => (
              <a
                key={candidate.model.slug}
                href={`/model/${candidate.model.slug}`}
                className="nearby-card"
              >
                <div className="nearby-card__top">
                  <CreatorGlyph creator={candidate.model.creator} size="sm" />
                  <span className="nearby-card__rank">#{candidate.rank}</span>
                </div>
                <strong>{candidate.model.name}</strong>
                <span>{candidate.model.creator.name}</span>
                <div className="nearby-card__bottom">
                  <b>{formatScore(candidate.score)}</b>
                  <span>{formatUsd(taskCost(candidate.model))} / task</span>
                </div>
              </a>
            ))}
          </div>
        </section>

        <div className="model-disclaimer">
          <Info size={14} />
          <span>
            Independent prototype · snapshot {formatDate(model.source.aaSnapshot)} · Arena{' '}
            {model.source.arenaSnapshot ? formatDate(model.source.arenaSnapshot) : 'unrated'} ·
            DesignArena{' '}
            {model.source.designArenaSnapshot
              ? formatDate(model.source.designArenaSnapshot)
              : 'unrated'}
            . All model claims are source-linked in the data ledger. Score changes are editorial
            choices, not new measurements.
          </span>
          <button
            type="button"
            className="text-button"
            onClick={() => copy(window.location.href, 'Model link copied')}
          >
            <Copy size={12} />
            {copied ?? 'Copy link'}
          </button>
        </div>
      </div>
    </>
  )
}
