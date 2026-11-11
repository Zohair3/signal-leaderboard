import { useMemo, useState } from 'react'
import type { ComponentType } from 'react'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Box,
  ChartNoAxesCombined,
  ChevronDown,
  CircleDollarSign,
  GitCompareArrows,
  Gauge,
  Info,
  Lock,
  Scan,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Triangle,
  X,
  Zap,
} from 'lucide-react'
import {
  DIMENSIONS,
  DIMENSION_BY_ID,
  type DimensionId,
} from '../lib/benchmarks'
import {
  formatContext,
  formatDate,
  formatDuration,
  formatMixPct,
  formatPct,
  formatScore,
  formatUsd,
} from '../lib/format'
import { navigate } from '../lib/hooks'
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
  lensIsValid,
  lensTotals,
  scoringWeights,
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
  CreatorGlyph,
  SectionLabel,
  CheckMark,
  ScoreBar,
  WeightChip,
  XIcon,
} from '../components/ui'
import { ProfileControls, ProfileSummary } from '../components/ProfileStudio'

type ChartTab = 'volume' | 'ternary' | 'map' | 'time' | 'human' | 'stability' | 'providers'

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

function contributionTitle(result: ScoredModel): string {
  const groups = groupContributions(result)
  return [
    `Capability ${groups.capability.toFixed(1)}`,
    `Human signal ${groups.human.toFixed(1)}`,
    `Practicality ${groups.operations.toFixed(1)}`,
    `Missing-data penalty −${(result.rawScore - result.score).toFixed(1)}`,
  ].join('\n')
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
    .filter(entry => entry.clock != null)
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
      label: 'Human favourite',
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
          ? 'standard task · no range measured'
          : `${formatDuration(fastest.clock.low)}–${formatDuration(fastest.clock.high)} across endpoints`
        : 'No task-time data',
      accent: false,
    },
    {
      label: 'Widest time gap',
      icon: GitCompareArrows,
      result: spread?.result,
      value: spread ? `${spread.spread.toFixed(1)}×` : '—',
      detail: spread && spreadRange
        ? `${spread.result.model.name}: ${formatDuration(spreadRange.low)}–${formatDuration(
            spreadRange.high,
          )}`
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
              <span className="quick-card__empty">No model in this view</span>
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
                <Icon size={13} strokeWidth={1.8} />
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
                {selected ? <CheckMark checked /> : <GitCompareArrows size={13} />}
              </button>
            </div>
            <a
              className="quick-card__model"
              href={`/model/${card.result.model.slug}`}
            >
              <CreatorGlyph creator={card.result.model.creator} size="sm" />
              <span>{card.result.model.name}</span>
              <ArrowUpRight size={14} />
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
  return (
    <div className="score-cell">
      <span className="score-cell__number">{formatScore(result.score)}</span>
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
  )
}

function ContributionBar({ result }: { result: ScoredModel }) {
  const groups = groupContributions(result)
  return (
    <div className="contribution-cell" title={contributionTitle(result)}>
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
      <span className="contribution-cell__label">
        {groups.capability >= groups.human && groups.capability >= groups.operations
          ? 'capability-led'
          : groups.human >= groups.operations
            ? 'human-led'
            : 'practicality-led'}
      </span>
    </div>
  )
}

function LensRailNotes({ profile, scoreSet }: { profile: Profile; scoreSet: ScoreSet }) {
  const normalized = scoringWeights(profile)
  const top = [...DIMENSIONS]
    .sort((a, b) => normalized[b.id] - normalized[a.id])
    .slice(0, 4)
  const leader = scoreSet.results[0]
  const totals = lensTotals(profile.shares)
  const resolved = lensIsValid(profile.shares)
  return (
    <aside className="rail-notes">
      <div className="rail-notes__head">
        <span className="eyebrow">Lens receipt</span>
        <span className={`rail-notes__status${resolved ? '' : ' is-bad'}`}>
          <span className="live-dot" />
          {resolved ? 'Live' : 'Paused'}
        </span>
      </div>
      {profile.privateOnly && (
        <div className="rail-notes__private">
          <Lock size={12} />
          <span>
            Private benchmarks only
            <small>Public evidence, human votes, prices and specs excluded.</small>
          </span>
        </div>
      )}
      <div className="rail-notes__leader">
        <span className="eyebrow">Current leader</span>
        <b>{leader?.model.name ?? 'No scored models'}</b>
        <span>
          {leader ? `${formatScore(leader.score)} Signal · ${formatPct(leader.coverage * 100)} evidence` : '—'}
        </span>
      </div>
      <div className="rail-notes__weights">
        <span className="eyebrow">
          {profile.shares.weightMode === 'benchmarks' ? 'Top derived dimensions' : 'Top weights'}
        </span>
        {top.map((dimension) => (
          <div className="rail-note-weight" key={dimension.id}>
            <span>{dimension.shortLabel}</span>
            <ScoreBar value={normalized[dimension.id] * 2} color={dimension.color} />
            <b>{formatPct(normalized[dimension.id], 0)}</b>
          </div>
        ))}
      </div>
      <div className="rail-notes__totals">
        {profile.shares.weightMode === 'benchmarks' ? (
          <span>
            Benchmark mix <b>{formatMixPct(totals.mix ?? 0)}</b>
          </span>
        ) : (
          <span>
            Categories <b>{formatPct(totals.groups, 0)}</b>
          </span>
        )}
        <span>
          {profile.shares.weightMode === 'benchmarks' ? 'Dimensions' : 'Parameters'}{' '}
          <b>
            {profile.shares.weightMode === 'benchmarks'
              ? `${DIMENSIONS.filter((dimension) => normalized[dimension.id] > 0).length}/${DIMENSIONS.length}`
              : `${Object.values(totals.dimensions).filter((value) => Math.abs(value - 100) < 0.001).length}/3`}
          </b>
        </span>
      </div>
      <div className="rail-notes__try">
        <span className="eyebrow">Try this</span>
        <ul>
          {profile.shares.weightMode === 'benchmarks' ? (
            <li>Open the studio to edit the direct benchmark mix.</li>
          ) : (
            <li>Open a parameter to weight its benchmarks.</li>
          )}
          <li>Use the gap button to absorb any remaining percent.</li>
          <li>Set the missing-data penalty to your tolerance.</li>
        </ul>
      </div>
      <a href="/method" className="text-link">
        How scoring works
        <ArrowRight size={11} />
      </a>
    </aside>
  )
}

function AlternateBoards({ scoreSet }: { scoreSet: ScoreSet }) {
  const boards = useMemo(() => {
    const results = scoreSet.results
    const rows = (items: ScoredModel[], value: (result: ScoredModel) => string) =>
      items.slice(0, 5).map((result) => ({
        slug: result.model.slug,
        name: result.model.name,
        value: value(result),
      }))
    const costOf = (result: ScoredModel) => taskCost(result.model) ?? 0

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
        note: 'The main board: best overall under your current lens, after the missing-data penalty.',
        rows: rows(byScore, (result) => formatScore(result.score)),
      },
      {
        id: 'value',
        label: 'Best value',
        metric: 'Signal points per $',
        note: 'Signal score divided by modelled cost per task. A ratio, not a separate score.',
        rows: rows(
          byValue,
          (result) => `${Math.round(result.score / costOf(result))} pts/$`,
        ),
      },
      {
        id: 'fastest',
        label: 'Fastest',
        metric: 'Task clock',
        note: 'Shortest modelled wall-clock time for the Signal standard task. Lower is faster.',
        rows: rows(
          bySpeed.map((entry) => entry.result),
          (result) => formatDuration(modelTaskClock(result.model)?.total ?? 0),
        ),
      },
      {
        id: 'cheapest',
        label: 'Cheapest',
        metric: 'Cost per task',
        note: 'Lowest modelled task cost at list prices. Not a subscription quote or a plan price.',
        rows: rows(byCost, (result) => formatUsd(costOf(result))),
      },
      {
        id: 'human',
        label: 'Human-rated',
        metric: 'Arena rating',
        note: 'Blind human preference. A vote, not a controlled test, and unrated is not zero.',
        rows: rows(
          byHuman,
          (result) => `${Math.round(result.model.arena?.overall.rating ?? 0)}`,
        ),
      },
      {
        id: 'open',
        label: 'Open weights',
        metric: 'Signal score',
        note: 'Best score among models you can download and self-host. A different question from the API board.',
        rows: rows(byOpen, (result) => formatScore(result.score)),
      },
    ]
  }, [scoreSet])

  const [activeBoard, setActiveBoard] = useState('overall')
  const active = boards.find((board) => board.id === activeBoard) ?? boards[0]

  return (
    <section className="alternate-boards page-shell" aria-labelledby="alternate-boards-title">
      <div className="alternate-boards__head">
        <SectionLabel index="03">More than one leaderboard</SectionLabel>
        <h2 id="alternate-boards-title">The best all-round model is not the best at everything.</h2>
        <p>
          The board above answers one question: best all-round under your current lens. Switch
          between the other boards to ask a different question of the same {scoreSet.cohortSize}{' '}
          models and the same evidence.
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
        <article className="mini-board mini-board--active">
          <div className="mini-board__head">
            <span className="eyebrow">{active.label}</span>
            <span className="mini-board__metric">{active.metric} · top 5 of {scoreSet.cohortSize}</span>
          </div>
          <ol>
            {active.rows.map((row, index) => (
              <li key={row.slug}>
                <span className="mini-board__rank">{String(index + 1).padStart(2, '0')}</span>
                <a href={`/model/${row.slug}`}>{row.name}</a>
                <b>{row.value}</b>
              </li>
            ))}
          </ol>
          <p>{active.note}</p>
        </article>
      </div>
      <p className="alternate-boards__footnote">
        A rank is a claim about what matters. The same model can be first here and fifteenth on
        another board; that is the point, not a contradiction.
      </p>
    </section>
  )
}

function FoundersSection() {
  return (
    <section className="founders-section page-shell" aria-labelledby="founders-title">
      <div className="founders-section__head">
        <SectionLabel index="06">The people behind Signal</SectionLabel>
        <h2 id="founders-title">Built by AI_Luffy.</h2>
        <p>
          Signal is an independent project. Follow the builder and the work on X — the lens, the
          leaderboard, the evidence and the interface.
        </p>
      </div>
      <a
        className="founder-card"
        href="https://x.com/KlockSmith009"
        target="_blank"
        rel="me noopener noreferrer"
        onClick={() => trackEvent('founder_x_click', { handle: 'KlockSmith009' })}
      >
        <span className="founder-card__role">Founder &amp; builder</span>
        <span className="founder-card__name">AI_Luffy</span>
        <span className="founder-card__handle">
          <XIcon size={18} />
          @KlockSmith009
        </span>
        <span className="founder-card__copy">
          Co-founded Signal and built the lens, the leaderboard, the evidence and the interface.
        </span>
        <span className="founder-card__cta">
          Follow on X
          <ArrowUpRight size={13} />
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
}: {
  scoreSet: ScoreSet
  profile: Profile
  onProfileChange: (profile: Profile) => void
  compare: string[]
  onToggleCompare: (slug: string) => void
  onOpenStudio: () => void
  onOpenAssistant: () => void
}) {
  const [query, setQuery] = useState('')
  const [creator, setCreator] = useState('all')
  const [humanOnly, setHumanOnly] = useState(false)
  const [strongOnly, setStrongOnly] = useState(false)
  const [chartTab, setChartTab] = useState<ChartTab>('volume')
  const [railOpen, setRailOpen] = useState(false)

  const creators = useMemo(
    () =>
      Array.from(new Map(scoreSet.results.map((result) => [result.model.creator.slug, result.model.creator])).values()).sort(
        (a, b) => a.name.localeCompare(b.name),
      ),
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
          label: 'The ternary map',
          title: 'Smart, cheap or fast?',
          copy:
            'A ternary plot of capability under your lens, cost efficiency and task time. Each model sits at the weighted share of the three; move the weights to change what the triangle rewards.',
          notes: [
            'Top = Smart, bottom-left = Cheap, bottom-right = Fast.',
            'Dot size = capability; hollow rings are open weights.',
            'Lines connect models from the same creator.',
          ],
        }
      case 'volume':
        return {
          label: 'The volume field',
          title: 'Your lens, in three dimensions.',
          copy:
            'Capability under your lens, cost efficiency and task time. The volume weights decide how much each axis counts; set time to 0 if you do not care about the wait.',
          notes: [
            'Capability is your capability-group score under the current lens.',
            'Cost and time are cohort percentiles; shorter task time scores higher.',
            'Block dimensions scale with both the axis score and its volume weight.',
            'Volume weights only change this field, never the leaderboard score.',
          ],
        }
      case 'map':
        return {
          label: 'The frontier',
          title: 'Better, left.',
          copy:
            'Capability against cost per task on a log scale. The dotted edge is the efficient frontier — no model to its upper-left is both cheaper and better.',
          notes: [
            'Bubble size reflects context reach; hollow dots are open weights.',
            'Costs are modelled task costs from Artificial Analysis, not subscription prices.',
            'Log axes make low-cost differences look wider than linear dollars.',
          ],
        }
      case 'time':
        return {
          label: 'The time frontier',
          title: 'Faster is not automatically better.',
          copy:
            'Capability against modelled task time on a log scale. The dotted edge is the efficient frontier — no model to its upper-left is both faster and better.',
          notes: [
            'Task time is the modelled Signal standard task, not your queue or region.',
            'Bubble size reflects context reach; hollow dots are open weights.',
            'A fast model below the frontier is trading quality for speed; a slow model above it is buying quality with time.',
            'Provider spread can move the clock; the all-round board shows one estimate.',
          ],
        }
      case 'human':
        return {
          label: 'The taste gap',
          title: 'Do people agree with the benchmarks?',
          copy:
            'Benchmark percentile on the horizontal, blind Arena preference on the vertical. Distance from the diagonal is a disagreement worth reading.',
          notes: [
            'Above the diagonal: people like it more than benchmarks predict.',
            'Below: it wins evals but not the room.',
            'Only models with a matched Arena entry are plotted. Unrated is not a zero.',
          ],
        }
      case 'stability':
        return {
          label: 'The humility check',
          title: 'How fragile is this rank?',
          copy:
            'We jitter your weights and re-rank the entire cohort 120 times. The band is the 10th–90th percentile rank — a confidence interval for your point of view.',
          notes: [
            'A short band means the rank survives small changes in priorities.',
            'A long band means the ordering is a close call, not a verdict.',
            'This only perturbs weights; it does not model benchmark noise.',
          ],
        }
      case 'providers':
        return {
          label: 'The provider lottery',
          title: 'One model, many realities.',
          copy:
            'The same open weights can be served at radically different task clocks and costs. The leaderboard’s single time estimate hides this.',
          notes: [
            spreadLeader
              ? `${spreadLeader.result.model.name} ranges ${spreadLeader.spread.toFixed(1)}× from fastest to slowest endpoint.`
              : 'No provider spread is measurable in this view.',
            'Each dot is one endpoint, not one model.',
            'Your latency is a provider decision as much as a model decision.',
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
      <section className="leaderboard-hero page-shell">
        <div className="hero-copy">
          <SectionLabel index="01">Independent model index · Nov 2026</SectionLabel>
          <h1>
            Every model.
            <br />
            <em>Your</em> priorities.
          </h1>
          <p className="hero-deck">
            Benchmark capability and human preference, fused into one transparent score. Tune
            what matters, see what changes, and open every claim to its source.
          </p>
          <div className="hero-meta">
            <span>
              <b>{scoreSet.cohortSize}</b> frontier models
            </span>
            <span>
              <b>{DIMENSIONS.length}</b> scoring dimensions
            </span>
            <span>
              <b>58</b> provider endpoints
            </span>
            <span className="hero-meta__source">Snapshot {formatDate(SNAPSHOT.builtAt.slice(0, 10))}</span>
          </div>
          <div className="hero-actions">
            <a href="/method" className="button button--dark">
              How the score works
              <ArrowRight size={15} />
            </a>
            <button type="button" className="button button--ghost" onClick={onOpenAssistant}>
              <Sparkles size={14} />
              Build my lens
            </button>
          </div>
        </div>
        <ProfileSummary
          profile={profile}
          onOpen={() => onOpenStudio()}
          onTogglePrivate={(privateOnly) =>
            onProfileChange({ ...profile, privateOnly })
          }
        />
      </section>

      <section className="board-section page-shell" aria-labelledby="board-title">
        <div className="board-heading">
          <div>
            <SectionLabel index="02">The board</SectionLabel>
            <h2 id="board-title">
              Ranked for <span>{profile.name.toLowerCase()}</span>.
            </h2>
            <p>
              Percentiles are fixed across all {scoreSet.cohortSize} models. Ranks respond to your
              filters and weights. This is the all-round board under your lens — cost, speed, value
              and human preference are ranked separately below.
            </p>
          </div>
          <div className="board-heading__actions">
            {compareResults.length > 0 && (
              <button
                type="button"
                className="button button--ghost compare-tray-button"
                onClick={() =>
                  navigate({
                    name: 'compare',
                    slugs: compareResults.map((result) => result.model.slug),
                  })
                }
              >
                <GitCompareArrows size={14} />
                Compare {compareResults.length}
                <span className="compare-tray-button__faces">
                  {compareResults.map((result) => (
                    <span
                      key={result.model.slug}
                      style={{ background: result.model.creator.color }}
                      title={result.model.name}
                    />
                  ))}
                </span>
              </button>
            )}
            <button
              type="button"
              className="button button--ghost mobile-rail-toggle"
              onClick={() => setRailOpen((open) => !open)}
              aria-expanded={railOpen}
            >
              <SlidersHorizontal size={14} />
              Lens & filters
              <ChevronDown size={13} className={railOpen ? 'is-rotated' : ''} />
            </button>
          </div>
        </div>

        <div className="board-layout">
          <aside className={`profile-rail${railOpen ? ' is-open' : ''}`}>
            <div className="profile-rail__sticky">
              <a className="rail-benchmark-cta" href="/lens?mode=benchmarks">
                <span className="rail-benchmark-cta__icon">
                  <SlidersHorizontal size={15} />
                </span>
                <span className="rail-benchmark-cta__copy">
                  <b>Benchmark lens</b>
                  <small>Weight any number of benchmarks directly.</small>
                </span>
                <ArrowRight size={13} />
              </a>
              <ProfileControls
                profile={profile}
                onChange={onProfileChange}
                onOpenStudio={() => onOpenStudio()}
                onOpenAssistant={onOpenAssistant}
              />
              <LensRailNotes profile={profile} scoreSet={scoreSet} />
            </div>
          </aside>

          <div className="board-main">
            <QuickPicks results={visible} onCompare={onToggleCompare} compare={compare} />

            <div className="board-filters">
              <div className="filter-search">
                <Search size={15} strokeWidth={1.8} />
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
                    <X size={13} />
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
                  className={`filter-chip${profile.privateOnly ? ' is-active' : ''}`}
                  onClick={() => {
                    const next = !profile.privateOnly
                    onProfileChange({ ...profile, privateOnly: next })
                    trackEvent('filter_private_only', { active: next, surface: 'board_filter' })
                  }}
                  aria-pressed={profile.privateOnly}
                  title="Score only controlled held-out evaluations, provider telemetry and modeled proxies."
                >
                  <Lock size={12} />
                  Private only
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
              <span className="filter-count">
                {visible.length} / {scoreSet.cohortSize} shown
              </span>
            </div>

            <div className="table-panel">
              <div className="table-scroll">
                <table className="leaderboard-table">
                  <thead>
                    <tr>
                      <th className="col-rank" scope="col">
                        Rank
                      </th>
                      <th className="col-model" scope="col">
                        Model
                      </th>
                      <th className="col-score" scope="col">
                        <span className="table-th">
                          Signal
                          <span title="Your weighted score, after missing-data penalty">
                            <Info size={11} />
                          </span>
                        </span>
                      </th>
                      <th className="col-contribution" scope="col">
                        Score anatomy
                      </th>
                      <th className="col-arena" scope="col">
                        <span className="table-th">
                          Human
                          <span title="LMArena overall rating. A vote, not a controlled test.">
                            <Info size={11} />
                          </span>
                        </span>
                      </th>
                      <th className="col-speed" scope="col">
                        <span className="table-th">
                          Task time
                          <span title="Modelled wall-clock time for the Signal standard task: 4,000 working tokens, 1,000 answer tokens, four tool calls, two command runs and 10% retries. Measured TTFT is applied to the first turn and each tool or command resume, so high-effort models can show long clocks. Lower is better.">
                            <Info size={11} />
                          </span>
                        </span>
                      </th>
                      <th className="col-cost" scope="col">
                        <span className="table-th">
                          $ / task
                          <span title="Modelled cost for the Artificial Analysis task set. The second line is the Standard monthly bill: 10M input and 2.5M output tokens at list prices.">
                            <Info size={11} />
                          </span>
                        </span>
                      </th>
                      <th className="col-context" scope="col">
                        Context
                      </th>
                      <th className="col-compare" scope="col">
                        <span className="sr-only">Compare</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((result, index) => {
                      const model = result.model
                      const clock = modelTaskClock(model)
                      const spread = providerTimeSpread(model)
                      const monthly = monthlyCost(model)
                      const availability = modelAvailability(model)
                      const inCompare = compare.includes(model.slug)
                      const compareDisabled = compare.length >= 4 && !inCompare
                      return (
                        <tr key={model.slug} className={index < 3 ? 'is-podium' : undefined}>
                          <td className="col-rank">
                            <span className={`rank-number${index === 0 ? ' rank-number--first' : ''}`}>
                              {String(index + 1).padStart(2, '0')}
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
                                  {model.isOpenWeights && (
                                    <span className="tiny-tag">open</span>
                                  )}
                                  {model.publiclyAvailable && (
                                    <span className="tiny-tag tiny-tag--public">public</span>
                                  )}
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
                          <td className="col-contribution">
                            <ContributionBar result={result} />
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
                              <span className="numeric-cell__unit">/ task</span>
                              {monthly != null && (
                                <span className="numeric-cell__sub">
                                  {formatUsd(monthly)}/mo standard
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
                  <Search size={21} />
                  <h3>No model survives that filter.</h3>
                  <p>Try a broader search, another lab, or turn off the evidence floor.</p>
                  <button type="button" className="button button--ghost" onClick={clearFilters}>
                    Clear filters
                  </button>
                </div>
              )}
              <div className="table-footer">
                <span>
                  Showing {visible.length} of {scoreSet.cohortSize} · normalised percentile scores
                  across the full cohort
                </span>
                <span className="table-footer__key">
                  <i className="key-dot key-dot--capability" /> capability
                  <i className="key-dot key-dot--human" /> human
                  <i className="key-dot key-dot--ops" /> practical
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <AlternateBoards scoreSet={scoreSet} />

      <section className="chart-section page-shell" aria-labelledby="chart-title">
        <div className="chart-section__head">
          <div>
            <SectionLabel index="04">Read the frontier</SectionLabel>
            <h2 id="chart-title">The table is not the whole story.</h2>
            <p>
              Seven views of the same evidence, each built to expose a trade-off the all-round board
              compresses into one number. Cost/performance and time/performance are the fundamental
              frontier views.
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
                  <Icon size={14} strokeWidth={1.7} />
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
                  ? `${scoreSet.cohortSize} models`
                  : `${visible.length} in view`}
              </span>
            </div>
            {chartTab !== 'volume' && (
              <span className="scroll-cue chart-panel__swipe" aria-hidden="true">
                Swipe the chart sideways →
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
              See the calculation
              <ArrowUpRight size={13} />
            </a>
          </aside>
        </div>
      </section>

      <section className="transparency-strip page-shell">
        <div>
          <SectionLabel index="05" tone="acid">No black box</SectionLabel>
          <h2>
            A rank is a claim.
            <br />
            <em>We show the claim.</em>
          </h2>
        </div>
        <div className="transparency-strip__grid">
          <div className="transparency-card">
            <Zap size={18} />
            <h3>Speed is not one number.</h3>
            <p>
              {(() => {
                const range = spreadLeader ? providerTimeRange(spreadLeader.result.model) : null
                return range
                  ? `The same task can take ${formatDuration(range.low)} to ${formatDuration(
                      range.high,
                    )} depending on the endpoint.`
                  : 'The same task can take very different times depending on the endpoint.'
              })()}{' '}
              Signal scores the modelled task clock and exposes the measured endpoints in the model
              receipt.
            </p>
            <a href="/method" className="text-link">
              How the task clock is built
              <ArrowRight size={12} />
            </a>
          </div>
          <div className="transparency-card">
            <ShieldCheck size={18} />
            <h3>Missing is not zero.</h3>
            <p>
              {scoreSet.results.filter((result) => result.coverage < 0.65).length} models have
              thinner evidence than your lens asks for. We re-normalise available evidence, show
              the gap, and apply a penalty you control.
            </p>
            <a href="/data" className="text-link">
              Inspect data coverage
              <ArrowRight size={12} />
            </a>
          </div>
          <div className="transparency-card">
            <Gauge size={18} />
            <h3>Human votes are not tests.</h3>
            <p>
              Arena preference is a useful, noisy signal. Only{' '}
              {scoreSet.results.filter((result) => result.model.arena).length} of{' '}
              {scoreSet.cohortSize} models have a matched LMArena rating, and{' '}
              {SNAPSHOT.coverage.design} have a DesignArena score. We never borrow an unrated
              model’s predecessor score.
            </p>
            <a href="/method" className="text-link">
              Read the limitations
              <ArrowRight size={12} />
            </a>
          </div>
          <div className="transparency-card transparency-card--weight">
            <CircleDollarSign size={18} />
            <h3>Weights are visible.</h3>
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
              Change the terms
              <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </section>

      <FoundersSection />
    </>
  )
}
