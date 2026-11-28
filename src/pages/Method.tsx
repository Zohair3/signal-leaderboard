import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Check,
  Database,
  Eye,
  Info,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Timer,
  TriangleAlert,
  Zap,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  DIMENSIONS,
  GROUP_META,
  METRICS,
  PROVENANCE,
  type DimensionGroup,
  type MetricKind,
} from '../lib/benchmarks'
import {
  formatContext,
  formatDuration,
  formatMs,
  formatPct,
  formatScore,
  formatSpeed,
  formatUsd,
} from '../lib/format'
import { SNAPSHOT } from '../lib/models'
import {
  STANDARD_USAGE,
  TASK_ASSUMPTIONS,
  USAGE_TIERS,
  modelAvailability,
  modelTaskClock,
  monthlyCost,
  providerTimeRange,
  providerTimeSpread,
} from '../lib/operations'
import {
  PROFILE_PRESETS,
  normalizeWeights,
  scoringWeights,
  type Profile,
} from '../lib/profiles'
import { scoreSummary, type ScoreSet } from '../lib/scoring'
import {
  EvidenceBadge,
  InfoTip,
  ProvenanceBadge,
  ScoreBar,
  SectionLabel,
} from '../components/ui'

const GROUP_ORDER: DimensionGroup[] = ['capability', 'human', 'operations']

const SECTIONS = [
  { id: 'formula', label: '01 · Formula' },
  { id: 'percentiles', label: '02 · Percentiles' },
  { id: 'dimensions', label: '03 · Dimensions' },
  { id: 'evidence', label: '04 · Evidence' },
  { id: 'speed', label: '05 · Task time' },
  { id: 'operating', label: '06 · Operating data' },
  { id: 'human', label: '07 · Human signal' },
  { id: 'presets', label: '08 · Profiles' },
  { id: 'limits', label: '09 · Limits' },
  { id: 'reproduce', label: '10 · Reproducibility' },
] as const

export function Method({
  scoreSet,
  profile,
  section,
  onOpenStudio,
}: {
  scoreSet: ScoreSet
  profile: Profile
  section?: string
  onOpenStudio: () => void
}) {
  const [activeSection, setActiveSection] = useState<string | null>(null)

  useEffect(() => {
    const sections = SECTIONS.map((item) => document.getElementById(item.id)).filter(
      (element): element is HTMLElement => element != null,
    )
    if (!sections.length) return
    let frame = 0
    const update = () => {
      frame = 0
      const headerHeight =
        document.querySelector('.site-header')?.getBoundingClientRect().height ?? 68
      const navHeight = document.querySelector<HTMLElement>('.method-toc')?.offsetHeight ?? 36
      const marker = headerHeight + navHeight + 12
      let current = sections[0].id
      for (const element of sections) {
        if (element.getBoundingClientRect().top <= marker) current = element.id
        else break
      }
      setActiveSection(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  useEffect(() => {
    if (!section) return
    let cancelled = false
    const jump = () => {
      if (cancelled) return
      document
        .getElementById(section)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      const nav = document.querySelector<HTMLElement>('.method-toc')
      const navLink = nav?.querySelector<HTMLElement>(
        `a[href="/method?section=${section}"]`,
      )
      if (nav && navLink) {
        nav.scrollTo({
          left: navLink.offsetLeft - (nav.clientWidth - navLink.clientWidth) / 2,
          behavior: 'instant',
        })
      }
    }
    const frame = requestAnimationFrame(jump)
    // Web fonts can change the document height after the first jump. Re-align
    // once they settle so a deep link lands next to its heading, not above it.
    if (document.fonts?.status !== 'loaded') {
      void document.fonts.ready.then(jump).catch(() => {})
    }
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [section])
  const leader = scoreSet.results[0]
  const summary = scoreSummary(scoreSet)
  const normalized = scoringWeights(profile)
  const activeDimensions = DIMENSIONS.filter((dimension) => normalized[dimension.id] > 0)
  const topContributions = leader
    ? [...activeDimensions]
        .map((dimension) => ({
          dimension,
          result: leader.dimensions[dimension.id],
        }))
        .sort((a, b) => b.result.finalContribution - a.result.finalContribution)
        .slice(0, 3)
    : []
  const totalWeight = Object.values(profile.weights).reduce(
    (sum, value) => sum + Math.max(0, value),
    0,
  )
  const ratedCount = scoreSet.results.filter((result) => result.model.arena != null).length
  const designRatedCount = scoreSet.results.filter((result) =>
    Object.values(result.model.scores.designArena).some((value) => value != null),
  ).length
  const spreadLeader = [...scoreSet.results]
    .map((result) => ({ result, spread: providerTimeSpread(result.model) }))
    .filter((entry): entry is { result: (typeof scoreSet.results)[number]; spread: number } =>
      entry.spread != null,
    )
    .sort((a, b) => b.spread - a.spread)[0]
  const exampleModel = spreadLeader?.result.model ?? leader?.model
  const exampleClock = exampleModel ? modelTaskClock(exampleModel) : null
  const exampleRange = exampleModel ? providerTimeRange(exampleModel) : null
  const exampleMonthly = exampleModel ? monthlyCost(exampleModel) : null
  const exampleAvailability = exampleModel ? modelAvailability(exampleModel) : null

  const metricCount = Object.keys(METRICS).length
  const scoredMetricCount = Object.values(METRICS).filter(
    (metric) => metric.scored !== false && metric.weight > 0,
  ).length

  const presetSummary = (weights: Record<string, number>) => {
    const shares = normalizeWeights(weights as Profile['weights'])
    return [...DIMENSIONS]
      .sort((a, b) => shares[b.id] - shares[a.id])
      .slice(0, 3)
  }

  return (
    <div className="method-page page-shell">
      <header className="page-hero method-hero">
        <div className="method-hero__copy">
          <SectionLabel index="01">Method · v1.1 · snapshot 10 Nov 2026</SectionLabel>
          <h1>
            The score is a sentence.
            <br />
            <em>Here is the grammar.</em>
          </h1>
          <p className="page-hero__deck">
            Signal turns benchmark results and human votes into cohort percentiles, then combines
            them with weights you control. No hidden scaling, no silent imputation, no single
            number pretending to be intelligence.
          </p>
          <div className="page-hero__actions">
            <button type="button" className="button button--dark" onClick={onOpenStudio}>
              <SlidersHorizontal size={14} />
              Tune the weights yourself
            </button>
            <a href="/data" className="button button--ghost">
              <Database size={14} />
              Inspect the data
            </a>
          </div>
        </div>
        <div className="method-score-card" aria-label="The score formula">
          <span className="eyebrow">The whole model, one line</span>
          <div className="method-formula method-formula--large">
            <span>S</span>
            <i>=</i>
            <span>R</span>
            <i>−</i>
            <span>R</span>
            <i>×</i>
            <span>P</span>
            <i>×</i>
            <span>(1 − C)</span>
          </div>
          <div className="method-score-card__rows">
            <div>
              <span>R</span>
              <p>Weighted score from reported evidence. Missing dimensions are re-normalised away.</p>
            </div>
            <div>
              <span>P</span>
              <p>Your missing-data penalty, from 0% to 30%. Default: {Math.round(profile.coveragePenalty)}%.</p>
            </div>
            <div>
              <span>C</span>
              <p>Share of your active weight that has at least one reported result.</p>
            </div>
          </div>
          <div className="method-score-card__live">
            <span className="live-dot" />
            Live example · {profile.name}
            <strong>{leader ? formatScore(leader.score) : '—'}</strong>
          </div>
        </div>
      </header>

      <nav className="method-toc" aria-label="Method sections">
        {SECTIONS.map((item) => {
          const href = `/method?section=${item.id}`
          return (
            <a
              key={item.id}
              href={href}
              className={activeSection === item.id ? 'is-active' : undefined}
              aria-current={activeSection === item.id ? 'location' : undefined}
              onClick={(event) => {
                if (window.location.pathname + window.location.search === href) {
                  event.preventDefault()
                  document
                    .getElementById(item.id)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              }}
            >
              {item.label}
            </a>
          )
        })}
      </nav>

      <div className="method-layout">
        <main className="method-main">
          <section className="method-section" id="formula">
            <div className="method-section__head">
              <SectionLabel index="01">Formula</SectionLabel>
              <h2>From raw result to rank, in five moves.</h2>
              <p>
                Every step is deterministic and inspectable. The only randomness in Signal is the
                rank-stability simulation, which is seeded from your weights and never changes the
                board.
              </p>
            </div>

            <div className="method-steps">
              <article className="method-step">
                <span className="method-step__n">01</span>
                <div>
                  <h3>Orient every metric.</h3>
                  <p>
                    Higher is better for accuracy and Elo. Lower is better for task time, cost and
                    hallucination. We flip the orientation before ranking, so a short task clock is
                    treated as a strength, not a penalty.
                  </p>
                </div>
              </article>
              <article className="method-step">
                <span className="method-step__n">02</span>
                <div>
                  <h3>Convert to a cohort percentile.</h3>
                  <p>
                    Each result becomes a 0–100 midrank percentile inside the{' '}
                    {scoreSet.cohortSize}-configuration cohort. Equal values share the average position.
                    Percentiles are relative to this snapshot; they are not absolute capability
                    claims.
                  </p>
                  <div className="formula-block">
                    <code>p = 100 × (strictly below + 0.5 × ties) / (n − 1)</code>
                    <span>n = models with a reported value for that metric. Ties split the difference.</span>
                  </div>
                </div>
              </article>
              <article className="method-step">
                <span className="method-step__n">03</span>
                <div>
                  <h3>Average inside each dimension.</h3>
                  <p>
                    A dimension’s score is the weighted mean of its available metric percentiles.
                    w<sub>m</sub> is the benchmark share you set inside that dimension; defaults are
                    informed by benchmark tier and coverage. If a benchmark is missing, its weight
                    is removed and the remaining metrics are re-normalised. The dimension’s evidence
                    share records how much was left.
                  </p>
                  <div className="formula-block">
                    <code>
                      D = Σ(w<sub>m</sub> × p<sub>m</sub>) ÷ Σ(w<sub>m</sub>)
                    </code>
                    <span>Only reported metrics enter the numerator and denominator.</span>
                  </div>
                </div>
              </article>
              <article className="method-step">
                <span className="method-step__n">04</span>
                <div>
                  <h3>Combine your dimensions.</h3>
                  <p>
                    Your category split and parameter shares produce the 14 dimension weights.
                    Benchmark shares set the mix inside each dimension. Dimensions with no evidence
                    at all are dropped from the weighted mean and count against coverage; they are
                    never entered as zero.
                  </p>
                  <div className="formula-block">
                    <code>
                      R = Σ(W<sub>d</sub> × D<sub>d</sub>) ÷ Σ(W<sub>d</sub>)
                    </code>
                    <span>W is the weight for an available dimension. Zero-weight dimensions vanish.</span>
                  </div>
                  <p>
                    Fine-tune also offers a direct benchmark mix. Give any scored benchmark a global
                    share of the total; category and parameter shares are derived from that mix and
                    still total 100 at every level. The score is the same weighted mean, written at
                    benchmark level.
                  </p>
                  <div className="formula-block">
                    <code>
                      S<sub>mix</sub> = Σ(g<sub>m</sub> × p<sub>m</sub>) ÷ Σ(g<sub>m</sub>)
                    </code>
                    <span>
                      g<sub>m</sub> is a benchmark’s global share. Display-only metrics are excluded.
                      A mix that does not total 100 pauses scores and blocks progression.
                    </span>
                  </div>
                </div>
              </article>
              <article className="method-step">
                <span className="method-step__n">05</span>
                <div>
                  <h3>Charge for the gaps.</h3>
                  <p>
                    Coverage C is the share of your active weight with any evidence. The penalty is
                    proportional to both the penalty rate you choose and the evidence that is
                    missing. Set it to zero to score what exists; raise it if unproven claims should
                    not rank. Models below 25% coverage are shown but not ranked, and sit at the
                    bottom of the board.
                  </p>
                  <div className="formula-block">
                    <code>S = max(0, R − R × (P ÷ 100) × (1 − C))</code>
                    <span>
                      P is your penalty rate. C = available active weight ÷ total active weight.
                    </span>
                  </div>
                </div>
              </article>
              <article className="method-step">
                <span className="method-step__n">06</span>
                <div>
                  <h3>Label the confidence.</h3>
                  <p>
                    Coverage above 85% is strong evidence; 65–85% is good; 45–65% is thin; below
                    45% is sparse. The labels describe your weight coverage, not the statistical
                    certainty of the underlying benchmarks.
                  </p>
                  <div className="confidence-scale">
                    {[
                      { label: 'Sparse', range: '< 45%', tone: 'sparse' },
                      { label: 'Thin', range: '45–65%', tone: 'thin' },
                      { label: 'Good', range: '65–85%', tone: 'good' },
                      { label: 'Strong', range: '≥ 85%', tone: 'high' },
                    ].map((level) => (
                      <span key={level.label} className={`confidence-pill confidence-pill--${level.tone}`}>
                        <b>{level.label}</b>
                        {level.range}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            </div>
          </section>

          <section className="method-section" id="percentiles">
            <div className="method-section__head">
              <SectionLabel index="02">Live worked example</SectionLabel>
              <h2>Leader, with the arithmetic exposed.</h2>
              <p>
                This is not a static screenshot. It recomputes with your lens. Change a weight and
                this receipt changes with the board.
              </p>
            </div>
            {leader && (
              <div className="worked-example">
                <div className="worked-example__head">
                  <div>
                    <span className="eyebrow">Currently first · {profile.name}</span>
                    <h3>{leader.model.name}</h3>
                    <p>{leader.model.creator.name} · {leader.model.fullName}</p>
                  </div>
                  <div className="worked-example__final">
                    <span>Signal</span>
                    <strong>{formatScore(leader.score)}</strong>
                  </div>
                </div>
                <div className="worked-example__bar">
                  <span style={{ width: `${leader.rawScore}%`, background: 'var(--ink)' }} />
                  <span
                    style={{
                      width: `${Math.max(0, leader.rawScore - leader.score)}%`,
                      background: 'var(--rust)',
                    }}
                  />
                </div>
                <div className="worked-example__legend">
                  <span><i style={{ background: 'var(--ink)' }} /> score kept · {leader.score.toFixed(1)}</span>
                  <span><i style={{ background: 'var(--rust)' }} /> missing-data penalty · −{leader.missingPenalty.toFixed(1)}</span>
                  <span>raw weighted score · {leader.rawScore.toFixed(1)}</span>
                </div>
                <div className="worked-example__grid">
                  <div className="worked-example__formula">
                    <div><span>R</span><b>{leader.rawScore.toFixed(2)}</b></div>
                    <div><span>P</span><b>{Math.round(profile.coveragePenalty)}%</b></div>
                    <div><span>C</span><b>{formatPct(leader.coverage * 100)}</b></div>
                    <div><span>S</span><b>{formatScore(leader.score)}</b></div>
                  </div>
                  <div className="worked-example__contributions">
                    <span className="eyebrow">Largest contributions</span>
                    {topContributions.map(({ dimension, result }) => (
                      <div className="worked-contribution" key={dimension.id}>
                        <span>{dimension.label}</span>
                        <ScoreBar value={result.score ?? 0} color={dimension.color} />
                        <b>{formatPct(result.weightShare, 0)}</b>
                        <small>+{result.finalContribution.toFixed(2)}</small>
                      </div>
                    ))}
                    {!topContributions.length && (
                      <p className="muted">No active dimension has evidence under this lens.</p>
                    )}
                  </div>
                </div>
                <div className="worked-example__foot">
                  <EvidenceBadge coverage={leader.coverage} />
                  <span>
                    {leader.availableMetricCount} of {leader.totalMetricCount} benchmark inputs
                    reported. Missing inputs reduce coverage; they are never filled with cohort
                    averages.
                  </span>
                  <a href={`/model/${leader.model.slug}`} className="text-link">
                    Open the full receipt
                    <ArrowUpRight size={12} />
                  </a>
                </div>
              </div>
            )}
            <div className="method-callout">
              <Eye size={16} />
              <p>
                A score of 74 is not “74% intelligent.” It means this model sits at the 74th
                percentile of this cohort on the blend of evidence you selected. The unit is
                relative position, not intelligence.
              </p>
            </div>
          </section>

          <section className="method-section" id="dimensions">
            <div className="method-section__head">
              <SectionLabel index="03">Dimensions</SectionLabel>
              <h2>{DIMENSIONS.length} lenses. No universal answer.</h2>
              <p>
                Each dimension is a small bundle of related evidence. The table shows your current
                weight, its normalised share, and the leader under that dimension alone. Open a
                dimension in the studio to weight its benchmarks individually.
              </p>
            </div>
            <div className="dimension-method-table">
              <div className="dimension-method-table__head">
                <span>Dimension</span>
                <span>Question it asks</span>
                <span>Your share</span>
                <span>Leader</span>
              </div>
              {GROUP_ORDER.map((group) => (
                <div className="dimension-method-group" key={group}>
                  <div className="dimension-method-group__head">
                    <span
                      className="dimension-method-group__swatch"
                      style={{ background: GROUP_META[group].color }}
                    />
                    {GROUP_META[group].label}
                    <small>{GROUP_META[group].description}</small>
                  </div>
                  {DIMENSIONS.filter((dimension) => dimension.group === group).map((dimension) => {
                    const best = [...scoreSet.results]
                      .filter((result) => result.dimensions[dimension.id].score != null)
                      .sort(
                        (a, b) =>
                          (b.dimensions[dimension.id].score ?? 0) -
                          (a.dimensions[dimension.id].score ?? 0),
                      )[0]
                    return (
                      <div className="dimension-method-row" key={dimension.id}>
                        <span className="dimension-method-row__label">
                          <i style={{ background: dimension.color }} />
                          {dimension.label}
                        </span>
                        <span className="dimension-method-row__question">{dimension.question}</span>
                        <span className="dimension-method-row__weight">
                          {formatPct(normalized[dimension.id], 0)}
                        </span>
                        <span className="dimension-method-row__leader">
                          {best ? (
                            <>
                              {best.model.name}
                              <b>{Math.round(best.dimensions[dimension.id].score ?? 0)}</b>
                            </>
                          ) : (
                            <span className="muted">no evidence</span>
                          )}
                        </span>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
            <div className="method-inline-actions">
              <button type="button" className="text-link" onClick={onOpenStudio}>
                <SlidersHorizontal size={12} />
                Change these weights
              </button>
              <a href="/data" className="text-link">
                See benchmark-to-dimension mapping
                <ArrowRight size={12} />
              </a>
            </div>
          </section>

          <section className="method-section" id="evidence">
            <div className="method-section__head">
              <SectionLabel index="04">Evidence</SectionLabel>
              <h2>Not all numbers are the same kind of number.</h2>
              <p>
                Signal uses {scoredMetricCount} scored metrics from {metricCount} catalogued
                signals. Each carries a provenance class. The class changes how you should read it;
                it does not change the percentile maths.
              </p>
            </div>
            <div className="provenance-grid">
              {(Object.keys(PROVENANCE) as MetricKind[]).map((kind) => {
                const meta = PROVENANCE[kind]
                return (
                  <article className="provenance-card" key={kind}>
                    <ProvenanceBadge kind={kind} short />
                    <h3>{meta.label}</h3>
                    <p>{meta.description}</p>
                  </article>
                )
              })}
            </div>
            <div className="private-only-note">
              <Lock size={18} />
              <div>
                <h3>Private benchmarks only</h3>
                <p>
                  Turn this on in the lens or in the direct benchmark mix to score only
                  controlled held-out evaluations, provider telemetry and modeled proxies. Public
                  benchmarks, human votes, list prices and model specs stay visible but do not
                  affect the score. Dimensions with no private evidence are dropped, and the
                  remaining dimension weights are renormalised so the board stays on a 100-point
                  scale.
                </p>
              </div>
            </div>
            <div className="evidence-rules">
              <div className="evidence-rule">
                <ShieldCheck size={18} />
                <h3>No borrowed scores.</h3>
                <p>
                  If a model has no LMArena row, its LMArena metrics stay blank. DesignArena is a
                  separate human signal and is scored independently. We do not substitute a
                  predecessor, a sibling variant or an average. {scoreSet.cohortSize - ratedCount} of{' '}
                  {scoreSet.cohortSize} configurations have no LMArena row;{' '}
                  {scoreSet.cohortSize - designRatedCount} have no DesignArena row.
                </p>
              </div>
              <div className="evidence-rule">
                <Scale size={18} />
                <h3>No zero-filling.</h3>
                <p>
                  Missing results reduce coverage and trigger the penalty you choose. They are
                  never entered as zero, which would confuse “not tested” with “tested badly.”
                </p>
              </div>
              <div className="evidence-rule">
                <Layers size={18} />
                <h3>No double counting.</h3>
                <p>
                  The AA Cyber Index is scored as one composite; CWE-Bench, DeepSEC and CyberGym
                  are shown for inspection but carry no extra weight inside it.
                </p>
              </div>
            </div>
          </section>

          <section className="method-section method-section--speed" id="speed">
            <div className="method-section__head">
              <SectionLabel index="05">Task time</SectionLabel>
              <h2>A task clock you can argue with.</h2>
              <p>
                Tokens per second is an input, not the answer. Signal scores modelled wall-clock
                time for a stated task: first-token latency, working and answer tokens, tool
                round-trips, command runs and retries. Change an assumption and the clock moves in
                the open.
              </p>
            </div>

            <div className="speed-trap">
              <div className="speed-trap__myth">
                <span className="eyebrow">What a single median hides</span>
                <div className="speed-trap__quote">
                  <span>{formatSpeed(exampleModel?.speed.median)} tok/s</span>
                  <p>One throughput input. Not the wait your task actually feels.</p>
                </div>
                <div className="speed-trap__numbers">
                  <div>
                    <span>Fastest endpoint</span>
                    <b>{exampleRange ? formatDuration(exampleRange.low) : 'unmeasured'}</b>
                  </div>
                  <div>
                    <span>Slowest endpoint</span>
                    <b>{exampleRange ? formatDuration(exampleRange.high) : 'unmeasured'}</b>
                  </div>
                  <div>
                    <span>Measured spread</span>
                    <b>{spreadLeader ? `${spreadLeader.spread.toFixed(1)}×` : 'not measured'}</b>
                  </div>
                </div>
                {spreadLeader && exampleRange && (
                  <p className="speed-trap__caption">
                    {spreadLeader.result.model.name}: the same standard task takes{' '}
                    {formatDuration(exampleRange.low)} to {formatDuration(exampleRange.high)}{' '}
                    depending on the endpoint.
                  </p>
                )}
              </div>

              <div className="speed-trap__math">
                <span className="eyebrow">The formula on the board</span>
                <div className="formula-block formula-block--dark">
                  <code>
                    T = TTFT × (1 + calls + commands) + (R + A) ÷ s + calls × t_tool + commands ×
                    t_cmd + ρ × subtotal
                  </code>
                </div>
                <div className="speed-trap__terms">
                  <div>
                    <b>TTFT</b>
                    <span>first token, applied once per model turn: the first call and each resume</span>
                  </div>
                  <div>
                    <b>R + A</b>
                    <span>4,000 working tokens plus 1,000 answer tokens</span>
                  </div>
                  <div>
                    <b>s</b>
                    <span>measured output throughput, tokens per second</span>
                  </div>
                  <div>
                    <b>tools / commands</b>
                    <span>4 × 6s round-trips and 2 × 3s runs</span>
                  </div>
                  <div>
                    <b>ρ</b>
                    <span>10% retry overhead on the whole subtotal</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="task-assumptions">
              <div className="task-assumptions__head">
                <span className="eyebrow">The Signal standard task</span>
                <p>
                  These are assumptions, not measurements. They are identical for every model, so
                  the comparison stays fair; the measured throughput and TTFT are the only
                  model-specific inputs.
                </p>
              </div>
              <div className="task-assumptions__grid">
                {TASK_ASSUMPTIONS.map((assumption) => (
                  <div className="task-assumption" key={assumption.label}>
                    <span>{assumption.label}</span>
                    <b>{assumption.value}</b>
                    <small>{assumption.note}</small>
                  </div>
                ))}
              </div>
            </div>

            {exampleClock && (
              <div className="speed-model-example">
                <div className="speed-model-example__head">
                  <div>
                    <span className="eyebrow">Worked calculation · {exampleModel?.name}</span>
                    <h3>Where the wait goes.</h3>
                  </div>
                  <InfoTip
                    label="Worked assumptions"
                    text="This uses the snapshot's model-level TTFT and median throughput, plus the Signal standard task. The range comes from measured endpoints where available. It is an illustration, not a measurement of your production traffic."
                  />
                </div>
                <div className="speed-model-example__rows">
                  <div>
                    <span>
                      First token + {exampleClock.profile.toolCalls + exampleClock.profile.commandRuns}{' '}
                      resumes
                    </span>
                    <b>{formatDuration(exampleClock.turnWait)}</b>
                  </div>
                  <div>
                    <span>
                      Decode {exampleClock.tokens.toLocaleString()} tokens at{' '}
                      {formatSpeed(exampleClock.throughput)} tok/s
                    </span>
                    <b>{formatDuration(exampleClock.decode)}</b>
                  </div>
                  <div>
                    <span>
                      {exampleClock.profile.toolCalls} tool calls ×{' '}
                      {exampleClock.profile.toolSeconds}s
                    </span>
                    <b>{formatDuration(exampleClock.tools)}</b>
                  </div>
                  <div>
                    <span>
                      {exampleClock.profile.commandRuns} command runs ×{' '}
                      {exampleClock.profile.commandSeconds}s
                    </span>
                    <b>{formatDuration(exampleClock.commands)}</b>
                  </div>
                  <div>
                    <span>
                      {Math.round(exampleClock.profile.retryRate * 100)}% retry overhead
                    </span>
                    <b>{formatDuration(exampleClock.retry)}</b>
                  </div>
                  <div className="speed-model-example__total">
                    <span>Signal task clock</span>
                    <b>{formatDuration(exampleClock.total)}</b>
                  </div>
                </div>
                <p className="speed-model-example__note">
                  The published decode-only task clock for this model is{' '}
                  <b>{formatDuration(exampleModel?.publishedTimePerTask)}</b>. It covers a
                  different, larger task set and excludes tool time, command runs, resume waits and
                  retries by construction. Neither number is “the truth”; they answer different
                  questions.
                </p>
              </div>
            )}

            <div className="method-callout method-callout--warning">
              <TriangleAlert size={16} />
              <p>
                <b>Task time is scored; throughput is not.</b> The speed dimension now uses the
                model-level task clock, where lower is better. Endpoint ranges and percentile
                bands are shown for context but are not scored, because the board needs one
                comparable point per model. The assumptions are visible above and editable in the
                calculator on every model page. TTFT is used as published; if a source's
                first-token time already includes hidden reasoning, the working-token term can
                overlap it. The clock is an argument, not a stopwatch.
              </p>
            </div>

            <div className="method-inline-actions">
              <a href={`/model/${exampleModel?.slug ?? ''}`} className="text-link">
                <Calculator size={12} />
                Open the task calculator
              </a>
              <span className="muted">
                Change provider, tokens, tools, commands and retries on any model page.
              </span>
            </div>
          </section>

          <section className="method-section" id="operating">
            <div className="method-section__head">
              <SectionLabel index="06">Operating data</SectionLabel>
              <h2>What it costs to keep the answer coming.</h2>
              <p>
                A rank is not a bill. Signal derives a subscription-equivalent from published list
                prices, counts measured endpoints instead of promising uptime, and shows latency
                bands next to the point estimate. Unmeasured stays blank.
              </p>
            </div>

            <div className="operating-method">
              <div className="operating-method__card">
                <span className="eyebrow">Subscription equivalent</span>
                <h3>Three usage tiers, one price list.</h3>
                <p>
                  Monthly spend is input tokens × input price plus output tokens × output price.
                  There are no cache discounts, retries, taxes or vendor-plan minimums. It is a
                  comparison unit, not a quote.
                </p>
                <div className="operating-tiers">
                  {USAGE_TIERS.map((tier) => (
                    <div
                      className={`operating-tier${tier.id === STANDARD_USAGE.id ? ' is-standard' : ''}`}
                      key={tier.id}
                    >
                      <span>
                        {tier.label}
                        <small>
                          {tier.inputTokens / 1_000_000}M in / {tier.outputTokens / 1_000_000}M out
                        </small>
                      </span>
                      <b>
                        {exampleModel && monthlyCost(exampleModel, tier) != null
                          ? formatUsd(monthlyCost(exampleModel, tier))
                          : '—'}
                      </b>
                      <em>/mo</em>
                    </div>
                  ))}
                </div>
                <p className="operating-method__note">
                  Example: {exampleModel?.name ?? 'the selected model'} at standard usage
                  {exampleMonthly != null ? ` · ${formatUsd(exampleMonthly)} per month` : ''}.
                  Tier volumes: 2M/0.5M, 10M/2.5M and 50M/10M input/output tokens.
                </p>
              </div>

              <div className="operating-method__card">
                <span className="eyebrow">Availability</span>
                <h3>Coverage is not uptime.</h3>
                <p>
                  We count provider rows in the snapshot, flag whether a first-party endpoint was
                  measured, and note whether open weights make self-hosting possible. We do not
                  infer service-level agreements from a provider list.
                </p>
                <dl className="operating-facts">
                  <div>
                    <dt>Measured endpoints</dt>
                    <dd>{exampleAvailability?.endpoints ?? 'unmeasured'}</dd>
                  </div>
                  <div>
                    <dt>First-party endpoint</dt>
                    <dd>
                      {exampleAvailability?.firstParty == null
                        ? 'unmeasured'
                        : exampleAvailability.firstParty
                          ? 'measured'
                          : 'not measured'}
                    </dd>
                  </div>
                  <div>
                    <dt>Self-hostable</dt>
                    <dd>{exampleAvailability?.selfHostable ? 'yes · open weights' : 'no'}</dd>
                  </div>
                  <div>
                    <dt>Highest provider context</dt>
                    <dd>{formatContext(exampleAvailability?.maxProviderContext)}</dd>
                  </div>
                </dl>
                <p className="operating-method__note">
                  {exampleAvailability?.detail ?? 'No provider table in this snapshot.'}
                </p>
              </div>

              <div className="operating-method__card">
                <span className="eyebrow">Latency and time ranges</span>
                <h3>A point estimate with its edges.</h3>
                <p>
                  Task-time ranges come from measured endpoints when two or more exist. Otherwise
                  Signal uses the model’s p05/p95 throughput and TTFT to show a response band. The
                  score uses the point estimate; the range is context, not a confidence interval.
                </p>
                <dl className="operating-facts">
                  <div>
                    <dt>Example model</dt>
                    <dd>{exampleModel?.name ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Endpoint range</dt>
                    <dd>
                      {exampleRange
                        ? `${formatDuration(exampleRange.low)}–${formatDuration(exampleRange.high)}`
                        : 'unmeasured'}
                    </dd>
                  </div>
                  <div>
                    <dt>Task-clock point</dt>
                    <dd>{exampleClock ? formatDuration(exampleClock.total) : '—'}</dd>
                  </div>
                  <div>
                    <dt>TTFT p05–p95</dt>
                    <dd>
                      {formatMs(exampleModel?.ttft.p05)}–{formatMs(exampleModel?.ttft.p95)}
                    </dd>
                  </div>
                  <div>
                    <dt>Throughput p05–p95</dt>
                    <dd>
                      {formatSpeed(exampleModel?.speed.p05)}–{formatSpeed(exampleModel?.speed.p95)}{' '}
                      tok/s
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="method-callout">
              <Info size={16} />
              <p>
                <b>What is not modelled:</b> prompt caching, batch discounts, committed-use
                contracts, regional price differences, failed-call billing, taxes and vendor
                subscription minimums. The monthly figure is a like-for-like list-price equivalent,
                useful for comparing models, not for signing a purchase order.
              </p>
            </div>
          </section>

          <section className="method-section" id="human">
            <div className="method-section__head">
              <SectionLabel index="07">Human signal</SectionLabel>
              <h2>People are a benchmark, not an oracle.</h2>
              <p>
                LMArena and DesignArena ratings come from blind pairwise votes. They capture
                preference under real prompts and rendered outputs, including style, clarity,
                usefulness and design. They do not isolate correctness.
              </p>
            </div>
            <div className="human-method">
              <div className="human-method__column">
                <h3>What we do</h3>
                <ul className="method-list">
                  <li>Match Arena rows to the model, variant and snapshot date. No fuzzy inheritance.</li>
                  <li>Show the rating, 95% interval, vote count and category breakdown in the receipt.</li>
                  <li>Keep human preference as its own dimension, plus coding, design and multi-turn trust submetrics.</li>
                  <li>Treat DesignArena as design preference, not a correctness test: its six boards are separate inputs and a missing row stays unrated.</li>
                  <li>Flag the {scoreSet.cohortSize - ratedCount} configurations with no matched LMArena row and the {scoreSet.cohortSize - designRatedCount} with no DesignArena row as unrated, not average.</li>
                </ul>
              </div>
              <div className="human-method__column">
                <h3>What we refuse to claim</h3>
                <ul className="method-list method-list--refuse">
                  <li>That a vote is a controlled experiment. It is noisy, self-selected and style-sensitive.</li>
                  <li>That a high Arena score means factual accuracy. Preference and correctness diverge.</li>
                  <li>That a confidence interval is a ranking. Overlapping intervals are not a verdict.</li>
                  <li>That an unmatched model is worse. It is simply unmeasured here.</li>
                </ul>
              </div>
            </div>
            <div className="human-gap-note">
              <div>
                <span className="eyebrow">The taste gap</span>
                <p>
                  The Human gap chart plots Arena percentile against benchmark percentile. Points
                  above the diagonal are human favourites that benchmarks undersell; points below
                  win evaluations but not the room. Neither position is “right.”
                </p>
              </div>
              <a href="/" className="button button--ghost">
                Open the Human gap chart
                <ArrowRight size={13} />
              </a>
            </div>
          </section>

          <section className="method-section" id="presets">
            <div className="method-section__head">
              <SectionLabel index="08">Profiles</SectionLabel>
              <h2>Eight starting points. All editable.</h2>
              <p>
                A preset is a starting weight vector plus a coverage penalty, voice preference and
                benchmark emphasis. Applying one never locks the sliders; every category, parameter
                and benchmark weight remains yours to change. Fine-tune offers two views of the same
                lens: the category and parameter hierarchy, or a direct benchmark mix where every
                scored benchmark carries a global share.
              </p>
            </div>
            <div className="preset-method-grid">
              {PROFILE_PRESETS.map((preset) => {
                const top = presetSummary(preset.weights)
                return (
                  <article className="preset-method-card" key={preset.id}>
                    <div className="preset-method-card__head">
                      <span className="eyebrow">{preset.kicker}</span>
                      <h3>{preset.name}</h3>
                      <p>{preset.description}</p>
                    </div>
                    <div className="preset-method-card__weights">
                      {top.map((dimension) => (
                        <span key={dimension.id}>
                          <i style={{ background: dimension.color }} />
                          {dimension.shortLabel}
                        </span>
                      ))}
                    </div>
                    <span className="preset-method-card__penalty">
                      {preset.coveragePenalty}% missing-data penalty
                    </span>
                  </article>
                )
              })}
            </div>
            <div className="method-inline-actions">
              <button type="button" className="button button--acid" onClick={onOpenStudio}>
                <Sparkles size={14} />
                Build a custom lens
              </button>
              <span className="muted">Auto-saved locally. No account, no tracking.</span>
            </div>
          </section>

          <section className="method-section" id="limits">
            <div className="method-section__head">
              <SectionLabel index="09">Limits</SectionLabel>
              <h2>What this leaderboard cannot tell you.</h2>
              <p>
                A transparent method does not make the underlying evidence perfect. These are the
                compromises we know about.
              </p>
            </div>
            <div className="limits-list">
              <div className="limit-item">
                <span>01</span>
                <div>
                  <h3>An {scoreSet.cohortSize}-configuration cohort is a room, not the world.</h3>
                  <p>
                    Percentiles are relative to this frontier snapshot. A new model, a missing
                    model or a different inclusion rule can move every score.
                  </p>
                </div>
              </div>
              <div className="limit-item">
                <span>02</span>
                <div>
                  <h3>Benchmarks are proxies, and some are contaminated.</h3>
                  <p>
                    Public test sets leak into training data. Harnesses differ. We use third-party
                    results as reported and label their provenance instead of pretending they are
                    Signal-run experiments.
                  </p>
                </div>
              </div>
              <div className="limit-item">
                <span>03</span>
                <div>
                  <h3>Provider telemetry is a sample, not a service-level agreement.</h3>
                  <p>
                    Throughput and TTFT vary by region, time of day, load, reasoning effort and
                    endpoint version. The snapshot is a frozen reading, not a promise about your
                    next call.
                  </p>
                </div>
              </div>
              <div className="limit-item">
                <span>04</span>
                <div>
                  <h3>Cost per task is modelled.</h3>
                  <p>
                    It assumes a token profile and list prices. Cache hits, batch discounts,
                    retries, tool calls and reasoning budgets change the real bill. The receipt
                    shows component costs where available.
                  </p>
                </div>
              </div>
              <div className="limit-item">
                <span>05</span>
                <div>
                  <h3>Weights are opinions, not measurements.</h3>
                  <p>
                    The score is sensitive to your weights. That is the point. The rank-stability
                    chart shows how fragile a placement is when those weights move.
                  </p>
                </div>
              </div>
              <div className="limit-item">
                <span>06</span>
                <div>
                  <h3>The snapshot goes stale.</h3>
                  <p>
                    The data is dated 10 November 2026. Arena and provider tables are live products;
                    model rankings can change between this build and your reading.
                  </p>
                </div>
              </div>
              <div className="limit-item">
                <span>07</span>
                <div>
                  <h3>Some benchmarks are modeled proxies.</h3>
                  <p>
                    Nine metrics are derived from other snapshot scores to fill gaps in this frozen
                    future cohort. They carry the Modeled badge and a stated formula. Use them as
                    directional comparisons, not official leaderboard results.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="method-section method-section--repro" id="reproduce">
            <div className="method-section__head">
              <SectionLabel index="10">Reproducibility</SectionLabel>
              <h2>Check our work.</h2>
              <p>
                The data page exposes the cohort, benchmark catalogue, coverage matrix and raw
                exports. The score code and data are in the same project; there is no hidden
                service in the loop.
              </p>
            </div>
            <div className="repro-grid">
              <div className="repro-card">
                <Database size={18} />
                <h3>{SNAPSHOT.modelCount} configurations · {SNAPSHOT.sources.length} sources</h3>
                <p>Artificial Analysis, LMArena and DesignArena snapshots, merged by explicit model mappings.</p>
                <a href="/data" className="text-link">Inspect the snapshot <ArrowRight size={12} /></a>
              </div>
              <div className="repro-card">
                <Zap size={18} />
                <h3>Deterministic board</h3>
                <p>
                  The score has no random component. Rank stability uses a seeded simulation from
                  your weight vector; the current rank is never altered.
                </p>
                <a href="/data" className="text-link">Download the data <ArrowRight size={12} /></a>
              </div>
              <div className="repro-card">
                <Check size={18} />
                <h3>{scoredMetricCount} scored inputs</h3>
                <p>
                  Every scored metric has a path, source URL, provenance class and sample note in
                  the catalogue. Display-only metrics are labelled.
                </p>
                <a href="/data" className="text-link">Open the catalogue <ArrowRight size={12} /></a>
              </div>
              <div className="repro-card">
                <Timer size={18} />
                <h3>Readings, not promises</h3>
                <p>
                  All rankings are conditional on the snapshot and your lens. Treat them as a
                  structured argument, not a final judgment.
                </p>
                <a href="/" className="text-link">Return to the board <ArrowRight size={12} /></a>
              </div>
            </div>
            <div className="method-disclaimer">
              <Info size={14} />
              <p>
                Signal is an independent prototype. It is not affiliated with Artificial Analysis,
                LMArena, or any model provider. Scores are editorial opinions made explicit and are
                not declarations of intelligence. Verify consequential choices against primary
                sources.
              </p>
            </div>
          </section>
        </main>

        <aside className="method-aside">
          <div className="method-aside__sticky">
            <span className="eyebrow">At a glance</span>
            <div className="method-aside__stat">
              <strong>{scoreSet.cohortSize}</strong>
              <span>configurations in the cohort</span>
            </div>
            <div className="method-aside__stat">
              <strong>{activeDimensions.length}</strong>
              <span>dimensions active in your lens</span>
            </div>
            <div className="method-aside__stat">
              <strong>{formatPct(summary.averageCoverage * 100)}</strong>
              <span>average evidence coverage</span>
            </div>
            <div className="method-aside__stat">
              <strong>{Math.round(profile.coveragePenalty)}%</strong>
              <span>missing-data penalty at full gap</span>
            </div>
            <div className="method-aside__note">
              <span className="eyebrow">Your lens</span>
              <strong>{profile.name}</strong>
              <p>
                {totalWeight.toFixed(0)} raw weight points. {activeDimensions.length} active
                dimensions. The score recomputes on every change.
              </p>
              <button type="button" className="button button--ghost button--wide" onClick={onOpenStudio}>
                <SlidersHorizontal size={13} />
                Edit the lens
              </button>
            </div>
            <div className="method-aside__links">
              <a href="/data">
                <Database size={13} />
                Data & sources
              </a>
              <a href="/">
                <Scale size={13} />
                Back to the board
              </a>
              <a href="/compare">
                <Layers size={13} />
                Compare models
              </a>
            </div>
            <div className="method-aside__formula">
              <span>S = R − R·P·(1−C)</span>
              <small>the formula, again</small>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
