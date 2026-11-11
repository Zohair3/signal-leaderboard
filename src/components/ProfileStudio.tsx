import { useEffect, useRef, useState } from 'react'
import type { ComponentType, CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowRight,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Database,
  ExternalLink,
  Gauge,
  GitCompareArrows,
  Info,
  LayoutGrid,
  Lock,
  MessageCircle,
  Move3d,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Telescope,
  Trash2,
  TriangleAlert,
  Wallet,
  WandSparkles,
  X,
  Zap,
} from 'lucide-react'
import {
  BENCHMARK_TIERS,
  DIMENSIONS,
  DIMENSION_BY_ID,
  GROUP_META,
  METRICS,
  PROVENANCE,
  getMetricValue,
  isPrivateMetric,
  type BenchmarkTier,
  type DimensionGroup,
  type DimensionId,
  type MetricDef,
} from '../lib/benchmarks'
import {
  ASSISTANT_TRADEOFFS,
  ASSISTANT_USE_CASES,
  DEFAULT_PROFILE,
  GROUP_DIMENSIONS,
  GROUP_ORDER,
  PROFILE_PRESETS,
  VOICE_OPTIONS,
  applyPreset,
  buildAssistedProfile,
  clearBenchmarkMix,
  discardLensEdits,
  evenBenchmarkMix,
  getPreset,
  globalBenchmarkShares,
  lensIssues,
  lensIsValid,
  lensTotals,
  metricDefaultWeight,
  normalizeWeights,
  privateMetricIds,
  scoringWeights,
  profileIsCustomized,
  recommendedBenchmarkMix,
  resetBenchmarkMix,
  resetBenchmarkShares,
  resolveLensIssue,
  scoredMetricIds,
  setBenchmarkMix,
  setBenchmarkMixShare,
  setBenchmarkShare,
  setDimensionShare,
  setGroupShare,
  setVoice,
  switchWeightMode,
  type AssistantChoices,
  type LensIssue,
  type Profile,
  type TradeoffId,
  type VoiceId,
  type WeightMode,
} from '../lib/profiles'
import { formatMixPct, formatPct } from '../lib/format'
import { trackEvent } from '../lib/analytics'
import { useEscape, useLockBody } from '../lib/hooks'
import { MODELS } from '../lib/models'
import { ProvenanceBadge, ScoreBar } from './ui'

type ProfileSetter = (profile: Profile) => void

const USE_CASE_ICONS: Record<string, ComponentType<{ size?: number; strokeWidth?: number }>> = {
  build: Code2,
  research: Telescope,
  visual: Move3d,
  security: ShieldCheck,
  write: MessageCircle,
  mixed: LayoutGrid,
}

const TRADEOFF_ICONS: Record<
  TradeoffId,
  ComponentType<{ size?: number; strokeWidth?: number }>
> = {
  quality: Sparkles,
  balanced: Scale,
  fast: Zap,
  lean: Wallet,
}

function GapAction({
  gap,
  current,
  onApply,
  scope,
}: {
  gap: number
  current: number
  onApply: () => void
  scope: string
}) {
  if (Math.abs(gap) < 0.001) return null
  const amount = Number(Math.abs(gap).toFixed(1))
  const removable = Number(Math.min(amount, Math.max(0, current)).toFixed(1))
  const canApply = gap > 0 || removable > 0
  const displayAmount = Number((gap > 0 ? amount : removable).toFixed(1))
  return (
    <button
      type="button"
      className="gap-action"
      onClick={onApply}
      disabled={!canApply}
      title={
        canApply
          ? gap > 0
            ? `Add the remaining ${amount}% to this ${scope}`
            : removable < amount
              ? `Remove all ${removable}% from this ${scope}; ${amount - removable}% of the gap will remain.`
              : `Remove ${amount}% from this ${scope}`
          : `This ${scope} is at 0%, so it cannot absorb any of the ${amount}% gap.`
      }
    >
      {gap > 0 ? `+${displayAmount}%` : `−${displayAmount}%`}
      <span>gap</span>
    </button>
  )
}

function ShareRow({
  id,
  value,
  scope,
  gap,
  onApplyGap,
  onChange,
}: {
  id: DimensionId
  value: number
  scope: string
  gap?: number
  onApplyGap?: () => void
  onChange: (value: number) => void
}) {
  const dimension = DIMENSION_BY_ID[id]
  const rounded = Math.round(value)
  const inputId = `share-${id}`
  return (
    <div className="share-row">
      <div className="share-row__head">
        <label htmlFor={inputId} title={dimension.description}>
          <span className="share-row__swatch" style={{ background: dimension.color }} />
          <span className="share-row__label">{dimension.label}</span>
          <span className="share-row__scope">{scope}</span>
        </label>
        {gap != null && onApplyGap && (
          <GapAction gap={gap} current={rounded} onApply={onApplyGap} scope="parameter" />
        )}
        <span className="share-input">
          <input
            id={inputId}
            className="share-input__number"
            type="number"
            min={0}
            max={100}
            step={1}
            value={rounded}
            onChange={(event) =>
              onChange(event.target.value === '' ? 0 : Number(event.target.value))
            }
            aria-label={`${dimension.label} share ${scope}`}
          />
          <span aria-hidden="true">%</span>
        </span>
      </div>
      <input
        className="range-input share-row__range"
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.min(100, rounded)}
        style={{ '--range-fill': `${Math.min(100, rounded)}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={`${dimension.label} slider ${scope}`}
      />
    </div>
  )
}

function TierBadge({ tier }: { tier: BenchmarkTier }) {
  const meta = BENCHMARK_TIERS[tier]
  return (
    <span className={`tier-badge tier-badge--${tier}`} title={meta.description}>
      {meta.short}
    </span>
  )
}

function BenchmarkInfo({
  metricId,
  voice,
  onClose,
}: {
  metricId: string
  voice: VoiceId
  onClose: () => void
}) {
  const metric = METRICS[metricId]
  if (!metric) return null
  const dimension = DIMENSION_BY_ID[metric.dimension]
  const coverage = MODELS.filter((model) => getMetricValue(model, metric) != null).length
  const ids = dimension.metrics
  const totalDefault = ids.reduce(
    (sum, id) => sum + metricDefaultWeight(id, voice),
    0,
  )
  const defaultShare =
    totalDefault > 0 ? (metricDefaultWeight(metric.id, voice) / totalDefault) * 100 : 0
  const tier = metric.tier ?? 'core'

  return (
    <div className="benchmark-info" onMouseDown={onClose}>
      <div
        className="benchmark-info__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="benchmark-info-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="benchmark-info__head">
          <div>
            <span className="eyebrow">Benchmark brief</span>
            <h3 id="benchmark-info-title">{metric.label}</h3>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close benchmark brief">
            <X size={17} />
          </button>
        </header>
        <div className="benchmark-info__badges">
          <TierBadge tier={tier} />
          {metric.isNew && <span className="tiny-tag">new this week</span>}
          <ProvenanceBadge kind={metric.kind} />
          <span className="benchmark-info__dimension">{dimension.label}</span>
        </div>
        <p className="benchmark-info__description">{metric.description}</p>
        <div className="benchmark-info__grid">
          <div>
            <span>Coverage in this cohort</span>
            <b>
              {coverage}/{MODELS.length} models
            </b>
          </div>
          <div>
            <span>Sample</span>
            <b>{metric.sample}</b>
          </div>
          <div>
            <span>Recommended emphasis</span>
            <b>{formatPct(defaultShare, 0)} of {dimension.label}</b>
          </div>
          <div>
            <span>Direction</span>
            <b>{metric.better === 'higher' ? 'Higher is better' : 'Lower is better'}</b>
          </div>
        </div>
        {metric.caveat && (
          <div className="benchmark-info__caveat">
            <TriangleAlert size={14} />
            <p>{metric.caveat}</p>
          </div>
        )}
        <footer className="benchmark-info__footer">
          <span>
            <b>{BENCHMARK_TIERS[tier].label}.</b> {BENCHMARK_TIERS[tier].description}
          </span>
          <a href={metric.sourceUrl} target="_blank" rel="noreferrer">
            {metric.source}
            <ExternalLink size={11} />
          </a>
        </footer>
      </div>
    </div>
  )
}

function BenchmarkRow({
  metric,
  value,
  voice,
  gap,
  onApplyGap,
  onChange,
  onInspect,
}: {
  metric: MetricDef
  value: number
  voice: VoiceId
  gap: number
  onApplyGap: () => void
  onChange: (value: number) => void
  onInspect: () => void
}) {
  const rounded = Math.round(value)
  const coverage = MODELS.filter((model) => getMetricValue(model, metric) != null).length
  const dimensionLabel = DIMENSION_BY_ID[metric.dimension].shortLabel
  const ids = DIMENSION_BY_ID[metric.dimension].metrics
  const totalDefault = ids.reduce(
    (sum, id) => sum + metricDefaultWeight(id, voice),
    0,
  )
  const recommended =
    totalDefault > 0 ? (metricDefaultWeight(metric.id, voice) / totalDefault) * 100 : 0
  const inputId = `benchmark-share-${metric.id}`

  return (
    <div className={`benchmark-row${rounded === 0 ? ' is-muted' : ''}`}>
      <div className="benchmark-row__head">
        <label htmlFor={inputId} className="benchmark-row__label">
          <span className="benchmark-row__name">{metric.shortLabel}</span>
          <TierBadge tier={metric.tier ?? 'core'} />
          {metric.isNew && <span className="tiny-tag">new</span>}
          <span className="benchmark-row__coverage" title={`${coverage} of ${MODELS.length} models report this benchmark`}>
            {coverage}/{MODELS.length}
          </span>
        </label>
        <span className="share-input">
          <input
            id={inputId}
            className="share-input__number"
            type="number"
            min={0}
            max={100}
            step={1}
            value={rounded}
            onChange={(event) =>
              onChange(event.target.value === '' ? 0 : Number(event.target.value))
            }
            aria-label={`${metric.label} (${dimensionLabel}) benchmark weight`}
          />
          <span aria-hidden="true">%</span>
        </span>
        <button
          type="button"
          className="benchmark-row__info"
          onClick={onInspect}
          aria-label={`More about ${metric.label}`}
          title="What it measures, coverage and caveats"
        >
          <Info size={12} />
        </button>
      </div>
      <p className="benchmark-row__desc">{metric.description}</p>
      <div className="benchmark-row__controls">
        <input
          className="range-input benchmark-row__range"
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.min(100, rounded)}
          style={{ '--range-fill': `${Math.min(100, rounded)}%` } as CSSProperties}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label={`${metric.label} (${dimensionLabel}) benchmark slider`}
        />
        <GapAction gap={gap} current={rounded} onApply={onApplyGap} scope="benchmark" />
        <span className="benchmark-row__recommended" title="Recommended default emphasis within this dimension">
          Rec. {formatPct(recommended, 0)}
        </span>
      </div>
    </div>
  )
}

function BenchmarkPanel({
  dimension,
  profile,
  onChange,
  onInspect,
  onOpenResolver,
}: {
  dimension: (typeof DIMENSIONS)[number]
  profile: Profile
  onChange: ProfileSetter
  onInspect: (metricId: string) => void
  onOpenResolver: () => void
}) {
  const [open, setOpen] = useState(false)
  const total = lensTotals(profile.shares).benchmarks[dimension.id]
  const balanced = Math.abs(total - 100) < 0.001
  const gap = 100 - total
  const ids = dimension.metrics
  const single = ids.length <= 1

  return (
    <div className={`benchmark-panel${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="benchmark-panel__toggle"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
      >
        <span className="benchmark-panel__toggle-copy">
          {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          Benchmark weights
          <small>{ids.length} benchmark{ids.length === 1 ? '' : 's'}</small>
        </span>
        <span className={`benchmark-panel__total${balanced ? '' : ' is-bad'}`}>
          {formatPct(total, 0)}
        </span>
      </button>
      {open && (
        <div className="benchmark-panel__body">
          {ids.map((id) => {
            const metric = METRICS[id]
            if (!metric) return null
            return (
              <BenchmarkRow
                key={id}
                metric={metric}
                value={profile.shares.benchmarks[id] ?? 0}
                voice={profile.voice}
                gap={gap}
                onApplyGap={() =>
                  onChange(
                    setBenchmarkShare(
                      profile,
                      id,
                      (profile.shares.benchmarks[id] ?? 0) + gap,
                    ),
                  )
                }
                onChange={(value) => onChange(setBenchmarkShare(profile, id, value))}
                onInspect={() => onInspect(id)}
              />
            )
          })}
          <div className={`benchmark-panel__footer${balanced ? '' : ' is-bad'}`}>
            <span>
              {single
                ? 'Single benchmark · always 100%'
                : balanced
                  ? 'Benchmarks total 100%'
                  : total < 100
                    ? `${100 - total}% remaining`
                    : `${total - 100}% over`}
            </span>
            {!single && (
              <button
                type="button"
                className="text-button"
                onClick={() => onChange(resetBenchmarkShares(profile, dimension.id))}
              >
                <RotateCcw size={11} />
                Recommended
              </button>
            )}
          </div>
          {!balanced && !single && (
            <div className="benchmark-panel__error" role="alert">
              <TriangleAlert size={13} />
              <span>
                {total < 100
                  ? `${100 - total}% remaining`
                  : `${total - 100}% over`}
                . Scores stay paused until this total reaches 100%.
              </span>
              <button type="button" className="text-button" onClick={onOpenResolver}>
                Fix totals
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function WeightModeSwitch({
  mode,
  onChange,
  disabled,
}: {
  mode: WeightMode
  onChange: (mode: WeightMode) => void
  disabled?: boolean
}) {
  return (
    <div className="weight-mode-switch" role="tablist" aria-label="Weighting mode">
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'hierarchy'}
        className={`weight-mode-switch__button${mode === 'hierarchy' ? ' is-active' : ''}`}
        onClick={() => onChange('hierarchy')}
        disabled={disabled}
      >
        Category &amp; parameter
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'benchmarks'}
        className={`weight-mode-switch__button${mode === 'benchmarks' ? ' is-active' : ''}`}
        onClick={() => onChange('benchmarks')}
        disabled={disabled}
      >
        Benchmark mix
      </button>
    </div>
  )
}

function DirectMixSummary({
  profile,
  onOpen,
}: {
  profile: Profile
  onOpen?: () => void
}) {
  const mix = profile.shares.benchmarkMix ?? {}
  const top = scoredMetricIds()
    .map((id) => ({ id, value: Math.max(0, mix[id] ?? 0) }))
    .filter((entry) => entry.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)
  const total = scoredMetricIds().reduce(
    (sum, id) => sum + Math.max(0, mix[id] ?? 0),
    0,
  )
  return (
    <div className="direct-mix-summary">
      <div className="direct-mix-summary__head">
        <span className="eyebrow">Direct benchmark mix</span>
        <b>{formatMixPct(total)}</b>
      </div>
      <p>
        Every benchmark carries a global share of the score. Category and parameter splits are
        derived from this mix.
      </p>
      {top.length > 0 ? (
        <ul>
          {top.map(({ id, value }) => {
            const metric = METRICS[id]
            if (!metric) return null
            return (
              <li key={id}>
                <span>{metric.shortLabel}</span>
                <b>{formatMixPct(value)}</b>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="direct-mix-summary__empty">No benchmark has a weight yet.</p>
      )}
      {onOpen && (
        <button type="button" className="text-button" onClick={onOpen}>
          Edit benchmark mix
          <ArrowRight size={11} />
        </button>
      )}
    </div>
  )
}

function BenchmarkMixRow({
  metric,
  value,
  recommended,
  gap,
  privateOnly,
  onApplyGap,
  onChange,
  onInspect,
}: {
  metric: MetricDef
  value: number
  recommended: number
  gap: number
  privateOnly: boolean
  onApplyGap: () => void
  onChange: (value: number) => void
  onInspect: () => void
}) {
  const rounded = Math.round(value * 10) / 10
  const coverage = MODELS.filter((model) => getMetricValue(model, metric) != null).length
  const dimensionLabel = DIMENSION_BY_ID[metric.dimension].shortLabel
  const inputId = `benchmark-mix-${metric.id}`
  const privateMetric = isPrivateMetric(metric)
  const excluded = privateOnly && !privateMetric

  return (
    <div
      className={`benchmark-mix-row${rounded === 0 ? ' is-muted' : ''}${
        excluded ? ' is-excluded' : ''
      }`}
      title={excluded ? 'Kept in your mix, but excluded from the score while private-only is on.' : undefined}
    >
      <div className="benchmark-mix-row__head">
        <label htmlFor={inputId} className="benchmark-mix-row__label">
          <span className="benchmark-mix-row__name">{metric.shortLabel}</span>
          <TierBadge tier={metric.tier ?? 'core'} />
          {privateMetric && (
            <span
              className="tiny-tag tiny-tag--private"
              title={PROVENANCE[metric.kind].description}
            >
              private
            </span>
          )}
          {excluded && <span className="tiny-tag tiny-tag--ignored">ignored</span>}
          {metric.isNew && <span className="tiny-tag">new</span>}
          <span
            className="benchmark-mix-row__coverage"
            title={`${coverage} of ${MODELS.length} models report this benchmark`}
          >
            {coverage}/{MODELS.length}
          </span>
        </label>
        <span className="share-input">
          <input
            id={inputId}
            className="share-input__number"
            type="number"
            min={0}
            max={100}
            step={0.1}
            value={rounded}
            onChange={(event) =>
              onChange(event.target.value === '' ? 0 : Number(event.target.value))
            }
            aria-label={`${metric.label} (${dimensionLabel}) global benchmark weight`}
          />
          <span aria-hidden="true">%</span>
        </span>
        <button
          type="button"
          className="benchmark-mix-row__info"
          onClick={onInspect}
          aria-label={`More about ${metric.label}`}
          title="What it measures, coverage and caveats"
        >
          <Info size={12} />
        </button>
      </div>
      <p className="benchmark-mix-row__desc" title={metric.description}>
        {metric.description}
      </p>
      <div className="benchmark-mix-row__controls">
        <input
          className="range-input benchmark-mix-row__range"
          type="range"
          min={0}
          max={100}
          step={0.1}
          value={Math.min(100, rounded)}
          style={{ '--range-fill': `${Math.min(100, rounded)}%` } as CSSProperties}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label={`${metric.label} (${dimensionLabel}) global benchmark slider`}
        />
        <GapAction gap={gap} current={rounded} onApply={onApplyGap} scope="benchmark" />
        <span
          className="benchmark-mix-row__recommended"
          title="Recommended global share for this benchmark"
        >
          Rec. {recommended > 0 ? formatMixPct(recommended) : '<0.1%'}
        </span>
      </div>
    </div>
  )
}

function BenchmarkMixEditor({
  profile,
  onChange,
  onInspect,
}: {
  profile: Profile
  onChange: ProfileSetter
  onInspect: (metricId: string) => void
}) {
  const [query, setQuery] = useState('')
  const [activeOnly, setActiveOnly] = useState(false)
  const mix = profile.shares.benchmarkMix ?? globalBenchmarkShares(profile.shares)
  const total = scoredMetricIds().reduce(
    (sum, id) => sum + Math.max(0, mix[id] ?? 0),
    0,
  )
  const activeCount = scoredMetricIds().filter((id) => (mix[id] ?? 0) > 0).length
  const privateIds = privateMetricIds()
  const privateCount = privateIds.length
  const publicCount = scoredMetricIds().length - privateCount
  const gap = 100 - total
  const balanced = Math.abs(gap) < 0.001
  const recommended = recommendedBenchmarkMix(profile.voice)
  const groupTotals = Object.fromEntries(
    GROUP_ORDER.map((group) => [
      group,
      GROUP_DIMENSIONS[group].reduce(
        (sum, id) =>
          sum +
          DIMENSION_BY_ID[id].metrics.reduce(
            (inner, metricId) => {
              if (profile.privateOnly && !isPrivateMetric(METRICS[metricId])) return inner
              return inner + Math.max(0, mix[metricId] ?? 0)
            },
            0,
          ),
        0,
      ),
    ]),
  ) as Record<DimensionGroup, number>
  const normalizedQuery = query.trim().toLowerCase()
  const groups = GROUP_ORDER.map((group) => {
    const dimensions = GROUP_DIMENSIONS[group]
      .map((id) => {
        const dimension = DIMENSION_BY_ID[id]
        const metrics = dimension.metrics
          .map((metricId) => METRICS[metricId])
          .filter((metric): metric is MetricDef => metric != null)
          .filter((metric) => {
            if (activeOnly && (mix[metric.id] ?? 0) <= 0) return false
            if (!normalizedQuery) return true
            return `${metric.label} ${metric.shortLabel} ${metric.benchmark} ${metric.description} ${metric.source}`
              .toLowerCase()
              .includes(normalizedQuery)
          })
        const rawTotal = dimension.metrics.reduce(
          (sum, metricId) => sum + Math.max(0, mix[metricId] ?? 0),
          0,
        )
        return { dimension, metrics, rawTotal }
      })
      .filter((entry) => entry.metrics.length > 0)
    const rawTotal = GROUP_DIMENSIONS[group].reduce(
      (sum, id) =>
        sum +
        DIMENSION_BY_ID[id].metrics.reduce(
          (inner, metricId) => inner + Math.max(0, mix[metricId] ?? 0),
          0,
        ),
      0,
    )
    return { group, dimensions, rawTotal }
  }).filter((entry) => entry.dimensions.length > 0)

  return (
    <div className="benchmark-mix">
      <div className={`benchmark-mix__summary${balanced ? '' : ' is-bad'}`}>
        <div className="benchmark-mix__summary-copy">
          <span className="eyebrow">Direct benchmark mix</span>
          <div className="benchmark-mix__total">
            <b>{formatMixPct(total)}</b>
            <span>
              {profile.privateOnly
                ? `${privateCount} private benchmarks · public evidence ignored · total must reach 100%`
                : `${scoredMetricIds().length} scored benchmarks · blend any number · total must reach 100%`}
            </span>
          </div>
        </div>
        <span className="benchmark-mix__gap">
          {balanced
            ? 'Totals 100%'
            : gap > 0
              ? `${formatMixPct(gap)} remaining`
              : `${formatMixPct(-gap)} over`}
        </span>
        <div className="benchmark-mix__actions">
          <button
            type="button"
            className="text-button"
            onClick={() => onChange(setBenchmarkMix(profile, evenBenchmarkMix()))}
          >
            <Scale size={11} />
            Distribute evenly
          </button>
          <button
            type="button"
            className="text-button"
            onClick={() => onChange(resetBenchmarkMix(profile))}
          >
            <RotateCcw size={11} />
            Recommended
          </button>
          <button
            type="button"
            className="text-button benchmark-mix__clear"
            onClick={() => onChange(clearBenchmarkMix(profile))}
            title="Set every benchmark to 0% so you can build a mix from scratch."
          >
            <Trash2 size={11} />
            Clear all
          </button>
        </div>
      </div>

      <div className="benchmark-mix__toolbar">
        <label className="benchmark-mix__search">
          <Search size={13} />
          <input
            type="search"
            placeholder="Find a benchmark, source or dimension…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search benchmarks in the mix"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear benchmark search"
            >
              <X size={12} />
            </button>
          )}
        </label>
        <button
          type="button"
          className={`benchmark-mix__active-toggle${activeOnly ? ' is-active' : ''}`}
          onClick={() => setActiveOnly((current) => !current)}
          aria-pressed={activeOnly}
          title="Show only benchmarks with a share above 0%"
        >
          Active only
          <b>{activeCount}</b>
        </button>
        <button
          type="button"
          className={`benchmark-mix__active-toggle benchmark-mix__private-toggle${
            profile.privateOnly ? ' is-active' : ''
          }`}
          onClick={() => {
            const next = !profile.privateOnly
            onChange({ ...profile, privateOnly: next })
            trackEvent('filter_private_only', { active: next, surface: 'benchmark_mix' })
          }}
          aria-pressed={profile.privateOnly}
          title="Score only controlled held-out evaluations, provider telemetry and modeled proxies"
        >
          <Lock size={11} />
          Private only
          <b>{privateCount}</b>
        </button>
      </div>

      {groups.map(({ group, dimensions, rawTotal }) => (
        <section className="benchmark-mix__group" key={group}>
          <header className="benchmark-mix__group-head">
            <span
              className="benchmark-mix__group-swatch"
              style={{ background: GROUP_META[group].color }}
            />
            <div>
              <h3>{GROUP_META[group].label}</h3>
              <p>{GROUP_META[group].description}</p>
            </div>
            <b>{formatMixPct(rawTotal)}</b>
          </header>
          {dimensions.map(({ dimension, metrics, rawTotal: dimensionTotal }) => (
            <div className="benchmark-mix__dimension" key={dimension.id}>
              <header className="benchmark-mix__dimension-head">
                <span
                  className="benchmark-mix__dimension-swatch"
                  style={{ background: dimension.color }}
                />
                <h4>{dimension.label}</h4>
                <span>{formatMixPct(dimensionTotal)}</span>
              </header>
              {metrics.map((metric) => (
                <BenchmarkMixRow
                  key={metric.id}
                  metric={metric}
                  value={mix[metric.id] ?? 0}
                  recommended={recommended[metric.id] ?? 0}
                  gap={gap}
                  privateOnly={profile.privateOnly}
                  onApplyGap={() =>
                    onChange(
                      setBenchmarkMixShare(
                        profile,
                        metric.id,
                        (mix[metric.id] ?? 0) + gap,
                      ),
                    )
                  }
                  onChange={(value) =>
                    onChange(setBenchmarkMixShare(profile, metric.id, value))
                  }
                  onInspect={() => onInspect(metric.id)}
                />
              ))}
            </div>
          ))}
        </section>
      ))}

      {groups.length === 0 && (
        <p className="benchmark-mix__empty">
          No benchmark matches “{query}”. Try a different name or source.
        </p>
      )}

      <div className="benchmark-mix__derived">
        <div className="benchmark-mix__derived-copy">
          <span className="eyebrow">Derived category split</span>
          <p>
            {profile.privateOnly
              ? 'Private-only is on. These bars show the private share of the mix; public benchmarks stay in the mix but are ignored by the score.'
              : 'Category and parameter shares are calculated from this mix and always total 100. Edit them directly in Category & parameter mode.'}
          </p>
        </div>
        <div className="benchmark-mix__derived-bars">
          {GROUP_ORDER.map((group) => {
            const groupTotal = groupTotals[group] ?? 0
            const share =
              total > 0 ? (groupTotal / total) * 100 : 100 / GROUP_ORDER.length
            return (
              <div className="benchmark-mix__derived-bar" key={group}>
                <span>{GROUP_META[group].short}</span>
                <i>
                  <b
                    style={{
                      width: `${Math.min(100, Math.max(0, share))}%`,
                      background: GROUP_META[group].color,
                    }}
                  />
                </i>
                <em>{formatMixPct(share)}</em>
              </div>
            )
          })}
        </div>
      </div>

      <p className={`benchmark-mix__note${profile.privateOnly ? ' is-private' : ''}`}>
        <Info size={12} />
        <span>
          {profile.privateOnly
            ? `Private-only is on. ${privateCount} private signals are scored; ${publicCount} public signals, human votes, list prices and specs stay in the mix but do not affect the score. Dimensions with no private evidence are excluded and the remaining dimension weights are renormalised.`
            : 'Only scored benchmarks appear here. Display-only metrics (MMLU-Pro, CWE-Bench, DeepSEC-Bench, CyberGym and the standard monthly bill) are not part of the score. A missing benchmark is never treated as zero.'}
        </span>
      </p>
    </div>
  )
}

function GroupAllocation({
  profile,
  group,
  onChangeGroup,
  onChangeDimension,
  onChange,
  onInspectBenchmark,
  onOpenResolver,
}: {
  profile: Profile
  group: DimensionGroup
  onChangeGroup: (value: number) => void
  onChangeDimension: (id: DimensionId, value: number) => void
  onChange: ProfileSetter
  onInspectBenchmark: (metricId: string) => void
  onOpenResolver: () => void
}) {
  const meta = GROUP_META[group]
  const totals = lensTotals(profile.shares)
  const total = totals.dimensions[group]
  const categoryGap = 100 - totals.groups
  const balanced = Math.abs(total - 100) < 0.001
  const dimensionGap = 100 - total
  return (
    <article className={`allocation-group${balanced ? '' : ' is-unresolved'}`}>
      <header className="allocation-group__head">
        <span className="allocation-group__swatch" style={{ background: meta.color }} />
        <div className="allocation-group__title">
          <h3>{meta.label}</h3>
          <p>{meta.description}</p>
        </div>
        <label className="allocation-group__share">
          <span className="sr-only">Category importance</span>
          <input
            className="share-input__number"
            type="number"
            min={0}
            max={100}
            step={1}
            value={Math.round(profile.shares.groups[group])}
            onChange={(event) =>
              onChangeGroup(event.target.value === '' ? 0 : Number(event.target.value))
            }
          />
          <span aria-hidden="true">%</span>
        </label>
      </header>
      <div className="allocation-group__meter" aria-hidden="true">
        <span
          style={{
            width: `${Math.min(100, Math.max(0, profile.shares.groups[group]))}%`,
            background: meta.color,
          }}
        />
      </div>
      <div className="allocation-group__tools">
        <input
          className="range-input allocation-group__range"
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.min(100, Math.round(profile.shares.groups[group]))}
          style={
            {
              '--range-fill': `${Math.min(100, Math.round(profile.shares.groups[group]))}%`,
            } as CSSProperties
          }
          onChange={(event) => onChangeGroup(Number(event.target.value))}
          aria-label={`${meta.label} category importance slider`}
        />
        <GapAction
          gap={categoryGap}
          current={profile.shares.groups[group]}
          onApply={() => onChangeGroup(profile.shares.groups[group] + categoryGap)}
          scope="category"
        />
      </div>
      <div className="allocation-group__body">
        {GROUP_DIMENSIONS[group].map((id) => (
          <div className="dimension-block" key={id}>
            <ShareRow
              id={id}
              value={profile.shares.dimensions[id]}
              scope={`of ${meta.short.toLowerCase()}`}
              gap={dimensionGap}
              onApplyGap={() =>
                onChangeDimension(id, profile.shares.dimensions[id] + dimensionGap)
              }
              onChange={(value) => onChangeDimension(id, value)}
            />
            <BenchmarkPanel
              dimension={DIMENSION_BY_ID[id]}
              profile={profile}
              onChange={onChange}
              onInspect={onInspectBenchmark}
              onOpenResolver={onOpenResolver}
            />
          </div>
        ))}
      </div>
      <footer className={`allocation-group__total${balanced ? '' : ' is-bad'}`}>
        <span>Parameters total</span>
        <b>{formatPct(total, 0)}</b>
        {!balanced && (
          <em>{total < 100 ? `${100 - total}% remaining` : `${total - 100}% over`}</em>
        )}
      </footer>
    </article>
  )
}

function LensTotal({ profile }: { profile: Profile }) {
  const totals = lensTotals(profile.shares)
  const mixMode = profile.shares.weightMode === 'benchmarks'
  const total = mixMode ? totals.mix ?? 0 : totals.groups
  const balanced = Math.abs(total - 100) < 0.001
  const delta = 100 - total
  return (
    <div className={`lens-total${balanced ? '' : ' is-bad'}`}>
      <span className="lens-total__label">
        {mixMode ? 'Benchmark mix total' : 'Category total'}
      </span>
      <b>{mixMode ? formatMixPct(total) : formatPct(total, 0)}</b>
      <span className="lens-total__note">
        {balanced
          ? mixMode
            ? `${scoredMetricIds().length} benchmarks, 100 points`
            : 'Three categories, 100 points'
          : delta > 0
            ? `${formatMixPct(delta)} remaining`
            : `${formatMixPct(-delta)} over`}
      </span>
    </div>
  )
}

function LensAlert({
  profile,
  open,
  onToggle,
}: {
  profile: Profile
  open: boolean
  onToggle: () => void
}) {
  const issues = lensIssues(profile.shares)
  if (!issues.length) return null
  const points = issues.reduce((sum, issue) => sum + Math.abs(issue.delta), 0)
  const pointsLabel = Number(points.toFixed(1))
  const mixMode = profile.shares.weightMode === 'benchmarks'
  const mixIssues = issues.filter((issue) => issue.scope === 'mix').length
  const groupIssues = issues.filter((issue) => issue.scope === 'groups').length
  const dimensionIssues = issues.filter((issue) => issue.scope === 'dimension').length
  const benchmarkIssues = issues.filter((issue) => issue.scope === 'benchmark').length
  const parts = [
    mixIssues ? `${mixIssues} benchmark mix` : null,
    groupIssues ? `${groupIssues} category total` : null,
    dimensionIssues ? `${dimensionIssues} parameter total${dimensionIssues === 1 ? '' : 's'}` : null,
    benchmarkIssues
      ? `${benchmarkIssues} benchmark total${benchmarkIssues === 1 ? '' : 's'}`
      : null,
  ].filter(Boolean)
  return (
    <div className="lens-alert" role="alert" aria-live="assertive">
      <div className="lens-alert__icon">
        <TriangleAlert size={19} />
      </div>
      <div className="lens-alert__copy">
        <span className="eyebrow">Scores paused</span>
        <strong>
          {mixMode
            ? 'This benchmark mix does not total 100% yet.'
            : 'This lens does not total 100% yet.'}
        </strong>
        <p>
          {parts.join(' · ')}. {pointsLabel} point{pointsLabel === 1 ? '' : 's'} off across{' '}
          {issues.length} total{issues.length === 1 ? '' : 's'}. The board is still using your
          last valid mix. Resolve the totals to continue.
        </p>
      </div>
      <button
        type="button"
        className="button button--dark lens-alert__action"
        onClick={onToggle}
        aria-expanded={open}
      >
        {open ? 'Hide resolver' : 'Fix totals'}
        <ArrowRight size={13} />
      </button>
    </div>
  )
}

function LensResolver({
  profile,
  onChange,
  onClose,
}: {
  profile: Profile
  onChange: (profile: Profile) => void
  onClose: () => void
}) {
  const issues = lensIssues(profile.shares)
  if (!issues.length) return null
  return (
    <div className="lens-resolver" role="group" aria-label="Resolve lens totals">
      <div className="lens-resolver__head">
        <div>
          <strong>Resolve the totals</strong>
          <p>Signal only moves values when you press one of these buttons.</p>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Hide resolver">
          <X size={14} />
        </button>
      </div>
      <div className="lens-resolver__issues">
        {issues.map((issue: LensIssue) => {
          const evenLabel =
            issue.scope === 'mix'
              ? issue.delta > 0
                ? `Distribute ${formatMixPct(issue.delta)} evenly`
                : 'Scale to 100'
              : issue.delta > 0
                ? `Add ${formatPct(issue.delta, 0)} evenly`
                : `Remove ${formatPct(-issue.delta, 0)} proportionally`
          return (
            <div className="lens-resolver__issue" key={`${issue.scope}-${issue.group ?? 'all'}`}>
              <div className="lens-resolver__copy">
                <span>{issue.label}</span>
                <b className={issue.delta > 0 ? 'is-short' : 'is-over'}>
                  {issue.scope === 'mix' ? formatMixPct(issue.total) : formatPct(issue.total, 0)}
                </b>
              </div>
              <div className="lens-resolver__actions">
                <button
                  type="button"
                  className="button button--ghost button--tiny"
                  onClick={() =>
                    onChange(
                      resolveLensIssue(profile, issue, issue.delta > 0 ? 'even' : 'scale'),
                    )
                  }
                  title={
                    issue.delta > 0
                      ? 'Adds the missing points to the other values, leaving the one you edited alone.'
                      : 'Scales this total back to 100 proportionally.'
                  }
                >
                  {evenLabel}
                </button>
                {issue.delta > 0 && (
                  <button
                    type="button"
                    className="button button--ghost button--tiny"
                    onClick={() => onChange(resolveLensIssue(profile, issue, 'scale'))}
                    title="Scales every value in this total to 100 proportionally."
                  >
                    Scale all
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <p className="lens-resolver__note">
        Until every total is 100, the board keeps using the last valid mix. Nothing is
        re-normalised behind your back.
      </p>
    </div>
  )
}

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  description: string
}) {
  return (
    <label className="toggle-row">
      <span className="toggle-copy">
        <span className="toggle-label">{label}</span>
        <span className="toggle-description">{description}</span>
      </span>
      <span className={`switch${checked ? ' is-on' : ''}`}>
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="switch__track">
          <span className="switch__thumb" />
        </span>
      </span>
    </label>
  )
}

function VoiceSelect({
  profile,
  onChange,
}: {
  profile: Profile
  onChange: (voice: VoiceId) => void
}) {
  return (
    <label className="field">
      <span className="field__label">
        Assistant voice
        <span className="field__hint">Sets the style-benchmark mix; editable below</span>
      </span>
      <select
        className="select"
        value={profile.voice}
        onChange={(event) => onChange(event.target.value as VoiceId)}
      >
        {VOICE_OPTIONS.map((voice) => (
          <option key={voice.id} value={voice.id}>
            {voice.name}
          </option>
        ))}
      </select>
      <span className="field__description">
        {VOICE_OPTIONS.find((voice) => voice.id === profile.voice)?.description}
      </span>
    </label>
  )
}

function CoverageSlider({ profile, onChange }: { profile: Profile; onChange: (value: number) => void }) {
  const penalty = Math.round(profile.coveragePenalty)
  const cut = (coverage: number) => (penalty * (1 - coverage)).toFixed(1)
  return (
    <label className="field coverage-field">
      <span className="field__label">
        Missing-data penalty
        <span className="field__hint">{penalty}%</span>
      </span>
      <input
        className="range-input"
        type="range"
        min={0}
        max={30}
        step={1}
        value={profile.coveragePenalty}
        style={{ '--range-fill': `${(profile.coveragePenalty / 30) * 100}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="field__description">
        When a model is missing benchmarks you weighted, Signal removes those weights from its
        dimension score and reduces evidence coverage. The penalty then discounts the raw score. It
        never treats a missing result as zero.
      </span>
      <span className="coverage-explainer">
        <span className="coverage-explainer__formula">
          score = raw − raw × penalty × (1 − coverage)
        </span>
        <span className="coverage-explainer__rows">
          <span>
            <b>{penalty}% penalty</b> · 80% coverage <em>→ {cut(0.8)}% score cut</em>
          </span>
          <span>
            <b>{penalty}% penalty</b> · 50% coverage <em>→ {cut(0.5)}% score cut</em>
          </span>
        </span>
        <span className="coverage-explainer__note">
          0% scores what exists. 30% demands proof before a model can rank highly. Coverage is shown
          on every model receipt.
        </span>
      </span>
    </label>
  )
}

export function ProfileControls({
  profile,
  onChange,
  onOpenStudio,
  onOpenAssistant,
  dense = false,
  onClose,
  initialResolverOpen = false,
  showPresets = true,
  showModeSwitch = true,
}: {
  profile: Profile
  onChange: ProfileSetter
  onOpenStudio?: () => void
  onOpenAssistant?: () => void
  dense?: boolean
  onClose?: () => void
  initialResolverOpen?: boolean
  showPresets?: boolean
  showModeSwitch?: boolean
}) {
  const [group, setGroup] = useState<DimensionGroup>('capability')
  const [resolverOpen, setResolverOpen] = useState(initialResolverOpen)
  const [inspectMetricId, setInspectMetricId] = useState<string | null>(null)
  const preset = profile.preset === 'custom' ? null : getPreset(profile.preset)
  const customized = profileIsCustomized(profile)
  const issues = lensIssues(profile.shares)
  const blocked = issues.length > 0
  const weightMode = profile.shares.weightMode ?? 'hierarchy'
  const mixMode = weightMode === 'benchmarks'

  const change = (next: Profile) => {
    if (!lensIssues(next.shares).length) setResolverOpen(false)
    onChange(next)
  }

  const changeGroup = (groupId: DimensionGroup, value: number) => {
    change(setGroupShare(profile, groupId, value))
  }

  const changeDimension = (id: DimensionId, value: number) => {
    change(setDimensionShare(profile, id, value))
  }

  const changeWeightMode = (mode: WeightMode) => {
    if (blocked) return
    change(switchWeightMode(profile, mode))
  }

  return (
    <div className={`profile-controls${dense ? ' profile-controls--dense' : ''}`}>
      {!dense && (
        <>
          <div className="profile-controls__head">
            <div>
              <span className="eyebrow">Your lens</span>
              <h2>
                {profile.name}
                {customized && <span className="custom-dot" title="Customised profile" />}
              </h2>
            </div>
            {onClose && (
              <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
                <X size={17} />
              </button>
            )}
          </div>
          <p className="profile-controls__intro">
            Set importance in percentages. Categories, parameters and benchmarks must each total
            100. Change one number and the others stay where they are. Expand a parameter to tune
            its benchmarks, or open the studio to set a direct benchmark mix.
          </p>
          <label className="field field--compact">
            <span className="field__label">Preset</span>
            <select
              className="select"
              value={profile.preset}
              onChange={(event) => {
                if (event.target.value === 'custom') return
                const next = applyPreset(event.target.value as Exclude<Profile['preset'], 'custom'>)
                change({ ...next, openOnly: profile.openOnly, privateOnly: profile.privateOnly })
              }}
            >
              {profile.preset === 'custom' && <option value="custom">Custom lens</option>}
              {PROFILE_PRESETS.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name}
                </option>
              ))}
            </select>
            <span className="field__description">
              {preset?.description ?? 'Your own mix. Totals must reach 100 before scores update.'}
            </span>
          </label>
        </>
      )}

      {dense && showPresets && (
        <div className="studio-presets">
          {PROFILE_PRESETS.map((candidate) => {
            const selected = profile.preset === candidate.id
            return (
              <button
                key={candidate.id}
                type="button"
                className={`preset-card${selected ? ' is-selected' : ''}`}
                onClick={() => {
                  const next = applyPreset(candidate.id)
                  change({ ...next, openOnly: profile.openOnly, privateOnly: profile.privateOnly })
                }}
              >
                <span className="preset-card__top">
                  <span className="preset-card__kicker">{candidate.kicker}</span>
                  {selected && <Check size={13} />}
                </span>
                <span className="preset-card__name">{candidate.name}</span>
                <span className="preset-card__description">{candidate.description}</span>
              </button>
            )
          })}
        </div>
      )}

      {!(dense && mixMode) && <LensTotal profile={profile} />}

      {dense && showModeSwitch && (
        <>
          <WeightModeSwitch
            mode={weightMode}
            onChange={changeWeightMode}
            disabled={blocked}
          />
          <span className="weight-mode-switch__hint">
            {mixMode
              ? 'Each benchmark carries a global share. Clear all to start from zero.'
              : 'Switch to Benchmark mix to set a global share for any number of benchmarks.'}
          </span>
        </>
      )}

      <LensAlert
        profile={profile}
        open={resolverOpen}
        onToggle={() => setResolverOpen((open) => !open)}
      />
      {resolverOpen && issues.length > 0 && (
        <LensResolver
          profile={profile}
          onChange={change}
          onClose={() => setResolverOpen(false)}
        />
      )}

      {!dense && mixMode && (
        <DirectMixSummary profile={profile} onOpen={onOpenStudio} />
      )}

      {!dense && !mixMode && (
        <div className="profile-tabs" role="tablist" aria-label="Dimension group">
          {GROUP_ORDER.map((groupId) => (
            <button
              key={groupId}
              type="button"
              role="tab"
              aria-selected={group === groupId}
              className={`profile-tab${group === groupId ? ' is-active' : ''}`}
              onClick={() => setGroup(groupId)}
            >
              {GROUP_META[groupId].short}
              <span>{formatPct(profile.shares.groups[groupId], 0)}</span>
            </button>
          ))}
        </div>
      )}

      {dense ? (
        mixMode ? (
          <BenchmarkMixEditor
            profile={profile}
            onChange={change}
            onInspect={setInspectMetricId}
          />
        ) : (
          <div className="lens-groups">
            {GROUP_ORDER.map((groupId) => (
              <GroupAllocation
                key={groupId}
                profile={profile}
                group={groupId}
                onChangeGroup={(value) => changeGroup(groupId, value)}
                onChangeDimension={changeDimension}
                onChange={change}
                onInspectBenchmark={setInspectMetricId}
                onOpenResolver={() => setResolverOpen(true)}
              />
            ))}
          </div>
        )
      ) : mixMode ? null : (
        <GroupAllocation
          profile={profile}
          group={group}
          onChangeGroup={(value) => changeGroup(group, value)}
          onChangeDimension={changeDimension}
          onChange={change}
          onInspectBenchmark={setInspectMetricId}
          onOpenResolver={() => setResolverOpen(true)}
        />
      )}

      <VoiceSelect
        profile={profile}
        onChange={(voice) => {
          change(setVoice(profile, voice))
        }}
      />

      <CoverageSlider
        profile={profile}
        onChange={(coveragePenalty) =>
          change({ ...profile, coveragePenalty, preset: 'custom', name: 'Custom lens' })
        }
      />

      <Toggle
        checked={profile.openOnly}
        onChange={(openOnly) => onChange({ ...profile, openOnly })}
        label="Open weights only"
        description="Filter the board to downloadable or self-hostable models."
      />

      {(!dense || !mixMode) && (
        <Toggle
          checked={profile.privateOnly}
          onChange={(privateOnly) => {
            onChange({ ...profile, privateOnly })
            trackEvent('filter_private_only', { active: privateOnly, surface: 'lens' })
          }}
          label="Private benchmarks only"
          description="Score only controlled held-out evaluations, provider telemetry and modeled proxies. Public benchmarks, human votes, prices and specs are ignored."
        />
      )}

      <div className="profile-actions">
        {onOpenAssistant && (
          <button
            type="button"
            className="button button--acid button--wide"
            onClick={onOpenAssistant}
            disabled={blocked}
            title={blocked ? 'Resolve the totals before switching to the guided builder.' : undefined}
          >
            <WandSparkles size={15} />
            {blocked ? 'Resolve totals to continue' : 'Start a guided lens'}
          </button>
        )}
        {onOpenStudio && (
          <button
            type="button"
            className="button button--ghost button--wide"
            onClick={onOpenStudio}
            disabled={blocked}
            title={blocked ? 'Resolve the totals before opening the full builder.' : undefined}
          >
            <SlidersHorizontal size={14} />
            Open full builder
          </button>
        )}
      </div>

      <div className="profile-footnote">
        <span>Auto-saved locally. No account.</span>
        <button
          type="button"
          className="text-button"
          onClick={() => {
            const next = profile.preset === 'custom' ? { ...DEFAULT_PROFILE } : applyPreset(profile.preset)
            change({ ...next, openOnly: profile.openOnly, privateOnly: profile.privateOnly })
          }}
        >
          <RotateCcw size={12} />
          Reset
        </button>
      </div>

      {inspectMetricId && (
        <BenchmarkInfo
          metricId={inspectMetricId}
          voice={profile.voice}
          onClose={() => setInspectMetricId(null)}
        />
      )}
    </div>
  )
}

export function ProfileSummary({
  profile,
  onOpen,
  onTogglePrivate,
  showBenchmarkLink = true,
  buttonLabel = 'Tune this lens',
}: {
  profile: Profile
  onOpen: () => void
  onTogglePrivate?: (value: boolean) => void
  showBenchmarkLink?: boolean
  buttonLabel?: string
}) {
  const normalized = scoringWeights(profile)
  const top = [...DIMENSIONS]
    .sort((a, b) => normalized[b.id] - normalized[a.id])
    .slice(0, 3)
  const resolved = lensIsValid(profile.shares)
  const mixMode = profile.shares.weightMode === 'benchmarks'
  const mixTop = mixMode
    ? scoredMetricIds(profile.privateOnly)
        .map((id) => ({ id, value: Math.max(0, profile.shares.benchmarkMix?.[id] ?? 0) }))
        .filter((entry) => entry.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 4)
    : []
  const groups = GROUP_ORDER.map((groupId) => ({
    id: groupId,
    label: GROUP_META[groupId].short,
    value: GROUP_DIMENSIONS[groupId].reduce(
      (sum, dimensionId) => sum + normalized[dimensionId],
      0,
    ),
    color: GROUP_META[groupId].color,
  }))

  return (
    <aside className="lens-cover">
      <div className="lens-cover__head">
        <span className="eyebrow">The lens you are using</span>
        <span className={`lens-cover__status${resolved ? '' : ' is-unresolved'}`}>
          <span className="live-dot" />
          {resolved ? 'Live' : 'Unresolved'}
        </span>
      </div>
      <h2 className="lens-cover__name">{profile.name}</h2>
      {onTogglePrivate && (
        <button
          type="button"
          className={`lens-cover__private-switch${profile.privateOnly ? ' is-on' : ''}`}
          onClick={() => {
            const next = !profile.privateOnly
            onTogglePrivate(next)
            trackEvent('filter_private_only', { active: next, surface: 'lens_card' })
          }}
          aria-pressed={profile.privateOnly}
        >
          <span className="lens-cover__private-switch-copy">
            <Lock size={13} />
            <span>
              <b>Private benchmarks only</b>
              <small>
                {profile.privateOnly
                  ? 'On · public benchmarks, human votes, prices and specs ignored'
                  : 'Off · all evidence included'}
              </small>
            </span>
          </span>
          <span className="lens-cover__switch-track" aria-hidden="true">
            <span />
          </span>
        </button>
      )}
      <p className="lens-cover__copy">
        {profile.privateOnly
          ? 'Only private evidence is scored: controlled held-out suites, provider telemetry and modeled proxies. Public benchmarks, human votes, prices and specs are excluded; dimensions without private evidence drop out and the rest are renormalised.'
          : mixMode
            ? 'Your score is a direct benchmark mix. Category and parameter splits are derived from it.'
            : 'A model’s rank is not fixed. It is a claim about what matters — and this is yours.'}
      </p>
      <div className="lens-cover__groups">
        {groups.map((group) => (
          <div className="lens-group" key={group.id}>
            <div className="lens-group__top">
              <span>{group.label}</span>
              <span>{formatPct(group.value, 0)}</span>
            </div>
            <ScoreBar value={group.value} color={group.color} />
          </div>
        ))}
      </div>
      {!resolved && (
        <p className="lens-cover__alert">
          This lens has unresolved totals. Scores still use your last valid 100% mix. Open the
          builder to fix them.
        </p>
      )}
      <div className="lens-cover__weights">
        {mixMode
          ? mixTop.map((entry, index) => {
              const metric = METRICS[entry.id]
              return (
                <span className="lens-weight" key={entry.id}>
                  <span className="lens-weight__rank">0{index + 1}</span>
                  {metric?.shortLabel ?? entry.id}
                  <span className="lens-weight__value">{formatMixPct(entry.value)}</span>
                </span>
              )
            })
          : top.map((dimension, index) => (
              <span className="lens-weight" key={dimension.id}>
                <span className="lens-weight__rank">0{index + 1}</span>
                {dimension.shortLabel}
                <span className="lens-weight__value">
                  {formatPct(normalized[dimension.id], 0)}
                </span>
              </span>
            ))}
      </div>
      <button type="button" className="button button--dark button--wide" onClick={onOpen}>
        <SlidersHorizontal size={14} />
        {buttonLabel}
      </button>
      {showBenchmarkLink && (
        <a href="/lens?mode=benchmarks" className="lens-cover__benchmark-link">
          <SlidersHorizontal size={12} />
          Weight benchmarks directly
          <ArrowRight size={11} />
        </a>
      )}
      <span className="lens-cover__note">Edited totals update every score once they reach 100%.</span>
    </aside>
  )
}

function StudioStart({
  profile,
  blocked,
  onFix,
  onGuided,
  onPresets,
  onManual,
  onClose,
}: {
  profile: Profile
  blocked: boolean
  onFix: () => void
  onGuided: () => void
  onPresets: () => void
  onManual: () => void
  onClose: () => void
}) {
  return (
    <div className="studio-start">
      {blocked && (
        <div className="studio-start__blocker" role="alert">
          <TriangleAlert size={18} />
          <div>
            <b>Your saved lens has unresolved totals.</b>
            <span>Fix the totals before choosing a path, or discard the edits.</span>
          </div>
          <button type="button" className="button button--dark" onClick={onFix}>
            Fix totals
            <ArrowRight size={13} />
          </button>
        </div>
      )}
      <div className="studio-start__hero">
        <div>
          <span className="eyebrow">Start here</span>
          <h3>Build a lens you can defend.</h3>
          <p>
            Signal does not have one fixed ranking. It ranks models against the priorities you
            choose, then shows the formula, the evidence and the gaps. This takes about a minute.
          </p>
        </div>
        <div className="studio-start__current">
          <span>Current lens</span>
          <b>{profile.name}</b>
          <small>
            Capability {Math.round(profile.shares.groups.capability)}%
            {' · '}Human {Math.round(profile.shares.groups.human)}%
            {' · '}Practical {Math.round(profile.shares.groups.operations)}%
          </small>
          <span className={`studio-start__status${lensIsValid(profile.shares) ? '' : ' is-bad'}`}>
            {lensIsValid(profile.shares) ? 'Live on the board' : 'Scores paused'}
          </span>
        </div>
      </div>

      <div className="studio-start__modes">
        <button
          type="button"
          className="start-mode start-mode--recommended"
          onClick={onGuided}
          disabled={blocked}
        >
          <span className="start-mode__badge">Recommended</span>
          <span className="start-mode__icon">
            <WandSparkles size={22} strokeWidth={1.6} />
          </span>
          <span className="start-mode__name">Guide me</span>
          <span className="start-mode__copy">
            Answer a few quick questions about your work. We build a starting lens and explain
            every choice. You can still edit all of it.
          </span>
          <span className="start-mode__cta">
            Start guided setup
            <ArrowRight size={14} />
          </span>
        </button>
        <button type="button" className="start-mode" onClick={onPresets} disabled={blocked}>
          <span className="start-mode__icon">
            <LayoutGrid size={22} strokeWidth={1.6} />
          </span>
          <span className="start-mode__name">Start from a preset</span>
          <span className="start-mode__copy">
            Pick a proven point of view: Balanced, Ship code, Research desk, Security, Budget or
            No compromise. Then bend it.
          </span>
          <span className="start-mode__cta">
            Browse presets
            <ArrowRight size={14} />
          </span>
        </button>
        <button type="button" className="start-mode" onClick={onManual} disabled={blocked}>
          <span className="start-mode__icon">
            <SlidersHorizontal size={22} strokeWidth={1.6} />
          </span>
          <span className="start-mode__name">Fine-tune manually</span>
          <span className="start-mode__copy">
            Go straight to categories, parameters and benchmark weights — or set a direct
            benchmark mix. Best if you already know what you want to emphasise.
          </span>
          <span className="start-mode__cta">
            Open fine-tune
            <ArrowRight size={14} />
          </span>
        </button>
      </div>

      <div className="studio-start__features">
        <div className="studio-start__section-head">
          <span className="eyebrow">What you can tune</span>
          <p>Everything is adjustable. Nothing is hidden behind a preset.</p>
        </div>
        <div className="start-feature-grid">
          <div className="start-feature">
            <Scale size={16} />
            <b>Category split</b>
            <span>Capability, human signal and practical cost. The three must total 100%.</span>
          </div>
          <div className="start-feature">
            <SlidersHorizontal size={16} />
            <b>Parameters</b>
            <span>Reasoning, code, agents, knowledge, trust, speed and more. Each group totals 100%.</span>
          </div>
          <div className="start-feature">
            <Telescope size={16} />
            <b>Benchmark weights</b>
            <span>
              Open any parameter to emphasise the benchmarks you trust, or switch to Benchmark
              mix to give any number of benchmarks a direct share of the total score.
            </span>
          </div>
          <div className="start-feature">
            <ShieldCheck size={16} />
            <b>Missing-data penalty</b>
            <span>Choose how hard to punish a model that has not been tested on your priorities.</span>
          </div>
          <div className="start-feature">
            <MessageCircle size={16} />
            <b>Assistant voice</b>
            <span>Warm, precise, creative or balanced. It changes the style signal, not the facts.</span>
          </div>
          <div className="start-feature">
            <Lock size={16} />
            <b>Open weights only</b>
            <span>Filter to models you can download, inspect or self-host.</span>
          </div>
        </div>
      </div>

      <div className="studio-start__how">
        <span className="eyebrow">How it works</span>
        <div className="start-how-grid">
          <div>
            <b>01</b>
            <span>Choose a path</span>
            <p>Guided, preset or manual. You can change your mind later.</p>
          </div>
          <div>
            <b>02</b>
            <span>Set the totals</span>
            <p>Categories, parameters and benchmarks each need to reach 100%.</p>
          </div>
          <div>
            <b>03</b>
            <span>Watch the board move</span>
            <p>Scores update only when every total is valid. No silent redistribution.</p>
          </div>
        </div>
      </div>

      <div className="studio-start__beyond">
        <span className="eyebrow">Beyond the lens</span>
        <div className="start-beyond-grid">
          <span>
            <GitCompareArrows size={13} />
            Compare four models side by side
          </span>
          <span>
            <ChartNoAxesCombined size={13} />
            Explore five chart views
          </span>
          <span>
            <Telescope size={13} />
            Open any model receipt
          </span>
          <span>
            <Database size={13} />
            Export the evidence
          </span>
        </div>
      </div>

      <footer className="studio-start__footer">
        <span>Your lens is saved locally. No account, no tracking.</span>
        <button type="button" className="text-button" onClick={onClose}>
          Explore the board first
          <ArrowRight size={12} />
        </button>
      </footer>
    </div>
  )
}

function PresetPicker({
  profile,
  onChange,
  onManual,
  onBack,
}: {
  profile: Profile
  onChange: ProfileSetter
  onManual: () => void
  onBack: () => void
}) {
  return (
    <div className="studio-preset-picker">
      <div className="studio-subhead">
        <button type="button" className="text-button" onClick={onBack}>
          <ArrowRight size={12} className="is-flipped" />
          Back to start
        </button>
        <span>Choose a starting point. Every level stays editable.</span>
      </div>
      <div className="preset-picker-grid">
        {PROFILE_PRESETS.map((candidate) => {
          const selected = profile.preset === candidate.id
          const normalized = normalizeWeights(candidate.weights)
          const top = [...DIMENSIONS]
            .sort((a, b) => normalized[b.id] - normalized[a.id])
            .slice(0, 3)
          return (
            <button
              key={candidate.id}
              type="button"
              className={`preset-choice${selected ? ' is-selected' : ''}`}
              onClick={() => {
                onChange(applyPreset(candidate.id))
                onManual()
              }}
            >
              <span className="preset-choice__top">
                <span className="preset-choice__kicker">{candidate.kicker}</span>
                {selected && <Check size={13} />}
              </span>
              <span className="preset-choice__name">{candidate.name}</span>
              <span className="preset-choice__description">{candidate.description}</span>
              <span className="preset-choice__weights">
                {top.map((dimension) => (
                  <span key={dimension.id}>
                    {dimension.shortLabel} {formatPct(normalized[dimension.id], 0)}
                  </span>
                ))}
              </span>
              <span className="preset-choice__cta">
                Use this preset
                <ArrowRight size={13} />
              </span>
            </button>
          )
        })}
      </div>
      <p className="studio-preset-picker__note">
        Selecting a preset is an explicit reset of the lens. You can then adjust categories,
        parameters and benchmark weights individually. Nothing is locked.
      </p>
    </div>
  )
}

type StudioMode = 'start' | 'guided' | 'presets' | 'manual'

export function ProfileStudio({
  open,
  startIn = 'auto',
  profile,
  onChange,
  onClose,
  onAssistantApply,
}: {
  open: boolean
  startIn?: 'auto' | 'guided'
  profile: Profile
  onChange: ProfileSetter
  onClose: () => void
  onAssistantApply?: () => void
}) {
  const [mode, setMode] = useState<StudioMode>('start')
  const [step, setStep] = useState(0)
  const [guardOpen, setGuardOpen] = useState(false)
  const [resolverRequest, setResolverRequest] = useState(0)
  const [benchmarkMode, setBenchmarkMode] = useState<'recommended' | 'custom'>('recommended')
  const [choices, setChoices] = useState<AssistantChoices>({
    useCases: { build: 100 },
    tradeoff: 'balanced',
    voice: 'precise',
    openOnly: false,
    longContext: false,
  })
  const closeRef = useRef<HTMLButtonElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const guardFixRef = useRef<HTMLButtonElement>(null)
  const wasOpenRef = useRef(false)

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => {
      modalRef.current?.scrollTo({ top: 0, behavior: 'auto' })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [open, mode, step])

  const requestClose = () => {
    if (!lensIsValid(profile.shares)) {
      setGuardOpen(true)
      return
    }
    onClose()
  }

  useEscape(requestClose, open)
  useLockBody(open)

  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false
      return
    }
    if (wasOpenRef.current) return
    wasOpenRef.current = true
    const valid = lensIsValid(profile.shares)
    const savedLens =
      profile.preset !== 'balanced' || profileIsCustomized(profile)
    setMode(!valid ? 'start' : startIn === 'guided' ? 'guided' : savedLens ? 'manual' : 'start')
    setStep(0)
    setGuardOpen(false)
    setResolverRequest(0)
    setBenchmarkMode('recommended')
    const timer = window.setTimeout(() => closeRef.current?.focus(), 30)
    return () => window.clearTimeout(timer)
  }, [open, profile, startIn])

  useEffect(() => {
    if (!guardOpen) return
    const timer = window.setTimeout(() => guardFixRef.current?.focus(), 30)
    return () => window.clearTimeout(timer)
  }, [guardOpen])

  if (!open) return null

  const assistedProfile = buildAssistedProfile(choices)
  const selectedUseCases = ASSISTANT_USE_CASES.filter(
    (useCase) => choices.useCases[useCase.id] != null,
  )
  const useCaseTotal = selectedUseCases.reduce(
    (sum, useCase) => sum + (choices.useCases[useCase.id] ?? 0),
    0,
  )
  const useCaseZero = selectedUseCases.some(
    (useCase) => (choices.useCases[useCase.id] ?? 0) <= 0,
  )
  const useCaseGap = 100 - useCaseTotal
  const useCaseValid =
    selectedUseCases.length > 0 && !useCaseZero && Math.abs(useCaseGap) < 0.001
  const assistedWeights = normalizeWeights(assistedProfile.weights)
  const topAssisted = [...DIMENSIONS]
    .sort((a, b) => assistedWeights[b.id] - assistedWeights[a.id])
    .slice(0, 5)
  const issues = lensIssues(profile.shares)
  const blocked = issues.length > 0
  const mixIssue = issues.find((issue) => issue.scope === 'mix')
  const groupIssue = issues.find((issue) => issue.scope === 'groups')
  const dimensionIssues = issues.filter((issue) => issue.scope === 'dimension')
  const benchmarkIssues = issues.filter((issue) => issue.scope === 'benchmark')

  const applyAssistant = (openManual = false) => {
    if (!useCaseValid || !lensIsValid(assistedProfile.shares)) return
    onChange(assistedProfile)
    onAssistantApply?.()
    if (openManual) {
      setMode('manual')
      setStep(0)
    } else {
      onClose()
    }
  }

  const fixTotals = () => {
    setGuardOpen(false)
    setMode('manual')
    setResolverRequest((current) => current + 1)
  }

  const switchMode = (next: StudioMode) => {
    if (next === mode) return
    if (blocked) return
    setMode(next)
    if (next === 'guided') setStep(0)
  }

  const toggleUseCase = (id: string) => {
    setChoices((current) => {
      const useCases = { ...current.useCases }
      if (Object.prototype.hasOwnProperty.call(useCases, id)) delete useCases[id]
      else useCases[id] = 0
      return { ...current, useCases }
    })
  }

  const setUseCaseWeight = (id: string, value: number) => {
    setChoices((current) => ({
      ...current,
      useCases: {
        ...current.useCases,
        [id]: Math.max(0, Math.min(100, Math.round(value))),
      },
    }))
  }

  const distributeUseCases = () => {
    setChoices((current) => {
      const ids = Object.keys(current.useCases)
      if (!ids.length) return current
      const base = Math.floor(100 / ids.length)
      const remainder = 100 - base * ids.length
      const useCases = { ...current.useCases }
      ids.forEach((id, index) => {
        useCases[id] = base + (index < remainder ? 1 : 0)
      })
      return { ...current, useCases }
    })
  }

  const title =
    mode === 'start'
      ? 'Choose your path.'
      : mode === 'guided'
        ? 'Build your lens.'
        : mode === 'presets'
          ? 'Pick a starting point.'
          : 'Set the terms.'

  return (
    <div className="modal-backdrop" onMouseDown={requestClose}>
      <div
        ref={modalRef}
        className="profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-studio-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="profile-modal__header">
          <div>
            <span className="eyebrow">Profile studio</span>
            <h2 id="profile-studio-title">{title}</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="icon-button"
            onClick={requestClose}
            aria-label="Close profile studio"
          >
            <X size={19} />
          </button>
        </header>

        {mode !== 'start' && (
          <div className="studio-tabs" role="tablist" aria-label="Profile editor">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'guided'}
              className={`studio-tab${mode === 'guided' ? ' is-active' : ''}`}
              onClick={() => switchMode('guided')}
              disabled={blocked && mode !== 'guided'}
            >
              <WandSparkles size={14} />
              Guided setup
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'presets'}
              className={`studio-tab${mode === 'presets' ? ' is-active' : ''}`}
              onClick={() => switchMode('presets')}
              disabled={blocked && mode !== 'presets'}
            >
              <LayoutGrid size={14} />
              Presets
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'manual'}
              className={`studio-tab${mode === 'manual' ? ' is-active' : ''}`}
              onClick={() => switchMode('manual')}
              disabled={blocked && mode !== 'manual'}
            >
              <SlidersHorizontal size={14} />
              Fine-tune
            </button>
            <span className="studio-tabs__note">
              {blocked ? (
                <>
                  <TriangleAlert size={11} /> Resolve totals before switching modes
                </>
              ) : profile.shares.weightMode === 'benchmarks' ? (
                'Benchmark mix must total 100%; category and parameter splits are derived'
              ) : (
                'Categories, parameters and benchmarks must each total 100%'
              )}
            </span>
          </div>
        )}

        {guardOpen &&
          createPortal(
            <div className="lens-guard" role="alertdialog" aria-modal="true" aria-labelledby="lens-guard-title">
            <div className="lens-guard__card">
              <span className="eyebrow">Unresolved lens</span>
              <h3 id="lens-guard-title">This does not add up yet.</h3>
              <p>
                {mixIssue ? (
                  `Benchmark mix totals ${formatMixPct(mixIssue.total)}, ${Number(
                    Math.abs(mixIssue.delta).toFixed(1),
                  )} points ${mixIssue.delta > 0 ? 'short' : 'over'}. `
                ) : (
                  <>
                    {groupIssue
                      ? `Categories total ${formatPct(groupIssue.total, 0)}, ${
                          groupIssue.delta > 0
                            ? `${groupIssue.delta} points short`
                            : `${-groupIssue.delta} points over`
                        }. `
                      : 'Categories total 100%. '}
                    {dimensionIssues.length
                      ? `${dimensionIssues.length} parameter group${
                          dimensionIssues.length === 1 ? '' : 's'
                        } ${dimensionIssues.length === 1 ? 'does' : 'do'} not total 100%. `
                      : 'Every parameter group totals 100%. '}
                    {benchmarkIssues.length
                      ? `${benchmarkIssues.length} benchmark group${
                          benchmarkIssues.length === 1 ? '' : 's'
                        } ${benchmarkIssues.length === 1 ? 'does' : 'do'} not total 100%. `
                      : 'Every benchmark group totals 100%. '}
                  </>
                )}
                The board is using your last valid 100% mix. Fix the totals or discard these edits
                before leaving the studio.
              </p>
              <div className="lens-guard__actions">
                <button
                  ref={guardFixRef}
                  type="button"
                  className="button button--dark"
                  onClick={fixTotals}
                >
                  Fix totals now
                  <ArrowRight size={13} />
                </button>
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => {
                    onChange(discardLensEdits(profile))
                    onClose()
                  }}
                >
                  Discard unresolved edits
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => setGuardOpen(false)}
                >
                  Keep editing
                </button>
              </div>
            </div>
          </div>,
            document.body,
          )}

        {mode === 'start' && (
          <StudioStart
            profile={profile}
            blocked={blocked}
            onFix={fixTotals}
            onGuided={() => switchMode('guided')}
            onPresets={() => switchMode('presets')}
            onManual={() => switchMode('manual')}
            onClose={requestClose}
          />
        )}

        {mode === 'presets' && (
          <PresetPicker
            profile={profile}
            onChange={onChange}
            onManual={() => setMode('manual')}
            onBack={() => setMode('start')}
          />
        )}

        {mode === 'manual' && (
          <div className="studio-manual">
            <div className="studio-manual__intro">
              <span className="eyebrow">Fine-tune every level</span>
              <p>
                Choose Category &amp; parameter to set the group and parameter hierarchy, or
                Benchmark mix to give any number of benchmarks a direct share of the total score.
                Every active total must reach 100%.
              </p>
            </div>
            <ProfileControls
              key={`manual-${resolverRequest}`}
              profile={profile}
              onChange={onChange}
              onOpenAssistant={() => switchMode('guided')}
              dense
              showPresets={false}
              initialResolverOpen={resolverRequest > 0}
            />
            <div className="studio-manual__actions">
              <div className="studio-manual__actions-copy">
                <b>Changes are live.</b>
                <span>
                  Your lens is auto-saved. Use this lens to return to the board; closing the studio
                  keeps the same lens.
                </span>
              </div>
              <div className="studio-manual__actions-buttons">
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => setMode('start')}
                  title="Your current lens stays saved until you apply a new one."
                >
                  Start a new lens
                </button>
                <button
                  type="button"
                  className="button button--acid"
                  onClick={requestClose}
                  disabled={blocked}
                  title={blocked ? 'Resolve the totals before using this lens.' : undefined}
                >
                  <Check size={14} />
                  Use this lens
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === 'guided' && (
          <div className="assistant">
            <div className="assistant-steps" aria-label="Guided setup progress">
              {['What you do', 'Trade-off', 'Benchmarks', 'Voice'].map((label, index) => (
                <button
                  key={label}
                  type="button"
                  className={`assistant-step${step === index ? ' is-active' : ''}${
                    step > index ? ' is-done' : ''
                  }`}
                  onClick={() => setStep(index)}
                >
                  <span className="assistant-step__number">
                    {step > index ? <Check size={12} /> : `0${index + 1}`}
                  </span>
                  {label}
                </button>
              ))}
            </div>

            <div className="assistant-body">
              {step === 0 && (
                <div className="assistant-panel">
                  <div className="assistant-panel__head">
                    <span className="eyebrow">01 / Context</span>
                    <h3>What do you use AI for?</h3>
                    <p>
                      We start with a sensible preset, then explain the benchmark emphasis. Nothing
                      is locked.
                    </p>
                  </div>
                  <div className={`use-case-summary${useCaseValid ? '' : ' is-bad'}`}>
                    <div>
                      <span className="eyebrow">Selected mix</span>
                      <b>
                        {selectedUseCases.length} box{selectedUseCases.length === 1 ? '' : 'es'} ·{' '}
                        {useCaseTotal}%
                      </b>
                    </div>
                    <span className={`use-case-summary__gap${useCaseValid ? '' : ' is-bad'}`}>
                      {selectedUseCases.length === 0
                        ? 'Select at least one'
                        : useCaseZero
                          ? 'Assign every weight'
                          : Math.abs(useCaseGap) < 0.001
                            ? 'Balanced'
                            : useCaseGap > 0
                              ? `${useCaseGap}% remaining`
                              : `${-useCaseGap}% over`}
                    </span>
                    <button type="button" className="text-button" onClick={distributeUseCases}>
                      <Scale size={11} />
                      Distribute evenly
                    </button>
                  </div>
                  {!useCaseValid && (
                    <p className="use-case-warning" role="alert">
                      {selectedUseCases.length === 0
                        ? 'Select at least one use case to build a lens.'
                        : useCaseZero
                          ? 'Every selected box needs a weight above 0%. Set one yourself or use Distribute evenly.'
                          : useCaseGap > 0
                            ? `${useCaseGap}% is unassigned. Give it to a box or use Distribute evenly.`
                            : `${-useCaseGap}% is over. Reduce a box or use Distribute evenly.`}
                    </p>
                  )}
                  <div className="use-case-grid">
                    {ASSISTANT_USE_CASES.map((useCase) => {
                      const Icon = USE_CASE_ICONS[useCase.id] ?? LayoutGrid
                      const selected = choices.useCases[useCase.id] != null
                      const weight = choices.useCases[useCase.id] ?? 0
                      return (
                        <div
                          className={`use-case-card${selected ? ' is-selected' : ''}`}
                          key={useCase.id}
                        >
                          <button
                            type="button"
                            className="use-case-card__select"
                            onClick={() => toggleUseCase(useCase.id)}
                            aria-pressed={selected}
                          >
                            <span className="use-case-card__icon">
                              <Icon size={19} strokeWidth={1.6} />
                            </span>
                            <span>
                              <span className="use-case-card__name">{useCase.label}</span>
                              <span className="use-case-card__description">{useCase.description}</span>
                            </span>
                            <span className="use-case-card__check">
                              {selected && <Check size={12} strokeWidth={2.8} />}
                            </span>
                          </button>
                          {selected && (
                            <div className="use-case-card__weight">
                              <span>Weight</span>
                              <input
                                className="range-input"
                                type="range"
                                min={0}
                                max={100}
                                step={1}
                                value={weight}
                                style={{ '--range-fill': `${weight}%` } as CSSProperties}
                                onChange={(event) => setUseCaseWeight(useCase.id, Number(event.target.value))}
                                aria-label={`${useCase.label} weight slider`}
                              />
                              <GapAction
                                gap={useCaseGap}
                                current={weight}
                                onApply={() => setUseCaseWeight(useCase.id, weight + useCaseGap)}
                                scope="use case"
                              />
                              <span className="share-input">
                                <input
                                  className="share-input__number"
                                  type="number"
                                  min={0}
                                  max={100}
                                  step={1}
                                  value={weight}
                                  onChange={(event) =>
                                    setUseCaseWeight(
                                      useCase.id,
                                      event.target.value === '' ? 0 : Number(event.target.value),
                                    )
                                  }
                                  aria-label={`${useCase.label} weight`}
                                />
                                <span aria-hidden="true">%</span>
                              </span>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="assistant-panel">
                  <div className="assistant-panel__head">
                    <span className="eyebrow">02 / Trade-off</span>
                    <h3>What should it optimise for?</h3>
                    <p>There is no free lunch. Tell us which bill to pick up.</p>
                  </div>
                  <div className="tradeoff-list">
                    {ASSISTANT_TRADEOFFS.map((tradeoff) => {
                      const Icon = TRADEOFF_ICONS[tradeoff.id]
                      const selected = choices.tradeoff === tradeoff.id
                      return (
                        <button
                          type="button"
                          key={tradeoff.id}
                          className={`tradeoff-card${selected ? ' is-selected' : ''}`}
                          onClick={() =>
                            setChoices((current) => ({ ...current, tradeoff: tradeoff.id }))
                          }
                        >
                          <span className="tradeoff-card__icon">
                            <Icon size={18} strokeWidth={1.7} />
                          </span>
                          <span className="tradeoff-card__copy">
                            <span className="tradeoff-card__name">{tradeoff.label}</span>
                            <span className="tradeoff-card__description">{tradeoff.description}</span>
                          </span>
                          <span className={`radio-mark${selected ? ' is-selected' : ''}`}>
                            {selected && <span />}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="assistant-panel">
                  <div className="assistant-panel__head">
                    <span className="eyebrow">03 / Benchmarks</span>
                    <h3>How much say do you want over the evidence?</h3>
                    <p>
                      Flagship benchmarks carry more default weight because they are widely used,
                      high quality and well covered. You can keep that informed default or set every
                      benchmark yourself.
                    </p>
                  </div>
                  <div className="benchmark-strategy">
                    <button
                      type="button"
                      className={`benchmark-strategy__card${benchmarkMode === 'recommended' ? ' is-selected' : ''}`}
                      onClick={() => setBenchmarkMode('recommended')}
                    >
                      <span className="benchmark-strategy__icon">
                        <Sparkles size={19} strokeWidth={1.7} />
                      </span>
                      <span className="benchmark-strategy__copy">
                        <b>Recommended weights</b>
                        <span>
                          Use the default emphasis: flagship suites first, specialists at a lower
                          weight, thin-coverage metrics kept modest.
                        </span>
                      </span>
                      <span className={`radio-mark${benchmarkMode === 'recommended' ? ' is-selected' : ''}`}>
                        {benchmarkMode === 'recommended' && <span />}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`benchmark-strategy__card${benchmarkMode === 'custom' ? ' is-selected' : ''}`}
                      onClick={() => setBenchmarkMode('custom')}
                    >
                      <span className="benchmark-strategy__icon">
                        <SlidersHorizontal size={19} strokeWidth={1.7} />
                      </span>
                      <span className="benchmark-strategy__copy">
                        <b>I’ll tune every benchmark</b>
                        <span>
                          Start from the recommended mix, then open the fine-tune editor with the
                          benchmark panels ready. Nothing is locked.
                        </span>
                      </span>
                      <span className={`radio-mark${benchmarkMode === 'custom' ? ' is-selected' : ''}`}>
                        {benchmarkMode === 'custom' && <span />}
                      </span>
                    </button>
                  </div>
                  <div className="assistant-benchmark-note">
                    <Info size={14} />
                    <p>
                      <b>Why flagship weight matters:</b> a benchmark that is widely accepted, hard
                      to game and well covered deserves more influence than a new or narrow suite.
                      Every weight is still visible and editable in the fine-tune editor.
                    </p>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="assistant-panel assistant-panel--final">
                  <div className="assistant-panel__head">
                    <span className="eyebrow">04 / Voice</span>
                    <h3>How should it sound?</h3>
                    <p>This changes the assistant-style dimension, not the overall quality score.</p>
                  </div>
                  {!useCaseValid && (
                    <p className="use-case-warning" role="alert">
                      Your use-case mix is not valid. Go back to step 1 and make the selected box
                      weights total 100% before applying.
                    </p>
                  )}
                  <div className="voice-grid">
                    {VOICE_OPTIONS.map((voice) => {
                      const selected = choices.voice === voice.id
                      return (
                        <button
                          type="button"
                          key={voice.id}
                          className={`voice-card${selected ? ' is-selected' : ''}`}
                          onClick={() => setChoices((current) => ({ ...current, voice: voice.id }))}
                        >
                          <span className="voice-card__name">{voice.name}</span>
                          <span className="voice-card__description">{voice.description}</span>
                          <span className={`radio-mark${selected ? ' is-selected' : ''}`}>
                            {selected && <span />}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="assistant-constraints">
                    <Toggle
                      checked={choices.openOnly}
                      onChange={(openOnly) => setChoices((current) => ({ ...current, openOnly }))}
                      label="Open weights only"
                      description="Use only models you can download, inspect or self-host."
                    />
                    <Toggle
                      checked={choices.longContext}
                      onChange={(longContext) =>
                        setChoices((current) => ({ ...current, longContext }))
                      }
                      label="Long context matters"
                      description="Give context reach a meaningful minimum weight."
                    />
                  </div>

                  <div className="assistant-preview">
                    <div className="assistant-preview__head">
                      <span className="eyebrow">Your resulting lens</span>
                      <span className="assistant-preview__name">{assistedProfile.name}</span>
                    </div>
                    <div className="assistant-preview__weights">
                      {topAssisted.map((dimension) => (
                        <div className="assistant-weight" key={dimension.id}>
                          <span>{dimension.shortLabel}</span>
                          <ScoreBar value={assistedWeights[dimension.id] * 2} color={dimension.color} />
                          <span>{formatPct(assistedWeights[dimension.id], 0)}</span>
                        </div>
                      ))}
                    </div>
                    <p className="assistant-preview__note">
                      A {Math.round(assistedProfile.coveragePenalty)}% missing-data penalty is
                      applied to gaps. Benchmark weights start from the recommended mix and every
                      choice stays editable.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <footer className="assistant-footer">
              <button
                type="button"
                className="button button--ghost"
                onClick={() => {
                  if (step === 0) switchMode('start')
                  else setStep((current) => current - 1)
                }}
              >
                {step === 0 ? 'Back to start' : 'Back'}
              </button>
              <div className="assistant-footer__right">
                <span className="assistant-footer__progress">Step {step + 1} of 4</span>
                {step < 3 ? (
                  <button
                    type="button"
                    className="button button--dark"
                    onClick={() => setStep((current) => current + 1)}
                    disabled={step === 0 && !useCaseValid}
                    title={
                      step === 0 && !useCaseValid
                        ? 'Make the selected use-case weights total 100% before continuing.'
                        : undefined
                    }
                  >
                    Continue
                    <ArrowRight size={15} />
                  </button>
                ) : benchmarkMode === 'custom' ? (
                  <>
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={() => applyAssistant(false)}
                      disabled={!useCaseValid}
                    >
                      Apply without tuning
                    </button>
                    <button
                      type="button"
                      className="button button--acid"
                      onClick={() => applyAssistant(true)}
                      disabled={!useCaseValid}
                    >
                      <SlidersHorizontal size={15} />
                      Apply &amp; fine-tune
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={() => applyAssistant(true)}
                      disabled={!useCaseValid}
                    >
                      Apply &amp; fine-tune
                    </button>
                    <button
                      type="button"
                      className="button button--acid"
                      onClick={() => applyAssistant(false)}
                      disabled={!useCaseValid || !lensIsValid(assistedProfile.shares)}
                    >
                      <Sparkles size={15} />
                      Apply my lens
                    </button>
                  </>
                )}
              </div>
            </footer>
          </div>
        )}
      </div>
    </div>
  )
}

export function ProfileMiniButton({
  profile,
  onClick,
}: {
  profile: Profile
  onClick: () => void
}) {
  return (
    <button type="button" className="mini-profile-button" onClick={onClick}>
      <Gauge size={14} />
      <span>{profile.name}</span>
      <Lock size={11} />
    </button>
  )
}
