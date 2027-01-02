import { useMemo, useState } from 'react'
import type { ComponentType } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Box,
  ChartNoAxesCombined,
  ChevronsUpDown,
  CircleDollarSign,
  GitCompareArrows,
  Gauge,
  HelpCircle,
  Info,
  Layers,
  Lock,
  Rows2,
  Rows4,
  Scan,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Triangle,
  WandSparkles,
  X,
  Zap,
} from 'lucide-react'
import {
  DIMENSIONS,
  DIMENSION_BY_ID,
  GROUP_META,
  METRICS,
  type DimensionId,
} from '../lib/benchmarks'
import {
  formatContext,
  formatDate,
  formatDuration,
  formatPct,
  formatScore,
  formatUsd,
} from '../lib/format'
import { navigate, usePersistentState } from '../lib/hooks'
import { trackEvent } from '../lib/analytics'
import { SNAPSHOT } from '../lib/models'
import {
  modelAvailability,
  modelTaskClock,
  monthlyCost,
  providerTimeRange,
  providerTimeSpread,
  taskCost,
} from '../lib/operations'
import {
  GROUP_DIMENSIONS,
  GROUP_ORDER,
  PROFILE_PRESETS,
  applyPreset,
  scoringWeights,
  type PresetId,
  type Profile,
} from '../lib/profiles'
import {
  groupContributions,
  type ScoreSet,
  type ScoredModel,
} from '../lib/scoring'
import {
  CapabilityCostMap,
  CapabilityTimeMap,
  HumanSignalGap,
  ProviderLottery,
  RankStabilityChart,
  TernaryChart,
  VolumeChart,
} from '../components/charts'
import {
  CheckMark,
  CreatorGlyph,
  EvidenceBadge,
  ScoreDial,
  WeightChip,
  XIcon,
} from '../components/ui'

type ChartTab = 'volume' | 'ternary' | 'map' | 'time' | 'human' | 'stability' | 'providers'
type SortKey = 'rank' | 'score' | 'human' | 'speed' | 'cost' | 'context'

const CHART_TABS: Array<{
  id: ChartTab
  label: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
}> = [
  { id: 'volume', label: 'Volume field', icon: Box },
  { id: 'ternary', label: 'Smart / cheap / fast', icon: Triangle },
  { id: 'map', label: 'Cost / performance', icon: ChartNoAxesCombined },
  { id: 'time', label: 'Time / performance', icon: Timer },
  { id: 'human', label: 'Human gap', icon: Scan },
  { id: 'stability', label: 'Rank stability', icon: Activity },
  { id: 'providers', label: 'Provider lottery', icon: Zap },
]

const STAGE_PRESET_IDS: PresetId[] = ['balanced', 'ship-code', 'research', 'budget', 'chat']

function contributionTitle(result: ScoredModel): string {
  const groups = groupContributions(result)
  return [
    `Capability ${groups.capability.toFixed(1)}`,
    `Human signal ${groups.human.toFixed(1)}`,
    `Practicality ${groups.operations.toFixed(1)}`,
    `Missing-data penalty -${(result.rawScore - result.score).toFixed(1)}`,
  ].join('\n')
}

function rankMedalClass(rankable: boolean, rank: number): string {
  if (!rankable) return 'rank-number'
  if (rank === 1) return 'rank-number rank-number--first'
  if (rank === 2) return 'rank-number rank-number--second'
  if (rank === 3) return 'rank-number rank-number--third'
  return 'rank-number'
}

function SignalStage({
  scoreSet,
  profile,
  onProfileChange,
  onOpenStudio,
  onOpenAssistant,
  onReplayIntro,
}: {
  scoreSet: ScoreSet
  profile: Profile
  onProfileChange: (profile: Profile) => void
  onOpenStudio: () => void
  onOpenAssistant: () => void
  onReplayIntro: () => void
}) {
  const topThree = scoreSet.results.filter((result) => result.rankable).slice(0, 3)
  const leader = topThree[0]
  const runners = topThree.slice(1, 3)
  const weights = scoringWeights(profile)
  const cap = Math.round(GROUP_DIMENSIONS.capability.reduce((sum, id) => sum + weights[id], 0))
  const hum = Math.round(GROUP_DIMENSIONS.human.reduce((sum, id) => sum + weights[id], 0))
  const ops = Math.round(GROUP_DIMENSIONS.operations.reduce((sum, id) => sum + weights[id], 0))
  const signalCount = Object.keys(METRICS).length
  const stagePresets = STAGE_PRESET_IDS.map((id) =>
    PROFILE_PRESETS.find((preset) => preset.id === id),
  ).filter((preset): preset is (typeof PROFILE_PRESETS)[number] => preset != null)

  const handleStagePreset = (presetId: PresetId) => {
    const next = applyPreset(presetId)
    onProfileChange({ ...next, openOnly: profile.openOnly, privateOnly: profile.privateOnly })
    trackEvent('lens_preset', { preset: presetId, surface: 'opening_stage' })
  }

  const scrollToBoard = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const target = document.getElementById('board')
    target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <section className="signal-stage" aria-labelledby="signal-stage-title">
      <div className="page-shell signal-stage__grid">
        <div className="signal-stage__lead stage-enter stage-enter--1">
          <div className="signal-stage__status">
            <span className="live-dot" aria-hidden="true" />
            <span>
              Snapshot {formatDate(SNAPSHOT.builtAt.slice(0, 10))} · {scoreSet.cohortSize} configs
            </span>
          </div>
          <h1 className="signal-stage__title" id="signal-stage-title">
            Every AI ranking is a lens.
            <br />
            <span className="signal-stage__accent">Aim yours.</span>
          </h1>
          <p className="signal-stage__deck">
            Signal replaces black-box scores with editable weights, source percentiles, and visible
            gaps. Switch a preset on the right and watch the podium re-rank live.
          </p>
          <div className="signal-stage__actions">
            <button type="button" className="button button--dark" onClick={onOpenAssistant}>
              <WandSparkles size={14} aria-hidden="true" />
              Build custom lens
            </button>
            <button type="button" className="button button--ghost" onClick={scrollToBoard}>
              Explore the board
              <ArrowDown size={14} aria-hidden="true" />
            </button>
            <a href="/atlas" className="button button--ghost">
              Benchmark Atlas
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
            <button type="button" className="text-button" onClick={onReplayIntro}>
              <HelpCircle size={13} aria-hidden="true" />
              Walkthrough
            </button>
          </div>
          <div className="signal-stage__kpis" aria-label="Snapshot coverage">
            <div className="signal-stage__kpi">
              <strong>{scoreSet.cohortSize}</strong>
              <span>Configurations</span>
            </div>
            <div className="signal-stage__kpi">
              <strong>{signalCount}</strong>
              <span>Signals</span>
            </div>
            <div className="signal-stage__kpi">
              <strong>{DIMENSIONS.length}</strong>
              <span>Dimensions</span>
            </div>
            <div className="signal-stage__kpi">
              <strong>{SNAPSHOT.sources.length}</strong>
              <span>Sources</span>
            </div>
          </div>
        </div>

        <aside
          className="signal-stage__podium stage-enter stage-enter--2"
          aria-label="Live top three preview"
        >
          <div className="podium-head">
            <div className="podium-head__copy">
              <span className="podium-head__label">Live podium under</span>
              <span className="podium-head__lens">{profile.name}</span>
              <span className="podium-head__split">
                Cap {cap}% · Human {hum}% · Practical {ops}%
              </span>
            </div>
            <button
              type="button"
              className={`board-lens__private${profile.privateOnly ? ' is-on' : ''}`}
              onClick={() => {
                const next = !profile.privateOnly
                onProfileChange({ ...profile, privateOnly: next })
                trackEvent('filter_private_only', { active: next, surface: 'opening_stage' })
              }}
              aria-pressed={profile.privateOnly}
              title="Score only controlled evaluations, provider telemetry, and modeled proxies."
            >
              <Lock size={11} aria-hidden="true" />
              Private only
            </button>
          </div>

          {leader && (() => {
            const groups = groupContributions(leader)
            return (
              <div className="podium-leader">
                <div className="podium-leader__top">
                  <div className="podium-leader__info">
                    <CreatorGlyph creator={leader.model.creator} size="lg" />
                    <div className="podium-leader__meta">
                      <div className="podium-leader__rank-row">
                        <span className="rank-number rank-number--first">01</span>
                        <EvidenceBadge coverage={leader.coverage} />
                      </div>
                      <a className="podium-leader__name" href={`/model/${leader.model.slug}`}>
                        {leader.model.name}
                      </a>
                      <span className="podium-leader__sub">
                        {leader.model.creator.name} · {leader.model.variant ?? 'base'} ·{' '}
                        {formatUsd(taskCost(leader.model))} / task
                      </span>
                    </div>
                  </div>
                  <ScoreDial score={leader.score} size="md" label="Signal" />
                </div>
                <div
                  className="contribution-bar"
                  title={contributionTitle(leader)}
                  aria-hidden="true"
                >
                  <span
                    className="contribution-bar__part contribution-bar__part--capability"
                    style={{ width: `${groups.capability}%` }}
                  />
                  <span
                    className="contribution-bar__part contribution-bar__part--human"
                    style={{ width: `${groups.human}%` }}
                  />
                  <span
                    className="contribution-bar__part contribution-bar__part--operations"
                    style={{ width: `${groups.operations}%` }}
                  />
                </div>
              </div>
            )
          })()}

          <div className="podium-runners">
            {runners.map((runner) => {
              const groups = groupContributions(runner)
              return (
                <div className="podium-runner" key={runner.model.slug}>
                  <span className={rankMedalClass(true, runner.rank)}>
                    {String(runner.rank).padStart(2, '0')}
                  </span>
                  <CreatorGlyph creator={runner.model.creator} size="sm" />
                  <div className="podium-runner__name">
                    <a href={`/model/${runner.model.slug}`}>{runner.model.name}</a>
                    <small>
                      {runner.model.creator.name} · {formatPct(runner.coverage * 100)} evidence
                    </small>
                  </div>
                  <div
                    className="contribution-bar"
                    title={contributionTitle(runner)}
                    aria-hidden="true"
                  >
                    <span
                      className="contribution-bar__part contribution-bar__part--capability"
                      style={{ width: `${groups.capability}%` }}
                    />
                    <span
                      className="contribution-bar__part contribution-bar__part--human"
                      style={{ width: `${groups.human}%` }}
                    />
                    <span
                      className="contribution-bar__part contribution-bar__part--operations"
                      style={{ width: `${groups.operations}%` }}
                    />
                  </div>
                  <span className="podium-runner__score">{formatScore(runner.score)}</span>
                </div>
              )
            })}
          </div>

          <div className="podium-presets" role="group" aria-label="Preview lens presets">
            <span className="podium-presets__label">Try</span>
            {stagePresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`lens-preset-pill${profile.preset === preset.id ? ' is-active' : ''}`}
                aria-pressed={profile.preset === preset.id}
                onClick={() => handleStagePreset(preset.id)}
              >
                {preset.name}
              </button>
            ))}
            <button type="button" className="podium-presets__custom" onClick={onOpenStudio}>
              <SlidersHorizontal size={11} aria-hidden="true" />
              Custom
            </button>
          </div>
        </aside>
      </div>
    </section>
  )
}

function FeatureGuideStrip({
  profile,
  compareCount,
  onProfileChange,
  onOpenAssistant,
}: {
  profile: Profile
  compareCount: number
  onProfileChange: (profile: Profile) => void
  onOpenAssistant: () => void
}) {
  const scoredCount = Object.values(METRICS).filter((m) => m.scored !== false && m.weight > 0).length
  const weights = scoringWeights(profile)
  const cap = Math.round(GROUP_DIMENSIONS.capability.reduce((sum, id) => sum + weights[id], 0))
  const hum = Math.round(GROUP_DIMENSIONS.human.reduce((sum, id) => sum + weights[id], 0))
  const ops = Math.round(GROUP_DIMENSIONS.operations.reduce((sum, id) => sum + weights[id], 0))

  return (
    <section
      className="feature-guide page-shell stage-enter stage-enter--3"
      aria-labelledby="feature-guide-title"
    >
      <div className="feature-guide__head">
        <h2 id="feature-guide-title">Start with what matters to you</h2>
        <p>Four core controls to reshape the board, verify gaps, and defend a choice.</p>
      </div>
      <div className="feature-guide__grid">
        <button type="button" className="guide-card" onClick={onOpenAssistant}>
          <span className="guide-card__top">
            <span className="guide-card__icon" aria-hidden="true">
              <WandSparkles size={16} />
            </span>
            <span className="tiny-tag">
              {cap}/{hum}/{ops}
            </span>
          </span>
          <h3>Custom Lens Studio</h3>
          <p>
            Use the guided builder or manual sliders across 15 dimensions to tune a ranking for your
            exact workload.
          </p>
          <span className="guide-card__cta">
            Open guided builder
            <ArrowRight size={12} aria-hidden="true" />
          </span>
        </button>

        <a className="guide-card" href="/lens?mode=benchmarks">
          <span className="guide-card__top">
            <span className="guide-card__icon guide-card__icon--amber" aria-hidden="true">
              <Layers size={16} />
            </span>
            <span className="tiny-tag">{scoredCount} metrics</span>
          </span>
          <h3>Direct Benchmark Mix</h3>
          <p>
            Skip the hierarchy and assign exact percentage shares straight to individual benchmarks
            like SWE-bench or GPQA.
          </p>
          <span className="guide-card__cta">
            Edit benchmark mix
            <ArrowRight size={12} aria-hidden="true" />
          </span>
        </a>

        <button
          type="button"
          className={`guide-card${profile.privateOnly ? ' is-active' : ''}`}
          aria-pressed={profile.privateOnly}
          onClick={() => {
            const next = !profile.privateOnly
            onProfileChange({ ...profile, privateOnly: next })
            trackEvent('filter_private_only', { active: next, surface: 'feature_guide' })
          }}
        >
          <span className="guide-card__top">
            <span className="guide-card__icon guide-card__icon--violet" aria-hidden="true">
              <Lock size={16} />
            </span>
            <span className={`tiny-tag${profile.privateOnly ? ' tiny-tag--private' : ''}`}>
              {profile.privateOnly ? 'Active · ON' : 'Off · all data'}
            </span>
          </span>
          <h3>Private Benchmarks Only</h3>
          <p>
            Drop public benchmarks, human votes, and list prices. Score strictly held-out tests,
            provider telemetry, and proxies.
          </p>
          <span className="guide-card__cta">
            {profile.privateOnly ? 'Turn off private mode' : 'Enable private mode'}
            <ArrowRight size={12} aria-hidden="true" />
          </span>
        </button>

        <div className="guide-card">
          <span className="guide-card__top">
            <span className="guide-card__icon guide-card__icon--green" aria-hidden="true">
              <GitCompareArrows size={16} />
            </span>
            <span className="tiny-tag">{compareCount} / 4 selected</span>
          </span>
          <h3>Compare &amp; Harnesses</h3>
          <p>
            Put up to four models head to head on radar and benchmarks, or compare coding-agent
            subscriptions and task costs.
          </p>
          <div className="guide-card__multi-links">
            <a className="guide-card__cta" href="/compare">
              Compare
              <ArrowRight size={12} aria-hidden="true" />
            </a>
            <a className="guide-card__cta" href="/harnesses">
              Harnesses
              <ArrowRight size={12} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

function QuickPicks({
  results,
  onCompare,
  compare,
}: {
  results: ScoredModel[]
  onCompare: (slug: string) => void
  compare: string[]
}) {
  if (!results.length) return null
  const top = results[0]
  const human = [...results]
    .filter((result) => result.model.arena)
    .sort(
      (a, b) =>
        (b.model.arena?.overall.rating ?? 0) - (a.model.arena?.overall.rating ?? 0),
    )[0]
  const fastClocks = [...results]
    .map((result) => ({ result, clock: modelTaskClock(result.model) }))
    .filter((entry) => entry.clock != null)
    .sort((a, b) => (a.clock?.total ?? 0) - (b.clock?.total ?? 0))
  const fastest = fastClocks[0]
  const spread = [...results]
    .map((result) => ({ result, spread: providerTimeSpread(result.model) }))
    .filter((entry): entry is { result: ScoredModel; spread: number } => entry.spread != null)
    .sort((a, b) => b.spread - a.spread)[0]
  const spreadRange = spread ? providerTimeRange(spread.result.model) : null

  const cards = [
    {
      label: 'Top of this board',
      icon: Sparkles,
      result: top,
      value: formatScore(top.score),
      detail: `Rank #${top.rank} · ${formatPct(top.coverage * 100)} evidence`,
      accent: true,
    },
    {
      label: 'Human favorite',
      icon: Gauge,
      result: human,
      value: human?.model.arena ? `${Math.round(human.model.arena.overall.rating)}` : '—',
      detail: human?.model.arena
        ? `${human.model.arena.overall.votes.toLocaleString()} Arena votes`
        : 'No human votes',
      accent: false,
    },
    {
      label: 'Shortest task clock',
      icon: Zap,
      result: fastest?.result,
      value: fastest?.clock ? formatDuration(fastest.clock.total) : '—',
      detail: fastest?.clock
        ? fastest.clock.rangeSource === 'single'
          ? 'Standard task, single estimate'
          : `${formatDuration(fastest.clock.low)} to ${formatDuration(fastest.clock.high)} across endpoints`
        : 'No task-time data',
      accent: false,
    },
    {
      label: 'Widest endpoint gap',
      icon: GitCompareArrows,
      result: spread?.result,
      value: spread ? `${spread.spread.toFixed(1)}×` : '—',
      detail:
        spread && spreadRange
          ? `${formatDuration(spreadRange.low)} to ${formatDuration(spreadRange.high)}`
          : 'No provider data',
      accent: false,
    },
  ]

  return (
    <div className="quick-picks">
      {cards.map((card) => {
        const Icon = card.icon
        if (!card.result) {
          return (
            <div className="quick-card is-empty" key={card.label}>
              <span className="quick-card__label">{card.label}</span>
              <span className="quick-card__detail">No model in this view</span>
            </div>
          )
        }
        const selected = compare.includes(card.result.model.slug)
        return (
          <article
            className={`quick-card${card.accent ? ' quick-card--accent' : ''}`}
            key={card.label}
          >
            <div className="quick-card__head">
              <span className="quick-card__label">
                <span className="quick-card__icon" aria-hidden="true">
                  <Icon size={13} strokeWidth={1.8} />
                </span>
                {card.label}
              </span>
              <button
                type="button"
                className={`quick-card__compare${selected ? ' is-selected' : ''}`}
                onClick={() => onCompare(card.result!.model.slug)}
                aria-label={`${selected ? 'Remove' : 'Add'} ${card.result.model.name} ${
                  selected ? 'from' : 'to'
                } comparison`}
                title={selected ? 'Remove from compare' : 'Add to compare'}
              >
                {selected ? <CheckMark checked /> : <GitCompareArrows size={12} />}
              </button>
            </div>
            <a className="quick-card__model" href={`/model/${card.result.model.slug}`}>
              <CreatorGlyph creator={card.result.model.creator} size="sm" />
              <span>{card.result.model.name}</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
            <div className="quick-card__value">{card.value}</div>
            <div className="quick-card__detail">{card.detail}</div>
          </article>
        )
      })}
    </div>
  )
}

function ScoreCell({ result }: { result: ScoredModel }) {
  const groups = groupContributions(result)
  return (
    <div
      className="score-cell"
      title={result.rankable ? contributionTitle(result) : 'Not ranked: coverage below 25%'}
    >
      <div className="score-cell__top">
        <span className="score-cell__number">{result.rankable ? formatScore(result.score) : '—'}</span>
        <span
          className={`score-cell__dot score-cell__dot--${
            result.coverage >= 0.85
              ? 'high'
              : result.coverage >= 0.65
                ? 'good'
                : result.coverage >= 0.45
                  ? 'thin'
                  : 'sparse'
          }`}
          title={`${formatPct(result.coverage * 100)} of your weight has evidence`}
        />
      </div>
      <div className="contribution-bar" aria-hidden="true">
        <span
          className="contribution-bar__part contribution-bar__part--capability"
          style={{ width: `${groups.capability}%` }}
        />
        <span
          className="contribution-bar__part contribution-bar__part--human"
          style={{ width: `${groups.human}%` }}
        />
        <span
          className="contribution-bar__part contribution-bar__part--operations"
          style={{ width: `${groups.operations}%` }}
        />
      </div>
    </div>
  )
}

function InlineLensStrip({
  profile,
  onChange,
  onOpen,
}: {
  profile: Profile
  onChange: (profile: Profile) => void
  onOpen: () => void
}) {
  const weights = scoringWeights(profile)
  const groupTotals = GROUP_ORDER.map((id) => ({
    id,
    label: GROUP_META[id].short,
    value: GROUP_DIMENSIONS[id].reduce((sum, dimId) => sum + weights[dimId], 0),
  }))
  const cap = groupTotals[0].value
  const hum = groupTotals[1].value
  const ops = groupTotals[2].value

  const handlePreset = (presetId: PresetId) => {
    const next = applyPreset(presetId)
    onChange({ ...next, openOnly: profile.openOnly, privateOnly: profile.privateOnly })
    trackEvent('lens_preset', { preset: presetId, surface: 'inline_strip' })
  }

  return (
    <div className="lens-strip" role="region" aria-label="Active lens controls">
      <div className="lens-strip__row">
        <div className="lens-strip__presets" role="group" aria-label="Lens presets">
          <span className="lens-strip__preset-label">Lens</span>
          {PROFILE_PRESETS.map((preset) => {
            const active = profile.preset === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                className={`lens-preset-pill${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => handlePreset(preset.id)}
                title={preset.description}
              >
                {preset.name}
              </button>
            )
          })}
        </div>
        <div className="lens-strip__controls">
          <button
            type="button"
            className={`board-lens__private${profile.privateOnly ? ' is-on' : ''}`}
            onClick={() => {
              const next = !profile.privateOnly
              onChange({ ...profile, privateOnly: next })
              trackEvent('filter_private_only', { active: next, surface: 'inline_strip' })
            }}
            aria-pressed={profile.privateOnly}
            title="Score only controlled held-out evaluations, provider telemetry and modeled proxies."
          >
            <Lock size={11} aria-hidden="true" />
            Private only
          </button>
        </div>
      </div>

      <div className="lens-strip__row">
        <div className="lens-strip__mix">
          <div className="lens-strip__bar" aria-hidden="true">
            <span className="lens-strip__bar-cap" style={{ width: `${cap}%` }} />
            <span className="lens-strip__bar-hum" style={{ width: `${hum}%` }} />
            <span className="lens-strip__bar-ops" style={{ width: `${ops}%` }} />
          </div>
          <div className="lens-strip__legend">
            <span>
              <i style={{ background: 'var(--pillar-capability)' }} aria-hidden="true" />
              Capability <b>{Math.round(cap)}%</b>
            </span>
            <span>
              <i style={{ background: 'var(--pillar-human)' }} aria-hidden="true" />
              Human <b>{Math.round(hum)}%</b>
            </span>
            <span>
              <i style={{ background: 'var(--pillar-ops)' }} aria-hidden="true" />
              Practical <b>{Math.round(ops)}%</b>
            </span>
          </div>
        </div>
        <div className="lens-strip__actions">
          <button type="button" className="text-button" onClick={onOpen}>
            <SlidersHorizontal size={12} aria-hidden="true" />
            Tune weights
          </button>
          <a className="text-link" href="/lens?mode=benchmarks">
            Benchmark mix
          </a>
        </div>
      </div>
    </div>
  )
}

function SortHeader({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
  info,
  className,
}: {
  label: string
  sortKey: SortKey
  activeKey: SortKey
  direction: 'asc' | 'desc'
  onSort: (key: SortKey) => void
  info?: string
  className?: string
}) {
  const active = activeKey === sortKey
  return (
    <th
      className={className}
      scope="col"
      aria-sort={active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        className={`sort-header${active ? ' is-active' : ''}`}
        onClick={() => onSort(sortKey)}
      >
        <span>{label}</span>
        {info && (
          <span className="sort-header__info" title={info}>
            <Info size={11} aria-hidden="true" />
          </span>
        )}
        <span className="sort-header__icon" aria-hidden="true">
          {active ? (
            direction === 'asc' ? (
              <ArrowUp size={11} />
            ) : (
              <ArrowDown size={11} />
            )
          ) : (
            <ChevronsUpDown size={11} />
          )}
        </span>
      </button>
    </th>
  )
}

function AlternateBoards({ scoreSet }: { scoreSet: ScoreSet }) {
  const boards = useMemo(() => {
    const results = scoreSet.results
    const costOf = (result: ScoredModel) => taskCost(result.model) ?? 0

    const makeRows = (
      items: ScoredModel[],
      labelValue: (result: ScoredModel) => string,
      numeric: (result: ScoredModel) => number,
      invert = false,
    ) => {
      const top = items.slice(0, 5)
      const vals = top.map(numeric)
      const max = Math.max(...vals, 0.0001)
      const min = Math.min(...vals, 0)
      return top.map((result, idx) => {
        const raw = vals[idx]
        const pct = invert
          ? raw > 0
            ? Math.max(25, Math.min(100, (min / raw) * 100))
            : 25
          : Math.max(25, Math.min(100, (raw / max) * 100))
        return {
          slug: result.model.slug,
          name: result.model.name,
          value: labelValue(result),
          pct,
        }
      })
    }

    const byScore = [...results].sort((a, b) => b.score - a.score)
    const byValue = [...results]
      .filter((result) => costOf(result) > 0)
      .sort((a, b) => b.score / costOf(b) - a.score / costOf(a))
    const bySpeed = results
      .map((result) => ({ result, clock: modelTaskClock(result.model) }))
      .filter((entry) => entry.clock != null)
      .sort((a, b) => (a.clock?.total ?? Infinity) - (b.clock?.total ?? Infinity))
    const byCost = [...results]
      .filter((result) => costOf(result) > 0)
      .sort((a, b) => costOf(a) - costOf(b))
    const byHuman = [...results]
      .filter((result) => result.model.arena)
      .sort(
        (a, b) =>
          (b.model.arena?.overall.rating ?? 0) - (a.model.arena?.overall.rating ?? 0),
      )
    const byOpen = [...results]
      .filter((result) => result.model.isOpenWeights)
      .sort((a, b) => b.score - a.score)

    return [
      {
        id: 'overall',
        label: 'All-round',
        metric: 'Signal score',
        note: 'Best overall under your current lens, after the missing-data penalty.',
        rows: makeRows(byScore, (r) => formatScore(r.score), (r) => r.score),
      },
      {
        id: 'value',
        label: 'Best value',
        metric: 'Signal points per $',
        note: 'Signal score divided by modelled cost per task.',
        rows: makeRows(
          byValue,
          (r) => `${Math.round(r.score / costOf(r))} pts/$`,
          (r) => r.score / costOf(r),
        ),
      },
      {
        id: 'fastest',
        label: 'Fastest',
        metric: 'Task clock',
        note: 'Shortest modelled wall-clock time for the Signal standard task.',
        rows: makeRows(
          bySpeed.map((entry) => entry.result),
          (r) => formatDuration(modelTaskClock(r.model)?.total ?? 0),
          (r) => modelTaskClock(r.model)?.total ?? 0,
          true,
        ),
      },
      {
        id: 'cheapest',
        label: 'Cheapest',
        metric: 'Cost per task',
        note: 'Lowest modelled task cost at API list prices.',
        rows: makeRows(byCost, (r) => formatUsd(costOf(r)), (r) => costOf(r), true),
      },
      {
        id: 'human',
        label: 'Human-rated',
        metric: 'Arena rating',
        note: 'Blind human preference votes. Unrated is not zero.',
        rows: makeRows(
          byHuman,
          (r) => `${Math.round(r.model.arena?.overall.rating ?? 0)}`,
          (r) => r.model.arena?.overall.rating ?? 0,
        ),
      },
      {
        id: 'open',
        label: 'Open weights',
        metric: 'Signal score',
        note: 'Top downloadable models scored under your current lens.',
        rows: makeRows(byOpen, (r) => formatScore(r.score), (r) => r.score),
      },
    ]
  }, [scoreSet])

  const [activeBoard, setActiveBoard] = useState('overall')
  const active = boards.find((board) => board.id === activeBoard) ?? boards[0]

  return (
    <section className="alternate-boards page-shell" aria-labelledby="alternate-boards-title">
      <div className="alternate-boards__head">
        <h2 id="alternate-boards-title">Alternate rankings</h2>
        <p>
          Same {scoreSet.cohortSize} configurations and evidence, sorted to answer a different question.
        </p>
      </div>
      <div className="alternate-boards__panel">
        <div className="alternate-boards__tabs" role="tablist" aria-label="Alternate leaderboards">
          {boards.map((board) => (
            <button
              key={board.id}
              type="button"
              role="tab"
              aria-selected={active.id === board.id}
              className={`alternate-board-tab${active.id === board.id ? ' is-active' : ''}`}
              onClick={() => {
                setActiveBoard(board.id)
                trackEvent('alternate_board', { board: board.id })
              }}
            >
              {board.label}
            </button>
          ))}
        </div>
        <article className="mini-board">
          <div className="mini-board__head">
            <h3>{active.label}</h3>
            <span className="mini-board__metric">
              {active.metric} · top 5 of {scoreSet.cohortSize}
            </span>
          </div>
          <ol>
            {active.rows.map((row, index) => (
              <li key={row.slug}>
                <span className={rankMedalClass(true, index + 1)}>
                  {String(index + 1).padStart(2, '0')}
                </span>
                <a href={`/model/${row.slug}`}>{row.name}</a>
                <span className="mini-board__bar" aria-hidden="true">
                  <span
                    className="mini-board__bar-fill"
                    style={{
                      width: `${row.pct}%`,
                      background: index === 0 ? 'var(--gold)' : 'var(--accent)',
                    }}
                  />
                </span>
                <b>{row.value}</b>
              </li>
            ))}
          </ol>
          <p>{active.note}</p>
        </article>
      </div>
    </section>
  )
}

function FoundersSection() {
  return (
    <section className="founders-section page-shell" aria-labelledby="founders-title">
      <a
        className="founder-card"
        href="https://x.com/KlockSmith009"
        target="_blank"
        rel="me noopener noreferrer"
        onClick={() => trackEvent('founder_x_click', { handle: 'KlockSmith009' })}
      >
        <div className="founder-card__info">
          <span className="founder-card__name" id="founders-title">
            Built by AI_Luffy
          </span>
          <span className="founder-card__handle">
            <XIcon size={12} />
            @KlockSmith009
          </span>
        </div>
        <span className="founder-card__copy">
          Independent project covering the lens, cohort data, scoring engine, and interface.
        </span>
        <span className="founder-card__cta">
          Follow on X
          <ArrowUpRight size={13} aria-hidden="true" />
        </span>
      </a>
    </section>
  )
}

export function Leaderboard({
  scoreSet,
  profile,
  onProfileChange,
  compare,
  onToggleCompare,
  onOpenStudio,
  onOpenAssistant,
  onReplayIntro,
}: {
  scoreSet: ScoreSet
  profile: Profile
  onProfileChange: (profile: Profile) => void
  compare: string[]
  onToggleCompare: (slug: string) => void
  onOpenStudio: () => void
  onOpenAssistant: () => void
  onReplayIntro: () => void
}) {
  const [query, setQuery] = useState('')
  const [creator, setCreator] = usePersistentState<string>(
    'signal:board-creator:v1',
    'all',
    (v): v is string => typeof v === 'string',
  )
  const [humanOnly, setHumanOnly] = usePersistentState<boolean>(
    'signal:board-human:v1',
    false,
    (v): v is boolean => typeof v === 'boolean',
  )
  const [strongOnly, setStrongOnly] = usePersistentState<boolean>(
    'signal:board-strong:v1',
    false,
    (v): v is boolean => typeof v === 'boolean',
  )
  const [chartTab, setChartTab] = usePersistentState<ChartTab>(
    'signal:board-chart:v1',
    'volume',
    (v): v is ChartTab =>
      v === 'volume' ||
      v === 'ternary' ||
      v === 'map' ||
      v === 'time' ||
      v === 'human' ||
      v === 'stability' ||
      v === 'providers',
  )
  const [sortKey, setSortKey] = usePersistentState<SortKey>(
    'signal:board-sort-key:v1',
    'rank',
    (v): v is SortKey =>
      v === 'rank' ||
      v === 'score' ||
      v === 'human' ||
      v === 'speed' ||
      v === 'cost' ||
      v === 'context',
  )
  const [sortDir, setSortDir] = usePersistentState<'asc' | 'desc'>(
    'signal:board-sort-dir:v1',
    'asc',
    (v): v is 'asc' | 'desc' => v === 'asc' || v === 'desc',
  )
  const [density, setDensity] = usePersistentState<'comfortable' | 'compact'>(
    'signal:density:v1',
    'comfortable',
    (value): value is 'comfortable' | 'compact' =>
      value === 'comfortable' || value === 'compact',
  )

  const creators = useMemo(
    () =>
      Array.from(
        new Map(scoreSet.results.map((result) => [result.model.creator.slug, result.model.creator])).values(),
      ).sort((a, b) => a.name.localeCompare(b.name)),
    [scoreSet],
  )

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return scoreSet.results.filter((result) => {
      const model = result.model
      if (profile.openOnly && !model.isOpenWeights) return false
      if (creator !== 'all' && model.creator.slug !== creator) return false
      if (humanOnly && !model.arena) return false
      if (strongOnly && result.coverage < 0.65) return false
      if (!needle) return true
      const haystack = [
        model.name,
        model.fullName,
        model.creator.name,
        model.license,
        model.variant ?? '',
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [scoreSet, profile.openOnly, creator, humanOnly, strongOnly, query])

  const sortedVisible = useMemo(() => {
    const list = [...visible]
    const direction = sortDir === 'asc' ? 1 : -1
    const value = (result: ScoredModel): number | null => {
      switch (sortKey) {
        case 'score':
          return result.score
        case 'human':
          return result.model.arena?.overall.rating ?? null
        case 'speed':
          return modelTaskClock(result.model)?.total ?? null
        case 'cost':
          return taskCost(result.model) ?? null
        case 'context':
          return result.model.contextWindow ?? null
        default:
          return result.rank
      }
    }
    list.sort((a, b) => {
      const av = value(a)
      const bv = value(b)
      if (av == null && bv == null) return a.model.name.localeCompare(b.model.name)
      if (av == null) return 1
      if (bv == null) return -1
      if (Math.abs(av - bv) > 0.0001) return (av - bv) * direction
      return a.rank - b.rank
    })
    return list
  }, [visible, sortKey, sortDir])

  const changeSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setSortDir(key === 'speed' || key === 'cost' || key === 'rank' ? 'asc' : 'desc')
  }

  const activeFilters =
    profile.openOnly || humanOnly || strongOnly || creator !== 'all' || query.trim().length > 0

  const clearFilters = () => {
    setQuery('')
    setCreator('all')
    setHumanOnly(false)
    setStrongOnly(false)
    if (profile.openOnly) onProfileChange({ ...profile, openOnly: false })
  }

  const weightedTop = useMemo(
    () =>
      [...scoreSet.results]
        .sort((a, b) => (b.model.arena?.overall.rating ?? 0) - (a.model.arena?.overall.rating ?? 0))
        .slice(0, 5),
    [scoreSet],
  )

  const spreadLeader = useMemo(
    () =>
      [...scoreSet.results]
        .map((result) => ({ result, spread: providerTimeSpread(result.model) }))
        .filter((entry): entry is { result: ScoredModel; spread: number } => entry.spread != null)
        .sort((a, b) => b.spread - a.spread)[0],
    [scoreSet],
  )

  const chartMeta = useMemo(() => {
    switch (chartTab) {
      case 'ternary':
        return {
          label: 'Ternary map',
          title: 'Smart, cheap or fast?',
          copy:
            'A ternary plot of capability under your lens, cost efficiency, and task time. Move the weights to shift what the triangle rewards.',
          notes: [
            'Top = Smart, bottom-left = Cheap, bottom-right = Fast.',
            'Dot size = capability; hollow rings are open weights.',
            'Lines connect models from the same creator.',
          ],
        }
      case 'volume':
        return {
          label: 'Volume field',
          title: 'Capability, cost, and speed in 3D',
          copy:
            'Capability under your lens, cost efficiency, and task time. Volume weights decide how strongly each axis shapes the block.',
          notes: [
            'Capability uses your capability-group score under the current lens.',
            'Cost and time are cohort percentiles; shorter task time scores higher.',
            'Volume weights affect only this chart, not the leaderboard score.',
          ],
        }
      case 'map':
        return {
          label: 'Cost frontier',
          title: 'Better vs cheaper per task',
          copy:
            'Capability against cost per task on a linear dollar scale. The dotted edge marks the efficient frontier where no model is both cheaper and stronger.',
          notes: [
            'Bubble size reflects context reach; hollow dots are open weights.',
            'Costs are modelled task costs sourced from MyPriors.',
            'Linear dollar spacing shows true cost multiples at a glance.',
          ],
        }
      case 'time':
        return {
          label: 'Time frontier',
          title: 'Better vs faster per task',
          copy:
            'Capability against modelled task time on a log scale. Models above the dotted edge define the speed-quality frontier.',
          notes: [
            'Task time models the Signal standard task, not live queue load.',
            'Bubble size reflects context reach; hollow dots are open weights.',
            'Provider spread can shift real wall-clock latency significantly.',
          ],
        }
      case 'human':
        return {
          label: 'Taste gap',
          title: 'Benchmarks vs human votes',
          copy:
            'Benchmark percentile horizontally, blind Arena preference vertically. Distance from the diagonal reveals disagreement.',
          notes: [
            'Above diagonal: humans prefer it more than benchmarks predict.',
            'Below diagonal: stronger on evals than in blind votes.',
            'Only models with a matched Arena entry appear; unrated is omitted.',
          ],
        }
      case 'stability':
        return {
          label: 'Rank stability',
          title: 'How fragile is this ordering?',
          copy:
            'Perturbs your weights 120 times and plots the 10th to 90th percentile rank range for each leader.',
          notes: [
            'Short band means the rank holds up under weight changes.',
            'Long band indicates a close call among neighboring models.',
            'Models weight sensitivity, not benchmark measurement noise.',
          ],
        }
      case 'providers':
        return {
          label: 'Provider lottery',
          title: 'Endpoint spread across hosts',
          copy:
            'Open-weight models run at widely varying task clocks and costs depending on the inference provider.',
          notes: [
            spreadLeader
              ? `${spreadLeader.result.model.name} spans ${spreadLeader.spread.toFixed(1)}× from fastest to slowest endpoint.`
              : 'No provider spread is measurable in this view.',
            'Each dot represents one measured endpoint.',
            'Latency is a provider choice as much as a model choice.',
          ],
        }
    }
  }, [chartTab, spreadLeader])

  const activeChart =
    chartTab === 'volume' ? (
      <VolumeChart results={visible} profile={profile} />
    ) : chartTab === 'ternary' ? (
      <TernaryChart results={visible} profile={profile} />
    ) : chartTab === 'map' ? (
      <CapabilityCostMap results={visible} />
    ) : chartTab === 'time' ? (
      <CapabilityTimeMap results={visible} />
    ) : chartTab === 'human' ? (
      <HumanSignalGap results={visible} />
    ) : chartTab === 'stability' ? (
      <RankStabilityChart scoreSet={scoreSet} limit={12} />
    ) : (
      <ProviderLottery results={visible} />
    )

  const compareResults = compare
    .map((slug) => scoreSet.bySlug[slug])
    .filter(Boolean)

  return (
    <>
      <SignalStage
        scoreSet={scoreSet}
        profile={profile}
        onProfileChange={onProfileChange}
        onOpenStudio={onOpenStudio}
        onOpenAssistant={onOpenAssistant}
        onReplayIntro={onReplayIntro}
      />

      <FeatureGuideStrip
        profile={profile}
        compareCount={compareResults.length}
        onProfileChange={onProfileChange}
        onOpenAssistant={onOpenAssistant}
      />

      <section className="page-shell" id="board" aria-labelledby="board-title">
        <header className="board-topbar">
          <div className="board-topbar__copy">
            <h2 id="board-title" tabIndex={-1}>
              Full cohort ranking
            </h2>
            <div className="board-topbar__meta">
              <span>
                Click any model name to open its full score receipt, benchmark ledger, and provider
                endpoints.
              </span>
            </div>
          </div>
          <div className="board-topbar__actions">
            {compareResults.length > 0 && (
              <button
                type="button"
                className="button button--ghost"
                onClick={() =>
                  navigate({
                    name: 'compare',
                    slugs: compareResults.map((result) => result.model.slug),
                  })
                }
              >
                <GitCompareArrows size={14} aria-hidden="true" />
                Compare {compareResults.length}
                <span className="compare-tray-button__faces" aria-hidden="true">
                  {compareResults.map((result) => (
                    <span
                      key={result.model.slug}
                      style={{ background: result.model.creator.color }}
                    />
                  ))}
                </span>
              </button>
            )}
            <button type="button" className="button button--dark" onClick={() => onOpenStudio()}>
              <SlidersHorizontal size={14} aria-hidden="true" />
              Customize lens
            </button>
          </div>
        </header>

        <InlineLensStrip
          profile={profile}
          onChange={onProfileChange}
          onOpen={() => onOpenStudio()}
        />

        <div className="table-panel">
          <div className="board-filters">
            <div className="filter-search">
              <Search size={14} strokeWidth={1.8} aria-hidden="true" />
              <input
                type="search"
                placeholder="Search models, labs or licenses…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onBlur={() => {
                  if (query.trim()) {
                    trackEvent('search_used', { length: query.trim().length })
                  }
                }}
                aria-label="Search models"
              />
              {query && (
                <button
                  type="button"
                  className="filter-search__clear"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>
            <label className="filter-select">
              <span>Lab</span>
              <select value={creator} onChange={(event) => setCreator(event.target.value)}>
                <option value="all">All labs</option>
                {creators.map((candidate) => (
                  <option key={candidate.slug} value={candidate.slug}>
                    {candidate.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="filter-chips">
              <button
                type="button"
                className={`filter-chip${profile.openOnly ? ' is-active' : ''}`}
                onClick={() => {
                  const next = !profile.openOnly
                  onProfileChange({ ...profile, openOnly: next })
                  trackEvent('filter_open_weights', { active: next })
                }}
                aria-pressed={profile.openOnly}
              >
                Open weights
              </button>
              <button
                type="button"
                className={`filter-chip${humanOnly ? ' is-active' : ''}`}
                onClick={() => {
                  const next = !humanOnly
                  setHumanOnly(next)
                  trackEvent('filter_human_rated', { active: next })
                }}
                aria-pressed={humanOnly}
              >
                Human-rated
              </button>
              <button
                type="button"
                className={`filter-chip${strongOnly ? ' is-active' : ''}`}
                onClick={() => {
                  const next = !strongOnly
                  setStrongOnly(next)
                  trackEvent('filter_strong_evidence', { active: next })
                }}
                aria-pressed={strongOnly}
              >
                Strong evidence
              </button>
              {activeFilters && (
                <button type="button" className="filter-clear" onClick={clearFilters}>
                  Clear
                </button>
              )}
            </div>
            <div className="density-toggle" role="group" aria-label="Table density">
              <button
                type="button"
                className={density === 'comfortable' ? 'is-active' : ''}
                onClick={() => setDensity('comfortable')}
                aria-pressed={density === 'comfortable'}
                title="Comfortable rows"
              >
                <Rows2 size={13} aria-hidden="true" />
                <span className="sr-only">Comfortable rows</span>
              </button>
              <button
                type="button"
                className={density === 'compact' ? 'is-active' : ''}
                onClick={() => setDensity('compact')}
                aria-pressed={density === 'compact'}
                title="Compact rows"
              >
                <Rows4 size={13} aria-hidden="true" />
                <span className="sr-only">Compact rows</span>
              </button>
            </div>
            <span className="filter-count">
              {visible.length} / {scoreSet.cohortSize} shown
            </span>
          </div>

          <div className="table-scroll">
            <table
              className={`leaderboard-table${
                density === 'compact' ? ' leaderboard-table--compact' : ''
              }`}
            >
              <thead>
                <tr>
                  <SortHeader
                    className="col-rank"
                    label="Rank"
                    sortKey="rank"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={changeSort}
                  />
                  <th className="col-model" scope="col">
                    Model
                  </th>
                  <SortHeader
                    className="col-score"
                    label="Signal"
                    sortKey="score"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={changeSort}
                    info="Your weighted score, after missing-data penalty"
                  />
                  <SortHeader
                    className="col-arena"
                    label="Human"
                    sortKey="human"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={changeSort}
                    info="LMArena overall rating. A vote, not a controlled test."
                  />
                  <SortHeader
                    className="col-speed"
                    label="Task time"
                    sortKey="speed"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={changeSort}
                    info="Modelled wall-clock time for the Signal standard task. Lower is better."
                  />
                  <SortHeader
                    className="col-cost"
                    label="$ / task"
                    sortKey="cost"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={changeSort}
                    info="Modelled cost for the Artificial Analysis task set."
                  />
                  <SortHeader
                    className="col-context"
                    label="Context"
                    sortKey="context"
                    activeKey={sortKey}
                    direction={sortDir}
                    onSort={changeSort}
                  />
                  <th className="col-compare" scope="col">
                    <span className="sr-only">Compare</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedVisible.map((result) => {
                  const model = result.model
                  const clock = modelTaskClock(model)
                  const spread = providerTimeSpread(model)
                  const monthly = monthlyCost(model)
                  const availability = modelAvailability(model)
                  const inCompare = compare.includes(model.slug)
                  const compareDisabled = compare.length >= 4 && !inCompare
                  return (
                    <tr
                      key={model.slug}
                      className={result.rankable && result.rank <= 3 ? 'is-podium' : undefined}
                    >
                      <td className="col-rank">
                        <span className={rankMedalClass(result.rankable, result.rank)}>
                          {result.rankable ? String(result.rank).padStart(2, '0') : '—'}
                        </span>
                      </td>
                      <td className="col-model">
                        <div className="model-cell">
                          <CreatorGlyph creator={model.creator} />
                          <div className="model-cell__copy">
                            <div className="model-cell__topline">
                              <a className="model-cell__name" href={`/model/${model.slug}`}>
                                {model.name}
                              </a>
                              {model.isOpenWeights && <span className="tiny-tag">open</span>}
                            </div>
                            <div className="model-cell__meta">
                              <span>{model.creator.name}</span>
                              <span>·</span>
                              <span>{model.variant ?? 'base'}</span>
                              {model.providers && (
                                <>
                                  <span>·</span>
                                  <span className="model-cell__providers">
                                    {model.providers.length} endpoints
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="model-cell__mobile-stats">
                              {model.arena
                                ? `Human ${Math.round(model.arena.overall.rating)}`
                                : 'No human votes'}
                              {' · '}
                              {clock ? formatDuration(clock.total) : 'no clock'}
                              {' · '}
                              {formatUsd(taskCost(model))}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="col-score">
                        <ScoreCell result={result} />
                      </td>
                      <td className="col-arena">
                        {model.arena ? (
                          <div className="human-cell">
                            <span>{Math.round(model.arena.overall.rating)}</span>
                            <span className="human-cell__votes">
                              {model.arena.overall.votes >= 1000
                                ? `${(model.arena.overall.votes / 1000).toFixed(1)}k`
                                : model.arena.overall.votes}{' '}
                              votes
                            </span>
                          </div>
                        ) : (
                          <span className="missing-cell" title="No matched Arena entry">
                            unrated
                          </span>
                        )}
                      </td>
                      <td className="col-speed">
                        <div className="numeric-cell">
                          {clock ? (
                            <>
                              <span>{formatDuration(clock.total)}</span>
                              {spread != null ? (
                                <span
                                  className="spread-tag"
                                  title={`${spread.toFixed(1)}× gap between fastest and slowest measured endpoint`}
                                >
                                  {spread.toFixed(1)}× spread
                                </span>
                              ) : (
                                <span className="numeric-cell__sub">
                                  {clock.rangeSource === 'percentile'
                                    ? `${formatDuration(clock.low)}–${formatDuration(clock.high)}`
                                    : 'single estimate'}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="missing-cell" title="No measured throughput">
                              no clock
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="col-cost">
                        <div className="numeric-cell">
                          <span>{formatUsd(taskCost(model))}</span>
                          {monthly != null && (
                            <span className="numeric-cell__sub">
                              {formatUsd(monthly)}/mo
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="col-context">
                        <div className="context-cell">
                          <span className="context-value">{formatContext(model.contextWindow)}</span>
                          <span className="context-cell__meta" title={availability.detail}>
                            {availability.label}
                          </span>
                        </div>
                      </td>
                      <td className="col-compare">
                        <button
                          type="button"
                          className={`compare-toggle${inCompare ? ' is-selected' : ''}`}
                          onClick={() => onToggleCompare(model.slug)}
                          disabled={compareDisabled}
                          aria-pressed={inCompare}
                          aria-label={`${inCompare ? 'Remove' : 'Add'} ${model.name} ${
                            inCompare ? 'from' : 'to'
                          } comparison`}
                          title={
                            compareDisabled
                              ? 'Compare is limited to four models'
                              : inCompare
                                ? 'Remove from compare'
                                : 'Add to compare'
                          }
                        >
                          {inCompare ? <CheckMark checked /> : <GitCompareArrows size={13} />}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {!visible.length && (
            <div className="table-empty">
              <Search size={20} aria-hidden="true" />
              <h3>No model matches these filters</h3>
              <p>Try a broader search, switch labs, or clear the evidence floor.</p>
              <button type="button" className="button button--ghost" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          )}
          <div className="table-footer">
            <span>
              Showing {visible.length} of {scoreSet.cohortSize} · cohort midrank percentiles
            </span>
            <span className="table-footer__key">
              <i className="key-dot key-dot--capability" aria-hidden="true" /> Capability
              <i className="key-dot key-dot--human" aria-hidden="true" /> Human
              <i className="key-dot key-dot--ops" aria-hidden="true" /> Practical
            </span>
          </div>
        </div>
      </section>

      <section className="board-readout page-shell" aria-labelledby="board-readout-title">
        <div className="board-readout__head">
          <h2 id="board-readout-title">Key readouts</h2>
          <p>Four slices of the current filtered view.</p>
        </div>
        <QuickPicks results={visible} onCompare={onToggleCompare} compare={compare} />
      </section>

      <AlternateBoards scoreSet={scoreSet} />

      <section className="chart-section page-shell" aria-labelledby="chart-title">
        <div className="chart-section__head">
          <div>
            <h2 id="chart-title">Frontier charts</h2>
            <p>
              Seven views of the same cohort data to inspect trade-offs compressed by any single rank.
            </p>
          </div>
          <div className="chart-tabs" role="tablist" aria-label="Explorer views">
            {CHART_TABS.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={chartTab === tab.id}
                  className={`chart-tab${chartTab === tab.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setChartTab(tab.id)
                    trackEvent('chart_tab', { tab: tab.id })
                  }}
                >
                  <Icon size={14} strokeWidth={1.7} aria-hidden="true" />
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="chart-layout">
          <div className="chart-panel">
            <div className="chart-panel__head">
              <div>
                <span className="eyebrow">{chartMeta.label}</span>
                <h3>{chartMeta.title}</h3>
              </div>
              <span className="chart-panel__n">
                {chartTab === 'stability'
                  ? `${scoreSet.cohortSize} configs`
                  : `${visible.length} shown`}
              </span>
            </div>
            {chartTab !== 'volume' && (
              <span className="scroll-cue" aria-hidden="true">
                Scroll chart horizontally
              </span>
            )}
            {activeChart}
          </div>
          <aside className="chart-guide">
            <span className="eyebrow">How to read it</span>
            <p className="chart-guide__copy">{chartMeta.copy}</p>
            <ul className="chart-guide__notes">
              {chartMeta.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
            {chartTab === 'human' && (
              <div className="chart-guide__list">
                <span className="chart-guide__small-label">Top by human vote</span>
                {weightedTop.map((result) => (
                  <a key={result.model.slug} href={`/model/${result.model.slug}`}>
                    <span>{result.model.name}</span>
                    <b>{Math.round(result.model.arena?.overall.rating ?? 0)}</b>
                  </a>
                ))}
              </div>
            )}
            {chartTab === 'providers' && spreadLeader && (
              <div className="provider-highlight">
                <span className="chart-guide__small-label">Biggest measured gap</span>
                <strong>{spreadLeader.spread.toFixed(1)}×</strong>
                <span>{spreadLeader.result.model.name}</span>
                <span className="provider-highlight__range">
                  {(() => {
                    const range = providerTimeRange(spreadLeader.result.model)
                    return range
                      ? `${formatDuration(range.low)} – ${formatDuration(range.high)} per task`
                      : 'endpoint times unavailable'
                  })()}
                </span>
              </div>
            )}
            <a className="chart-guide__link" href="/method">
              Scoring formula
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </aside>
        </div>
      </section>

      <section className="transparency-strip page-shell" aria-labelledby="principles-title">
        <h2 id="principles-title">Methodology principles</h2>
        <div className="transparency-strip__grid">
          <div className="transparency-card">
            <span className="transparency-card__icon" aria-hidden="true">
              <Zap size={15} />
            </span>
            <h3>Speed is not one number</h3>
            <p>
              {(() => {
                const range = spreadLeader ? providerTimeRange(spreadLeader.result.model) : null
                return range
                  ? `The same task can take ${formatDuration(range.low)} to ${formatDuration(
                      range.high,
                    )} depending on endpoint.`
                  : 'Task latency varies widely by endpoint.'
              })()}{' '}
              Measured providers are broken out on every model page.
            </p>
            <a href="/method" className="text-link">
              Task clock model
            </a>
          </div>
          <div className="transparency-card">
            <span className="transparency-card__icon" aria-hidden="true">
              <ShieldCheck size={15} />
            </span>
            <h3>Missing is not zero</h3>
            <p>
              {scoreSet.results.filter((result) => result.coverage < 0.65).length} models have
              thinner coverage than your lens requests. Missing weights are shown and penalized openly.
            </p>
            <a href="/data" className="text-link">
              Data coverage
            </a>
          </div>
          <div className="transparency-card">
            <span className="transparency-card__icon" aria-hidden="true">
              <Gauge size={15} />
            </span>
            <h3>Human votes are not tests</h3>
            <p>
              {scoreSet.results.filter((result) => result.model.arena).length} of{' '}
              {scoreSet.cohortSize} configs have matched LMArena rows, and{' '}
              {SNAPSHOT.coverage.design} have DesignArena scores.
            </p>
            <a href="/method" className="text-link">
              Read limitations
            </a>
          </div>
          <div className="transparency-card">
            <span className="transparency-card__icon" aria-hidden="true">
              <CircleDollarSign size={15} />
            </span>
            <h3>Weights stay editable</h3>
            <div className="transparency-weights">
              {Object.entries(scoringWeights(profile))
                .sort((a, b) => b[1] - a[1])
                .slice(0, 4)
                .map(([id, value]) => (
                  <WeightChip
                    key={id}
                    label={DIMENSION_BY_ID[id as DimensionId]?.label ?? id}
                    value={value}
                    color={DIMENSION_BY_ID[id as DimensionId]?.color}
                  />
                ))}
            </div>
            <button type="button" className="text-link" onClick={onOpenAssistant}>
              Change weights
            </button>
          </div>
        </div>
      </section>

      <FoundersSection />
    </>
  )
}
