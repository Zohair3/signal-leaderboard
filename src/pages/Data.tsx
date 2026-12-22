import { useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Database,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Info,
  Layers,
  Search,
  ShieldCheck,
  TriangleAlert,
  X,
} from 'lucide-react'
import {
  BENCHMARK_TIERS,
  DIMENSIONS,
  DIMENSION_BY_ID,
  METRICS,
  getMetricValue,
  type MetricDef,
} from '../lib/benchmarks'
import {
  formatContext,
  formatDate,
  formatDuration,
  formatPct,
  formatUsd,
} from '../lib/format'
import { MODELS, SNAPSHOT } from '../lib/models'
import {
  OPERATING_METHODS,
  STANDARD_USAGE,
  USAGE_TIERS,
  modelAvailability,
  modelTaskClock,
  monthlyCost,
  providerTimeSpread,
  taskCost,
} from '../lib/operations'
import type { Profile } from '../lib/profiles'
import type { ScoreSet } from '../lib/scoring'
import {
  CreatorGlyph,
  ProvenanceBadge,
  ScoreBar,
  SectionLabel,
  StatusChip,
} from '../components/ui'

type CoverageLevel = 'empty' | 'partial' | 'good' | 'full'

function coverageLevel(share: number): CoverageLevel {
  if (share <= 0.001) return 'empty'
  if (share < 0.6) return 'partial'
  if (share < 0.999) return 'good'
  return 'full'
}

function csvCell(value: unknown): string {
  const text = value == null ? '' : String(value)
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function downloadJson(filename: string, data: unknown) {
  downloadFile(filename, JSON.stringify(data, null, 2), 'application/json')
}

function downloadCsv(filename: string, rows: Array<Array<unknown>>) {
  const content = rows.map((row) => row.map(csvCell).join(',')).join('\n')
  downloadFile(filename, content, 'text/csv;charset=utf-8')
}

const SOURCE_DETAIL: Record<string, { role: string; covers: string; note: string }> = {
  'Artificial Analysis Intelligence Index v5.1': {
    role: 'Capability, agentic, science and professional-domain results',
    covers: `${MODELS.length} models ? 40+ benchmark signals`,
    note: 'Refreshed 22 December 2026 with Claude Opus 5.6, Claude Sonnet 5.6, Gemini Helium, Kimi K3.2 Flash, Muse Glimmer 1.5, SubQ Savant 1.5 and the remaining Muse Ember 1.1 efforts. v5.1 adds FrontierPhysics, upgrades AutomationBench-AA to 1.5 and GDP.pdf to v1.1, and moves Terminal-Bench from 4.0 to 4.1. It is a third-party composite and evaluation suite; normalised here, never re-labelled as our own test. AA retired earlier models from the index, so those rows carry no index and stay unrated on this metric rather than carrying a v5.0 score forward.',
  },
  'Artificial Analysis expanded benchmark suite': {
    role: 'Additional AA evaluations outside the Intelligence Index',
    covers: `10?${MODELS.length} models depending on evaluation`,
    note: 'HealthBench, MLCR-AA, VIALS-AA and MKA are scored. IFBench, Global-MMLU-Lite, MMLU-Pro, LiveCodeBench and AIME are display-only or modeled elsewhere; AA publishes no rows for this cohort on several of them. FrontierPhysics is inside the v5.1 index; ATLAS-Finance-AA and AA-CalendarBench have their own source entries.',
  },
  'Artificial Analysis Cyber Index v1': {
    role: 'Cyber Index and its three sub-benchmarks',
    covers: `${SNAPSHOT.coverage.cyber} models`,
    note: 'Coverage is thin. Sub-benchmarks are display-only to avoid double counting inside the composite.',
  },
  'Artificial Analysis provider benchmarks': {
    role: 'Throughput, TTFT, prices and provider endpoints',
    covers: `${SNAPSHOT.coverage.providers} models · 58 endpoints`,
    note: 'Endpoint-level telemetry, not a service-level guarantee. Duplicate providers can be different variants.',
  },
  'AfterQuery CrossSearch': {
    role: 'Agentic cross-referencing of local files against live web evidence',
    covers: `${MODELS.filter((model) => model.scores.crossSearch != null).length} models · 100 tasks · pass^3`,
    note: 'Independent AfterQuery evaluation. Only exact published model names are mapped; unmatched models stay unrated, and a measured 0% is retained.',
  },
  'GameFeel Benchmark v1.5': {
    role: 'Game development creativity, balance and coding on 12 unpublished games',
    covers: `${MODELS.filter((model) => model.scores.gamefeel != null).length} models · 12 games · 7 areas`,
    note: 'The overall v1.5 average out of 100. Exact effort matches are mapped, including Fable 5.2 High and Gemini 4 Hydrogen High. Missing configurations stay unrated.',
  },
  'LiveBench 2.0': {
    role: 'Agentic, coding, reasoning, browser, data-analysis, research and design suites',
    covers: `${MODELS.filter((model) => model.scores.livebench.overall != null).length} models ? 7 suites`,
    note: '16 December 2026 release, table refreshed 22 December 2026 with Claude Opus 5.6, Claude Sonnet 5.6 and Gemini Helium. Overall is the LiveBench 2.0 weighted mean: long agentic 2?, coding and design 1.5?, the rest 1?. Exact configurations are mapped including GPT-6.3 Astra, Mistral 5 Flash and Nano, DeepSeek V4.1 Flash 1214, Muse Ember 1.1, Qwen4 35B and Gemini 4 Neon. Earlier release values remain where a model was not re-run.',
  },
  'FrontierMemory v1.1': {
    role: 'Memory generation from past agent trajectories, scored by downstream task solve rate',
    covers: `${MODELS.filter((model) => model.scores.frontierMemory != null).length} models ? 15 tasks ? 3 runs`,
    note: 'Letta-run benchmark read 18 December 2026. Only the Letta Dream rows are mapped; exact configurations include GPT-6.3 Astra Max, DeepSeek V4.1 Flash 1214 Max, Fable 5.2 Max and GLM-5.4 Max. Grok 4.7 is attached to High; the old Xhigh value is cleared.',
  },
  'Xplore RWE-bench': {
    role: 'Real-world mechanical, electrical and aerospace engineering tasks',
    covers: `${MODELS.filter((model) => model.scores.rweBench != null).length} models ? 20 tasks ? 3 domains`,
    note: 'Published 12 December 2026. Native harness at the model\'s stated effort, graded by deterministic verifiers with no LLM judge. GPT-6.3 Astra Max leads at 76%. Effort matches are exact: Gemini 4 Neon, 4 Hydrogen and 4 Argon use their High rows.',
  },
  'PromptArmor FrontierBreach': {
    role: 'Indirect prompt-injection attack success rate in enterprise workflows',
    covers: `${MODELS.filter((model) => model.scores.frontierBreach != null).length} models · 22-model source leaderboard · k=5`,
    note: 'Attack success rate: lower is better. All source rows are at medium effort. The source leaderboard predates GPT-6.2 Astra, GPT-6.2 Sol and Gemini 4 Neon, so those stay unrated here.',
  },
  'Ramp Labs SWE-Bench v2': {
    role: 'Production software engineering tasks graded by LLM judges',
    covers: `${MODELS.filter((model) => model.scores.sweBenchV2 != null).length} models · 500 tasks · pass@1`,
    note: 'Each row is a model in its native harness at high effort, not a neutral model-only run. LLM judges compare the candidate patch with the engineer-reviewed patch; repository tests are not used.',
  },
  'Scale Labs MCP Atlas': {
    role: 'Multi-step tool use across real Model Context Protocol servers',
    covers: `${MODELS.filter((model) => model.scores.mcpAtlas != null).length} models · 1,000 tasks · 36 servers`,
    note: 'Scale Labs’ default-configuration pass rate. Only exact published rows are mapped; Muse Spark Open is not mapped because Scale publishes Muse Spark and Muse Spark 1.1.',
  },
  LisanBench: {
    role: 'Word-chain planning, vocabulary depth and constraint adherence',
    covers: `${MODELS.filter((model) => model.scores.lisanBench != null).length} models · 50 words · 3 trials`,
    note: 'Leaderboard read 17 November 2026. Exact effort rows are mapped across every published level; Max rows absent from the source stay unrated. The asterisk on Muse Wonder Full marks an incomplete run (49/50 words, 134/150 trials). Chains are validated against a pinned SCOWL dictionary, with no LLM judge.',
  },
  'Arena text leaderboard (style-controlled)': {
    role: 'Human preference ratings and category Elo',
    covers: `${SNAPSHOT.coverage.arena} models`,
    note: 'Snapshot 20 December 2026. Blind pairwise votes, matched by explicit model name. Gemini Helium, Mistral 5 Flash and Mistral 5 Nano were added; Muse Ember now appears as Muse Ember 1.0 (Max). Claude Opus 5.6, Claude Sonnet 5.6, Kimi K3.2 Flash, Muse Glimmer 1.5 and SubQ Savant 1.5 are not yet on the text board. DeepSeek V4.1 Flash 1017 keeps its older October row because LMArena no longer lists that name.',
  },
  'DesignArena (Intelligence.ai)': {
    role: 'Human preference for generated websites, web apps, full-stack builds, games and 3D scenes',
    covers: `${SNAPSHOT.coverage.design} configurations ? 6 leaderboards`,
    note: 'Read 22 December 2026. Blind pairwise votes with a Bradley-Terry Elo. One family-level entry is attached to the highest effort row (Gemini 4 Carbon, Hydrogen, Neon and Argon at their top variant; GPT-6.2 Astra and Sol at Max; Claude Opus 5.6 and Sonnet 5.6 on Game Dev only). Gemini Helium and Muse Glimmer 1.5 were added; Mistral 5 Flash and Nano now appear on Overall, Website, Game Dev and 3D. Muse Wonder Full and Muse Wonder have separate entries.',
  },
  'Anthropic Claude Fable 5.2 and Mythos 5.2': {
    role: 'Claude Fable 5.2 and Mythos 5.2 specs, vendor benchmarks and pricing',
    covers: '2 model families',
    note: 'Vendor-run benchmarks are labelled; independent AA scores are a separate source. Mythos is restricted to verified organizations.',
  },
  'Meta Muse Ember': {
    role: 'Muse Ember specs, vendor benchmarks and pricing',
    covers: '1 model family',
    note: 'The launch table mixes Meta-run and AA-run results; provenance is labelled per metric.',
  },
  'Thinking Machines Inkling 2 Small': {
    role: 'Inkling 2 Small specs, vendor benchmarks and pricing',
    covers: '1 model',
    note: 'Weights were pending at the previous snapshot. AA now lists the model as open weights under Apache 2.0, so the row is updated to open in this snapshot.',
  },
  'Moonshot Kimi K3.1 Pro weights': {
    role: 'Kimi K3.1 Pro open-weights release',
    covers: '1 model',
    note: 'Weights published on 5 Nov 2026; the model row is updated to open weights.',
  },
  'BenchFlow FrontierPhysics': {
    role: 'End-to-end physics research with literature review, simulations and a manuscript',
    covers: `${MODELS.filter((model) => model.scores.frontierPhysics != null).length} models ? 54 tasks ? 3 runs`,
    note: 'New in AA Intelligence Index v5.1 at 10% weight, replacing CritPt v2 Hard. AA runs 54 of the 56 BenchFlow tasks (excluding two GPU-dependent tasks) across nine domains, three times each, and grades manuscripts with three GPT-6 Luna reviewers. A run scores zero unless the verifier and every blocking criterion pass.',
  },
  'Handshake AI ATLAS-Finance-AA': {
    role: 'Investment-banking Excel modeling inside a simulated firm',
    covers: `${MODELS.filter((model) => model.scores.atlasFinance != null).length} models ? 100 tasks ? 3 attempts`,
    note: 'Launched 14 December 2026. Pass Rate is the share of attempts meeting every critical rubric check with no penalty; 50 public and 50 held-out tasks. The best score is 29.3% while the same model earns 73.6% of rubric weight, so failures are often real analysis errors rather than total misses.',
  },
  'AA-CalendarBench v0.1': {
    role: 'Calendar management and email follow-ups across a busy working day',
    covers: `${MODELS.filter((model) => model.scores.calendarBench != null).length} models ? 13 scenarios ? 5 runs`,
    note: 'Published 10 December 2026. The model works as an assistant in a calendar/email sandbox and must resolve clashes, moved meetings and other changes. Pass^5 counts a scenario only when all five runs score at least 90% of its points with no hard fail.',
  },
  'GDPx (SemiAnalysis)': {
    role: 'Economic value of model work on real professional tasks',
    covers: `${MODELS.filter((model) => model.scores.gdpX != null).length} models shown on the public headline list`,
    note: 'Read 22 December 2026. Only the models on the public headline list are scored; models outside that list stay unrated rather than carrying an older reading. Claude Opus 5.6 leads at 33.7. GPT-Ada appears on the GDPx list but is excluded from the Signal cohort as an invite-only preview; DeepSeek V4.1 Flash 1017 was removed from the public list and its older value cleared.',
  },

}

function pearsonCorrelation(pairs: Array<[number, number]>): number | null {
  if (pairs.length < 5) return null
  const n = pairs.length
  const meanX = pairs.reduce((sum, [x]) => sum + x, 0) / n
  const meanY = pairs.reduce((sum, [, y]) => sum + y, 0) / n
  let numerator = 0
  let denominatorX = 0
  let denominatorY = 0
  for (const [x, y] of pairs) {
    const dx = x - meanX
    const dy = y - meanY
    numerator += dx * dy
    denominatorX += dx * dx
    denominatorY += dy * dy
  }
  if (denominatorX <= 0 || denominatorY <= 0) return null
  return numerator / Math.sqrt(denominatorX * denominatorY)
}

function DimensionAgreementMatrix({ scoreSet }: { scoreSet: ScoreSet }) {
  const matrix = useMemo(
    () =>
      DIMENSIONS.map((row) =>
        DIMENSIONS.map((column) => {
          if (row.id === column.id) return 1
          const pairs = scoreSet.results
            .map((result) => {
              const x = result.dimensions[row.id].score
              const y = result.dimensions[column.id].score
              return x == null || y == null ? null : ([x, y] as [number, number])
            })
            .filter((pair): pair is [number, number] => pair != null)
          return pearsonCorrelation(pairs)
        }),
      ),
    [scoreSet],
  )

  const pairs = useMemo(() => {
    const values: Array<{
      a: (typeof DIMENSIONS)[number]
      b: (typeof DIMENSIONS)[number]
      r: number
    }> = []
    DIMENSIONS.forEach((a, rowIndex) => {
      DIMENSIONS.slice(rowIndex + 1).forEach((b, offset) => {
        const r = matrix[rowIndex][rowIndex + 1 + offset]
        if (r != null) values.push({ a, b, r })
      })
    })
    return values
  }, [matrix])

  const redundant = [...pairs].sort((a, b) => b.r - a.r).slice(0, 3)
  const complementary = pairs.filter((pair) => pair.r < 0).sort((a, b) => a.r - b.r).slice(0, 3)

  return (
    <div className="agreement-matrix">
      <div className="agreement-matrix__head">
        <div>
          <span className="eyebrow">Benchmark agreement</span>
          <h3>Which dimensions say the same thing?</h3>
          <p>
            Pearson correlation between dimension scores across the cohort under the current lens.
            Positive values mean the dimensions tend to rank models the same way; negative values
            mean they disagree. Shared inputs make some correlation expected.
          </p>
        </div>
        <div className="agreement-legend">
          <span>
            <i className="agreement-swatch agreement-swatch--neg" /> negative
          </span>
          <span>
            <i className="agreement-swatch agreement-swatch--zero" /> independent
          </span>
          <span>
            <i className="agreement-swatch agreement-swatch--pos" /> redundant
          </span>
        </div>
      </div>
      <div className="agreement-matrix__scroll">
        <table className="agreement-table">
          <thead>
            <tr>
              <th scope="col">Dimension</th>
              {DIMENSIONS.map((dimension) => (
                <th key={dimension.id} scope="col" title={dimension.label}>
                  {dimension.shortLabel}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DIMENSIONS.map((row, rowIndex) => (
              <tr key={row.id}>
                <th scope="row" title={row.label}>
                  {row.shortLabel}
                </th>
                {DIMENSIONS.map((column, columnIndex) => {
                  const value = matrix[rowIndex][columnIndex]
                  const diagonal = row.id === column.id
                  const strength = value == null ? 0 : Math.abs(value)
                  const strong = strength > 0.55
                  const color =
                    value == null
                      ? 'var(--paper-sunk)'
                      : strong
                        ? value >= 0
                          ? 'var(--heatmap-positive)'
                          : 'var(--heatmap-negative)'
                        : `color-mix(in srgb, ${
                            value >= 0 ? 'var(--teal)' : 'var(--rust)'
                          } ${Math.round(strength * 55)}%, var(--paper-raised))`
                  return (
                    <td
                      key={column.id}
                      className={diagonal ? 'is-diagonal' : undefined}
                      style={{
                        background: color,
                        color: strong ? 'var(--on-dark)' : 'var(--ink-2)',
                      }}
                      title={
                        value == null
                          ? `${row.label} × ${column.label}: not enough shared models`
                          : `${row.label} × ${column.label}: r = ${value.toFixed(2)}`
                      }
                    >
                      {value == null ? '—' : diagonal ? '1.00' : value.toFixed(2)}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="agreement-pairs">
        <div>
          <span className="eyebrow">Most redundant</span>
          {redundant.map((pair) => (
            <span key={`${pair.a.id}-${pair.b.id}`}>
              <b>
                {pair.a.shortLabel} × {pair.b.shortLabel}
              </b>
              <em>{pair.r.toFixed(2)}</em>
            </span>
          ))}
        </div>
        <div>
          <span className="eyebrow">Most complementary</span>
          {complementary.length ? (
            complementary.map((pair) => (
              <span key={`${pair.a.id}-${pair.b.id}`}>
                <b>
                  {pair.a.shortLabel} × {pair.b.shortLabel}
                </b>
                <em>{pair.r.toFixed(2)}</em>
              </span>
            ))
          ) : (
            <span>
              <b>No negative pairs</b>
              <em>—</em>
            </span>
          )}
        </div>
      </div>
      <p className="agreement-matrix__note">
        Correlation is descriptive, not causal. A high value does not mean either dimension is
        wrong; it means they add less independent information in this cohort. Shared inputs and
        modeled proxies can inflate a correlation, so this is not independent validation.
        Dimensions with fewer than five shared models are shown as “—”.
      </p>
    </div>
  )
}

function CoverageHeatmap({ scoreSet }: { scoreSet: ScoreSet }) {
  const [hovered, setHovered] = useState<string | null>(null)
  const dimensionCounts = useMemo(
    () =>
      Object.fromEntries(
        DIMENSIONS.map((dimension) => [
          dimension.id,
          scoreSet.results.filter(
            (result) => result.dimensions[dimension.id].evidence > 0,
          ).length,
        ]),
      ),
    [scoreSet],
  )

  return (
    <div className="coverage-heatmap">
      <div className="coverage-heatmap__head">
        <div>
          <span className="eyebrow">Coverage matrix</span>
          <h3>Where the evidence exists.</h3>
          <p>
            One row per model, one column per scoring dimension. A filled cell means at least one
            underlying benchmark was reported. It does not mean the model is good.
          </p>
        </div>
        <div className="coverage-legend">
          {(['empty', 'partial', 'good', 'full'] as CoverageLevel[]).map((level) => (
            <span key={level}>
              <i className={`coverage-swatch coverage-swatch--${level}`} />
              {level === 'empty'
                ? 'none'
                : level === 'partial'
                  ? '<60%'
                  : level === 'good'
                    ? '60–99%'
                    : 'all inputs'}
            </span>
          ))}
        </div>
      </div>
      <div className="coverage-heatmap__scroll">
        <table className="coverage-matrix">
          <thead>
            <tr>
              <th scope="col">Model</th>
              {DIMENSIONS.map((dimension) => (
                <th scope="col" key={dimension.id} title={dimension.label}>
                  <span>{dimension.shortLabel.slice(0, 4)}</span>
                </th>
              ))}
              <th scope="col">Inputs</th>
            </tr>
          </thead>
          <tbody>
            {scoreSet.results.map((result) => (
              <tr key={result.model.slug}>
                <th scope="row">
                  <a href={`/model/${result.model.slug}`}>
                    <CreatorGlyph creator={result.model.creator} size="sm" />
                    <span>{result.model.name}</span>
                  </a>
                </th>
                {DIMENSIONS.map((dimension) => {
                  const cell = result.dimensions[dimension.id]
                  const level = coverageLevel(cell.evidence)
                  const key = `${result.model.slug}-${dimension.id}`
                  return (
                    <td key={dimension.id}>
                      <a
                        href={`/model/${result.model.slug}`}
                        className={`coverage-cell coverage-cell--${level}${
                          hovered === key ? ' is-hovered' : ''
                        }`}
                        title={`${result.model.name} · ${dimension.label}: ${
                          cell.score == null
                            ? 'no evidence'
                            : `${Math.round(cell.score)} percentile, ${formatPct(cell.evidence * 100)} of within-dimension inputs`
                        }`}
                        aria-label={`${result.model.name}, ${dimension.label}, ${
                          cell.score == null
                            ? 'no evidence'
                            : `${Math.round(cell.score)} percentile with ${formatPct(
                                cell.evidence * 100,
                              )} input coverage`
                        }`}
                        onMouseEnter={() => setHovered(key)}
                        onMouseLeave={() => setHovered(null)}
                      >
                        {cell.score != null && (
                          <span>{Math.round(cell.evidence * 100)}</span>
                        )}
                      </a>
                    </td>
                  )
                })}
                <td className="coverage-matrix__inputs">
                  {result.availableMetricCount}/{result.totalMetricCount}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Models with evidence</th>
              {DIMENSIONS.map((dimension) => (
                <td key={dimension.id}>{dimensionCounts[dimension.id]}</td>
              ))}
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <span className="scroll-cue coverage-heatmap__swipe" aria-hidden="true">
        Swipe to see all {DIMENSIONS.length} dimensions →
      </span>
      <p className="coverage-heatmap__note">
        Numbers inside cells show the share of that dimension’s inputs that were reported. A
        percentile score is only computed from the reported inputs; missing inputs reduce the
        score’s coverage, not the model’s value.
      </p>
    </div>
  )
}

function BenchmarkCatalog({ initialQuery = '' }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery)
  const [dimension, setDimension] = useState('all')
  const [kind, setKind] = useState('all')

  const rows = useMemo(
    () =>
      Object.values(METRICS).filter((metric) => {
        if (dimension !== 'all' && metric.dimension !== dimension) return false
        if (kind !== 'all' && metric.kind !== kind) return false
        if (!query.trim()) return true
        const haystack = [
          metric.label,
          metric.benchmark,
          metric.source,
          metric.description,
          metric.dimension,
        ]
          .join(' ')
          .toLowerCase()
        return haystack.includes(query.trim().toLowerCase())
      }),
    [query, dimension, kind],
  )

  const catalogRows = (metrics: MetricDef[]) =>
    metrics.map((metric) => ({
      ...metric,
      coverage: MODELS.filter((model) => getMetricValue(model, metric) != null).length,
    }))

  const exportCatalog = () => {
    const data = catalogRows(Object.values(METRICS)).map((metric) => ({
      id: metric.id,
      label: metric.label,
      dimension: metric.dimension,
      benchmark: metric.benchmark,
      provenance: metric.kind,
      source: metric.source,
      sourceUrl: metric.sourceUrl,
      unit: metric.unit,
      better: metric.better,
      withinDimensionWeight: metric.weight,
      tier: metric.tier ?? 'core',
      released: metric.released ?? null,
      isNew: metric.isNew ?? false,
      scored: metric.scored !== false,
      sample: metric.sample,
      description: metric.description,
      caveat: metric.caveat ?? null,
      path: metric.path,
      coverage: metric.coverage,
    }))
    downloadJson('signal-benchmark-catalog.json', data)
  }

  return (
    <div className="benchmark-catalog">
      <div className="benchmark-catalog__head">
        <div>
          <span className="eyebrow">Signal catalogue</span>
          <h3>{Object.keys(METRICS).length} signals, each with a source.</h3>
          <p>
            Some benchmarks appear in more than one dimension. Each dimension uses them
            independently, so a result can inform both a broad and a domain lens; your dimension
            weights decide the total influence. The weight shown is the default within-dimension
            emphasis, not a fixed rule. In Fine-tune → Benchmark mix you can also give any scored
            benchmark a global share of the total score; category and parameter splits are derived
            from that mix.
          </p>
        </div>
        <button type="button" className="button button--ghost" onClick={exportCatalog}>
          <FileJson size={14} />
          Export catalogue
        </button>
      </div>
      <div className="catalog-filters">
        <div className="filter-search">
          <Search size={14} />
          <input
            type="search"
            placeholder="Search benchmark, source or description…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search benchmark catalogue"
          />
          {query && (
            <button
              type="button"
              className="filter-search__clear"
              onClick={() => setQuery('')}
              aria-label="Clear catalogue search"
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
        <label className="filter-select">
          <span>Provenance</span>
          <select value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="all">All classes</option>
            <option value="public">Public benchmark</option>
            <option value="controlled">Controlled evaluation</option>
            <option value="independent">Independent evaluation</option>
            <option value="human">Human vote</option>
            <option value="provider">Provider telemetry</option>
            <option value="price">List price</option>
            <option value="spec">Model spec</option>
            <option value="composite">Composite index</option>
            <option value="modeled">Modeled proxy</option>
          </select>
        </label>
        <span className="catalog-filters__count">{rows.length} shown</span>
      </div>
      <div className="catalog-table-wrap">
        <table className="catalog-table">
          <thead>
            <tr>
              <th scope="col">Signal</th>
              <th scope="col">Dimension</th>
              <th scope="col">Provenance</th>
              <th scope="col">Coverage</th>
              <th scope="col">Default weight</th>
              <th scope="col">Sample</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((metric) => {
              const coverage = MODELS.filter(
                (model) => getMetricValue(model, metric) != null,
              ).length
              const dimensionDef = DIMENSION_BY_ID[metric.dimension]
              return (
                <tr key={metric.id}>
                  <th scope="row">
                    <span className="catalog-table__label">
                      {metric.label}
                      <span className={`tier-badge tier-badge--${metric.tier ?? 'core'}`}>
                        {BENCHMARK_TIERS[metric.tier ?? 'core'].short}
                      </span>
                      {metric.isNew && <span className="tiny-tag">new</span>}
                      {metric.scored === false && <span className="tiny-tag">display only</span>}
                    </span>
                    <small>{metric.description}</small>
                  </th>
                  <td>
                    <span className="catalog-table__dimension">
                      <i style={{ background: dimensionDef.color }} />
                      {dimensionDef.shortLabel}
                    </span>
                  </td>
                  <td>
                    <ProvenanceBadge kind={metric.kind} short />
                  </td>
                  <td>
                    <span className="catalog-coverage">
                      <ScoreBar
                        value={(coverage / MODELS.length) * 100}
                        color={coverage / MODELS.length > 0.75 ? 'var(--olive)' : 'var(--rust)'}
                      />
                      <b>{coverage}/{MODELS.length}</b>
                    </span>
                  </td>
                  <td>
                    {metric.scored === false ? (
                      <span className="muted">not scored</span>
                    ) : (
                      <span>{metric.weight.toFixed(2)}</span>
                    )}
                  </td>
                  <td>{metric.sample}</td>
                  <td>
                    <a
                      href={metric.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="catalog-source"
                    >
                      {metric.source}
                      <ExternalLink size={10} />
                    </a>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <div className="catalog-empty">
          <Search size={19} />
          <h3>No signal matches that filter.</h3>
          <p>Try a broader query or a different provenance class.</p>
        </div>
      )}
    </div>
  )
}

function previewNames(names: string[], limit = 8): string {
  if (!names.length) return 'None'
  if (names.length <= limit) return names.join(', ')
  return `${names.slice(0, limit).join(', ')} +${names.length - limit} more`
}

function ModelCoverageTable({ scoreSet }: { scoreSet: ScoreSet }) {
  const extraMissing = {
    arena: MODELS.filter((model) => !model.arena).map((model) => model.name),
    clock: MODELS.filter((model) => modelTaskClock(model) == null).map((model) => model.name),
    providers: MODELS.filter((model) => !model.providers?.length).map((model) => model.name),
  }

  return (
    <div className="data-table-section">
      <div className="data-table-actions">
        <div>
          <span className="eyebrow">Model-level coverage</span>
          <h3>Every model, every gap.</h3>
        </div>
        <button
          type="button"
          className="button button--ghost"
          onClick={() =>
            downloadCsv('signal-model-coverage.csv', [
              [
                'model',
                'creator',
                'signal_rank',
                'signal_score',
                'coverage',
                'arena_rating',
                'arena_votes',
                'throughput_median_tok_s',
                'task_time_seconds',
                'cost_per_task',
                'monthly_cost_standard',
                'context',
                'availability',
                'providers',
                'open_weights',
                'available_inputs',
                'total_inputs',
              ],
              ...scoreSet.results.map((result) => {
                const clock = modelTaskClock(result.model)
                const monthly = monthlyCost(result.model, STANDARD_USAGE)
                return [
                  result.model.name,
                  result.model.creator.name,
                  result.rank,
                  result.score.toFixed(2),
                  (result.coverage * 100).toFixed(1),
                  result.model.arena?.overall.rating ?? '',
                  result.model.arena?.overall.votes ?? '',
                  result.model.speed.median ?? '',
                  clock?.total.toFixed(1) ?? '',
                  taskCost(result.model) ?? '',
                  monthly?.toFixed(2) ?? '',
                  result.model.contextWindow ?? '',
                  modelAvailability(result.model).label,
                  result.model.providers?.length ?? 0,
                  result.model.isOpenWeights,
                  result.availableMetricCount,
                  result.totalMetricCount,
                ]
              }),
            ])
          }
        >
          <FileSpreadsheet size={14} />
          Export coverage CSV
        </button>
      </div>
      <div className="data-table-wrap">
        <table className="data-coverage-table">
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Arena</th>
              <th scope="col">Task time</th>
              <th scope="col">Cost / task</th>
              <th scope="col">Monthly</th>
              <th scope="col">Context</th>
              <th scope="col">Availability</th>
              <th scope="col">Inputs</th>
            </tr>
          </thead>
          <tbody>
            {scoreSet.results.map((result) => {
              const model = result.model
              const clock = modelTaskClock(model)
              const monthly = monthlyCost(model, STANDARD_USAGE)
              const availability = modelAvailability(model)
              const spread = providerTimeSpread(model)
              return (
                <tr key={model.slug}>
                  <th scope="row">
                    <a href={`/model/${model.slug}`}>
                      <CreatorGlyph creator={model.creator} size="sm" />
                      <span>{model.name}</span>
                    </a>
                  </th>
                  <td>
                    {model.arena ? (
                      <span>
                        {Math.round(model.arena.overall.rating)}
                        <small>{model.arena.overall.votes.toLocaleString()} votes</small>
                      </span>
                    ) : (
                      <span className="missing-cell">unrated</span>
                    )}
                  </td>
                  <td>
                    {clock ? (
                      <span>
                        {formatDuration(clock.total)}
                        <small>
                          {spread
                            ? `${spread.toFixed(1)}× endpoint spread`
                            : clock.rangeSource === 'percentile'
                              ? `${formatDuration(clock.low)}–${formatDuration(clock.high)} band`
                              : 'single estimate'}
                        </small>
                      </span>
                    ) : (
                      <span className="missing-cell">no clock</span>
                    )}
                  </td>
                  <td>
                    {model.cost.perTask != null && model.cost.perTask > 0 ? (
                      <span>
                        {formatUsd(model.cost.perTask)}
                        <small>AA task set</small>
                      </span>
                    ) : (
                      <span className="missing-cell">missing</span>
                    )}
                  </td>
                  <td>
                    {monthly != null ? (
                      <span>
                        {formatUsd(monthly)}
                        <small>standard tier</small>
                      </span>
                    ) : (
                      <span className="missing-cell">missing</span>
                    )}
                  </td>
                  <td>{formatContext(model.contextWindow)}</td>
                  <td>
                    <span>
                      {availability.label}
                      <small>{availability.detail}</small>
                    </span>
                  </td>
                  <td>
                    <span className="input-count">
                      <ScoreBar value={(result.availableMetricCount / result.totalMetricCount) * 100} />
                      {result.availableMetricCount}/{result.totalMetricCount}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <span className="scroll-cue scroll-cue--table" aria-hidden="true">
        Swipe for every column →
      </span>
      <div className="missing-summary">
        <div className="missing-summary__card">
          <span className="eyebrow">Arena unrated</span>
          <strong>{extraMissing.arena.length} of {MODELS.length}</strong>
          <p>{previewNames(extraMissing.arena)}</p>
          <span className="missing-summary__note">Blank human signal. No borrowed scores.</span>
        </div>
        <div className="missing-summary__card">
          <span className="eyebrow">Task clock missing</span>
          <strong>{extraMissing.clock.length} of {MODELS.length}</strong>
          <p>{previewNames(extraMissing.clock)}</p>
          <span className="missing-summary__note">No wall-clock estimates without measured throughput.</span>
        </div>
        <div className="missing-summary__card">
          <span className="eyebrow">Monthly cost missing</span>
          <strong>
            {MODELS.filter((model) => monthlyCost(model, STANDARD_USAGE) == null).length} of{' '}
            {MODELS.length}
          </strong>
          <p>
            {previewNames(
              MODELS.filter((model) => monthlyCost(model, STANDARD_USAGE) == null).map(
                (model) => model.name,
              ),
            )}
          </p>
          <span className="missing-summary__note">Absent list prices stay blank, not zero.</span>
        </div>
        <div className="missing-summary__card">
          <span className="eyebrow">Provider tables</span>
          <strong>{MODELS.length - extraMissing.providers.length} of {MODELS.length}</strong>
          <p>Only four models have endpoint-level telemetry.</p>
          <span className="missing-summary__note">A missing table is not a single fast endpoint.</span>
        </div>
      </div>
    </div>
  )
}

export function Data({
  scoreSet,
  profile,
  query,
  onOpenStudio,
}: {
  scoreSet: ScoreSet
  profile: Profile
  query?: string
  onOpenStudio: () => void
}) {
  const totalVotes = MODELS.reduce(
    (sum, model) => sum + (model.arena?.overall.votes ?? 0),
    0,
  )
  const automationSamples = MODELS.map((model) => model.sampleSizes.automationTasks).filter(
    (value): value is number => value != null,
  )
  const medianAutomation = automationSamples.length
    ? [...automationSamples].sort((a, b) => a - b)[Math.floor(automationSamples.length / 2)]
    : null
  const arenaDiffs = MODELS.filter(
    (model) =>
      model.arena &&
      model.arena.modelName !== model.name.replace(/\s*\((Max|Xhigh|High|Medium|Low|Minimal|Cyber)\)$/i, ''),
  )

  const exportRankings = () => {
    downloadCsv(
      'signal-rankings.csv',
      [
        [
          'rank',
          'model',
          'creator',
          'signal_score',
          'raw_score',
          'coverage_percent',
          'missing_penalty',
          'profile',
          'open_weights',
          'arena_rating',
          'throughput_median_tok_s',
          'task_time_seconds',
          'cost_per_task_usd',
          'monthly_cost_standard_usd',
          'context_window',
          'availability',
        ],
        ...scoreSet.results.map((result) => [
          result.rank,
          result.model.name,
          result.model.creator.name,
          result.score.toFixed(3),
          result.rawScore.toFixed(3),
          (result.coverage * 100).toFixed(1),
          result.missingPenalty.toFixed(3),
          profile.name,
          result.model.isOpenWeights,
          result.model.arena?.overall.rating ?? '',
          result.model.speed.median ?? '',
          modelTaskClock(result.model)?.total.toFixed(1) ?? '',
          taskCost(result.model) ?? '',
          monthlyCost(result.model, STANDARD_USAGE)?.toFixed(2) ?? '',
          result.model.contextWindow ?? '',
          modelAvailability(result.model).label,
        ]),
      ],
    )
  }

  return (
    <div className="data-page page-shell">
      <header className="page-hero data-hero">
        <SectionLabel index="01">Data & sources · snapshot {formatDate(SNAPSHOT.builtAt.slice(0, 10))}</SectionLabel>
        <h1>
          Show me
          <br />
          <em>the evidence.</em>
        </h1>
        <p className="page-hero__deck">
          Every number on Signal comes from a dated source and a named model mapping. Here is the
          snapshot, the coverage, the missing gaps, and the raw exports. Audit it, download it, or
          argue with it.
        </p>
        <div className="data-hero__meta">
          <span><b>{SNAPSHOT.modelCount}</b> configurations</span>
          <span><b>{Object.keys(METRICS).length}</b> signals</span>
          <span><b>{SNAPSHOT.sources.length}</b> sources</span>
          <span><b>{SNAPSHOT.withArena}</b> Arena matches</span>
          <span><b>{totalVotes.toLocaleString()}</b> human votes</span>
          <span className="mono">built {formatDate(SNAPSHOT.builtAt.slice(0, 10))}</span>
        </div>
      </header>

      <section className="data-section" aria-labelledby="sources-title">
        <div className="data-section__head">
          <div>
            <SectionLabel index="02">Sources</SectionLabel>
            <h2 id="sources-title">The source snapshots, one frozen reading.</h2>
            <p>
              The sources are external. Signal does not run these evaluations. We normalise and
              combine what the sources publish, then label the provenance.
            </p>
          </div>
          <span className="data-freshness">
            <span className="live-dot" />
            Snapshot frozen 22 Dec 2026
          </span>
        </div>
        <div className="source-grid">
          {SNAPSHOT.sources.map((source) => {
            const detail = SOURCE_DETAIL[source.name]
            return (
              <article className="source-card" key={source.name}>
                <div className="source-card__head">
                  <Database size={17} />
                  <span className="eyebrow">{source.snapshot}</span>
                </div>
                <h3>{source.name}</h3>
                <p>{detail?.role ?? 'Source data used in this snapshot.'}</p>
                <div className="source-card__meta">
                  <span>{detail?.covers ?? 'See coverage'}</span>
                  <StatusChip tone="neutral">{source.license}</StatusChip>
                </div>
                <p className="source-card__note">{detail?.note}</p>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-link">
                  Open source
                  <ArrowUpRight size={12} />
                </a>
              </article>
            )
          })}
        </div>
      </section>

      <section className="data-section" aria-labelledby="coverage-title">
        <div className="data-section__head">
          <div>
            <SectionLabel index="03">Coverage</SectionLabel>
            <h2 id="coverage-title">Missingness is part of the result.</h2>
            <p>
              A blank is not a low score. The matrix below shows where each model has at least one
              reported input inside a dimension, and how complete that dimension’s evidence is.
              Coverage is per configuration; Arena votes, DesignArena boards and provider tables
              are attached to one anchor effort per model family.
            </p>
          </div>
          <span className="data-quality-chip">
            <ShieldCheck size={13} />
            No imputation
          </span>
        </div>
        <CoverageHeatmap scoreSet={scoreSet} />
        <DimensionAgreementMatrix scoreSet={scoreSet} />
      </section>

      <section className="data-section" aria-labelledby="catalog-title">
        <div className="data-section__head">
          <div>
            <SectionLabel index="04">Catalogue</SectionLabel>
            <h2 id="catalog-title">Every signal has a passport.</h2>
            <p>
              Benchmarks, modeled proxies, composites, human votes, provider telemetry, prices and
              specs. Each row carries a provenance class, a sample note, a source link and its
              coverage.
            </p>
          </div>
        </div>
        <BenchmarkCatalog key={query ?? 'catalog'} initialQuery={query ?? ''} />
      </section>

      <section className="data-section" aria-labelledby="models-title">
        <div className="data-section__head">
          <div>
            <SectionLabel index="05">Models</SectionLabel>
            <h2 id="models-title">The cohort, with its holes.</h2>
            <p>
              Coverage counts are per model across all catalogued signals, including display-only
              metrics. Evidence coverage on the board is weight-aware and always shown separately.
            </p>
          </div>
        </div>
        <ModelCoverageTable scoreSet={scoreSet} />
      </section>

      <section className="data-section" aria-labelledby="operating-title">
        <div className="data-section__head">
          <div>
            <SectionLabel index="06">Operating methods</SectionLabel>
            <h2 id="operating-title">Time, money and access, with the maths.</h2>
            <p>
              These are display and scoring inputs derived from the snapshot, not extra provider
              claims. Each row states its unit, formula and source. A missing input stays blank.
            </p>
          </div>
          <span className="data-quality-chip">
            <ShieldCheck size={13} />
            {MODELS.filter((model) => modelTaskClock(model) != null).length}/{MODELS.length} with a
            task clock
          </span>
        </div>
        <div className="catalog-table-wrap">
          <table className="catalog-table operating-catalog">
            <thead>
              <tr>
                <th scope="col">Method</th>
                <th scope="col">Unit</th>
                <th scope="col">Formula</th>
                <th scope="col">Source</th>
                <th scope="col">Caveat</th>
              </tr>
            </thead>
            <tbody>
              {OPERATING_METHODS.map((method) => (
                <tr key={method.id}>
                  <th scope="row">
                    <span className="catalog-table__label">{method.label}</span>
                  </th>
                  <td>
                    <span className="mono">{method.unit}</span>
                  </td>
                  <td>
                    <code className="operating-formula">{method.formula}</code>
                  </td>
                  <td>{method.source}</td>
                  <td>{method.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="operating-tiers-strip">
          {USAGE_TIERS.map((tier) => (
            <div
              className={`operating-tier-pill${tier.id === STANDARD_USAGE.id ? ' is-standard' : ''}`}
              key={tier.id}
            >
              <span className="eyebrow">{tier.label}</span>
              <b>
                {tier.inputTokens / 1_000_000}M in · {tier.outputTokens / 1_000_000}M out
              </b>
              <span>{tier.note}</span>
            </div>
          ))}
          <div className="operating-tier-pill operating-tier-pill--note">
            <span className="eyebrow">Monthly coverage</span>
            <b>
              {MODELS.filter((model) => monthlyCost(model, STANDARD_USAGE) != null).length}/
              {MODELS.length} models priced
            </b>
            <span>List prices only. No cache, retry, tax or contract terms.</span>
          </div>
        </div>
      </section>

      <section className="data-section" aria-labelledby="exports-title">
        <div className="data-section__head">
          <div>
            <SectionLabel index="07">Exports</SectionLabel>
            <h2 id="exports-title">Take the data with you.</h2>
            <p>
              Downloads are generated locally from this snapshot. They include the full model
              records, the benchmark catalogue, the current rankings and the coverage matrix.
            </p>
          </div>
        </div>
        <div className="export-grid">
          <article className="export-card">
            <FileJson size={19} />
            <h3>Models JSON</h3>
            <p>
              All {MODELS.length} records: benchmark results, costs, tokens, speed, TTFT, Arena
              rows, provider endpoints and source dates.
            </p>
            <button
              type="button"
              className="button button--ghost"
              onClick={() => downloadJson('signal-models.json', MODELS)}
            >
              <Download size={13} />
              Download JSON
            </button>
          </article>
          <article className="export-card">
            <FileJson size={19} />
            <h3>Snapshot metadata</h3>
            <p>
              Build date, source list, licences and coverage counts. Useful if you want to
              reproduce or cite this reading.
            </p>
            <button
              type="button"
              className="button button--ghost"
              onClick={() => downloadJson('signal-snapshot.json', SNAPSHOT)}
            >
              <Download size={13} />
              Download metadata
            </button>
          </article>
          <article className="export-card export-card--accent">
            <FileSpreadsheet size={19} />
            <h3>Current rankings</h3>
            <p>
              The board exactly as you see it under “{profile.name}”: rank, score, coverage,
              penalty, human rating, task clock, cost per task, standard monthly cost and
              availability.
            </p>
            <button type="button" className="button button--dark" onClick={exportRankings}>
              <Download size={13} />
              Download rankings CSV
            </button>
          </article>
          <article className="export-card">
            <FileSpreadsheet size={19} />
            <h3>Coverage matrix</h3>
            <p>
              A flat CSV with every model’s rank, score, evidence coverage and missing high-level
              signals. Ready for a spreadsheet.
            </p>
            <button
              type="button"
              className="button button--ghost"
              onClick={() =>
                downloadCsv('signal-coverage-matrix.csv', [
                  ['model', 'dimension', 'evidence_share', 'score', 'available_inputs'],
                  ...scoreSet.results.flatMap((result) =>
                    DIMENSIONS.map((dimension) => [
                      result.model.name,
                      dimension.id,
                      result.dimensions[dimension.id].evidence.toFixed(3),
                      result.dimensions[dimension.id].score?.toFixed(2) ?? '',
                      result.dimensions[dimension.id].metrics.filter((metric) => metric.available)
                        .length,
                    ]),
                  ),
                ])
              }
            >
              <Download size={13} />
              Download matrix CSV
            </button>
          </article>
        </div>
      </section>

      <section className="data-section data-section--mapping" aria-labelledby="mapping-title">
        <div className="data-section__head">
          <div>
            <SectionLabel index="08">Mappings & caveats</SectionLabel>
            <h2 id="mapping-title">How we joined the sources.</h2>
            <p>
              Model names are not stable identifiers. Arena and provider rows were matched by
              explicit names, not fuzzy search. Differences are listed here.
            </p>
          </div>
        </div>
        <div className="mapping-grid">
          <div className="mapping-card">
            <h3>Arena name differences</h3>
            <p>
              {arenaDiffs.length} matched rows use a display name different from the canonical
              model name. Both Muse Wonder variants map to one Arena row, because that is the row
              the source publishes.
            </p>
            <div className="mapping-list">
              {arenaDiffs.map((model) => (
                <div key={model.slug}>
                  <span>{model.name}</span>
                  <ArrowRight size={11} />
                  <b>{model.arena?.modelName}</b>
                </div>
              ))}
              {!arenaDiffs.length && <span className="muted">No differences in this snapshot.</span>}
            </div>
          </div>
          <div className="mapping-card">
            <h3>Accepted limitations</h3>
            <ul className="mapping-list mapping-list--bullets">
              <li>Artificial Analysis values are reported as published; the harness is theirs.</li>
              <li>Task time is modelled from measured throughput and TTFT plus stated assumptions.</li>
              <li>Monthly cost is a list-price subscription-equivalent, not a vendor quote.</li>
              <li>Availability counts measured endpoints and self-hostability, never uptime.</li>
              <li>Cost per task is modelled from token profiles and list prices.</li>
              <li>Human votes are noisy preference, not correctness.</li>
              <li>Percentiles are relative to this {MODELS.length}-model cohort only.</li>
              <li>The snapshot goes stale. Check source dates before relying on it.</li>
            </ul>
          </div>
          <div className="mapping-card mapping-card--warning">
            <TriangleAlert size={17} />
            <h3>Do not treat this as a benchmark run.</h3>
            <p>
              Signal is an independent prototype. It is not affiliated with Artificial Analysis,
              LMArena, DesignArena, or any model provider. The source data remains subject to its own terms.
              Verify consequential claims against primary sources.
            </p>
            <a href="/method" className="text-link">
              Read the full method
              <ArrowRight size={12} />
            </a>
          </div>
        </div>
        <div className="data-stats">
          <div>
            <span>Median observed automation tasks</span>
            <strong>{medianAutomation?.toLocaleString() ?? '—'}</strong>
            <small>{automationSamples.length} models with a task sample</small>
          </div>
          <div>
            <span>Arena votes represented</span>
            <strong>{totalVotes.toLocaleString()}</strong>
            <small>Sum of matched overall rows</small>
          </div>
          <div>
            <span>Cyber coverage</span>
            <strong>{SNAPSHOT.coverage.cyber}/{MODELS.length}</strong>
            <small>Thin cohort; no imputation</small>
          </div>
          <div>
            <span>Spatial / 3D coverage</span>
            <strong>{SNAPSHOT.coverage.spatial}/{MODELS.length}</strong>
            <small>AA 3D Arena + Code2Video + MMMU-Pro</small>
          </div>
          <div>
            <span>DesignArena coverage</span>
            <strong>{SNAPSHOT.coverage.design}/{MODELS.length}</strong>
            <small>Six human-vote boards; one anchor effort per family</small>
          </div>
          <div>
            <span>Task clock + cost complete</span>
            <strong>
              {MODELS.filter((model) => modelTaskClock(model) != null && model.cost.perTask != null && model.cost.perTask > 0).length}
              /{MODELS.length}
            </strong>
            <small>Volume chart eligibility</small>
          </div>
        </div>
        <div className="data-inline-actions">
          <button type="button" className="button button--ghost" onClick={onOpenStudio}>
            <Layers size={13} />
            Change the lens
          </button>
          <a href="/" className="button button--dark">
            Return to the board
            <ArrowRight size={14} />
          </a>
        </div>
      </section>

      <div className="data-footnote">
        <Info size={14} />
        <span>
          Snapshot built {formatDate(SNAPSHOT.builtAt.slice(0, 10))} · {SNAPSHOT.modelCount} configurations ·
          {' '}{SNAPSHOT.withArena} Arena matches · {' '}{SNAPSHOT.coverage.design} DesignArena
          matches · {' '}{SNAPSHOT.withProviders} models with provider tables. Data is displayed for analysis and commentary; consult each source for
          licensing and reuse terms. Last full source snapshot: 22 December 2026.
        </span>
      </div>
    </div>
  )
}
