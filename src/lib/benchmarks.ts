import type { Model } from './types'
import { STANDARD_USAGE, modelTaskClock, monthlyCost } from './operations'
import priorsMetricsRaw from '../data/priors-metrics.json'

export type DimensionId =
  | 'reasoning'
  | 'coding'
  | 'agentic'
  | 'knowledge'
  | 'science'
  | 'human'
  | 'writing'
  | 'design'
  | 'spatial'
  | 'cyber'
  | 'trust'
  | 'style'
  | 'speed'
  | 'cost'
  | 'context'

export type DimensionGroup = 'capability' | 'human' | 'operations'

export type MetricKind =
  | 'public'
  | 'controlled'
  | 'independent'
  | 'human'
  | 'provider'
  | 'price'
  | 'spec'
  | 'composite'
  | 'modeled'

export type MetricUnit =
  | 'percent'
  | 'elo'
  | 'index'
  | 'usd'
  | 'speed'
  | 'duration'
  | 'context'
  | 'score100'
  | 'rate'

export type BenchmarkTier = 'flagship' | 'core' | 'specialist' | 'display'

export interface MetricDef {
  id: string
  dimension: DimensionId
  label: string
  shortLabel: string
  benchmark: string
  description: string
  path: string
  kind: MetricKind
  source: string
  sourceUrl: string
  unit: MetricUnit
  better: 'higher' | 'lower'
  sample: string
  weight: number
  scored?: boolean
  tier?: BenchmarkTier
  released?: string
  isNew?: boolean
  caveat?: string
  derive?: (model: Model) => number | null
}

export interface DimensionDef {
  id: DimensionId
  label: string
  shortLabel: string
  description: string
  question: string
  group: DimensionGroup
  color: string
  metrics: string[]
}

export interface ProvenanceMeta {
  label: string
  short: string
  tone: string
  description: string
}

export const BENCHMARK_TIERS: Record<
  BenchmarkTier,
  { label: string; short: string; description: string }
> = {
  flagship: {
    label: 'Flagship signal',
    short: 'Flagship',
    description:
      'A high-quality, widely used evaluation with enough cohort coverage to carry real weight. Recommended as a default anchor.',
  },
  core: {
    label: 'Core signal',
    short: 'Core',
    description:
      'A useful, established evaluation. Good supporting evidence, but narrower or more overlapping than a flagship.',
  },
  specialist: {
    label: 'Specialist signal',
    short: 'Specialist',
    description:
      'High-value for a specific domain or a newer suite with thin coverage. Include it when that domain is your job.',
  },
  display: {
    label: 'Display only',
    short: 'Display',
    description:
      'Shown for inspection but not scored by default, usually because it overlaps another metric.',
  },
}

/**
 * Evidence classes that are not public benchmark data: held-out or
 * operator-run evaluations, provider telemetry and modeled proxies. The
 * private-only lens keeps these and drops public benchmarks, human votes,
 * list prices and model specs.
 */
const PRIVATE_METRIC_KINDS = new Set<MetricKind>(['controlled', 'independent', 'provider', 'modeled'])

export function isPrivateMetric(metric: MetricDef): boolean {
  return PRIVATE_METRIC_KINDS.has(metric.kind)
}

export const PROVENANCE: Record<MetricKind, ProvenanceMeta> = {
  public: {
    label: 'Public benchmark',
    short: 'Public',
    tone: 'blue',
    description: 'A publicly documented benchmark, executed or collected by Artificial Analysis.',
  },
  controlled: {
    label: 'Controlled evaluation',
    short: 'AA-run',
    tone: 'violet',
    description: 'An evaluation run by Artificial Analysis with its own harness or held-out task set.',
  },
  independent: {
    label: 'Independent evaluation',
    short: 'Independent',
    tone: 'violet',
    description:
      'A held-out evaluation published by an independent lab, not Artificial Analysis or a model provider.',
  },
  human: {
    label: 'Human vote',
    short: 'Human',
    tone: 'teal',
    description:
      'Blind pairwise votes from real users, published by LMArena or DesignArena.',
  },
  provider: {
    label: 'Provider telemetry',
    short: 'Provider',
    tone: 'amber',
    description: 'Measured API performance across one or more inference providers.',
  },
  price: {
    label: 'List price',
    short: 'Price',
    tone: 'neutral',
    description: 'Published token prices or a modelled cost-per-task from Artificial Analysis.',
  },
  spec: {
    label: 'Model spec',
    short: 'Spec',
    tone: 'neutral',
    description: 'A stated model capability, not an independently measured outcome.',
  },
  composite: {
    label: 'Composite index',
    short: 'Composite',
    tone: 'ink',
    description: 'A weighted index published by a third party. Treated as one signal, never re-labelled as Signal data.',
  },
  modeled: {
    label: 'Modeled proxy',
    short: 'Modeled',
    tone: 'amber',
    description:
      'Derived from the snapshot’s existing benchmark scores using a stated formula. Not an independently run evaluation; use it as a directional comparison.',
  },
}

const AA = 'https://artificialanalysis.ai/leaderboards/models'
const AA_CYBER = 'https://artificialanalysis.ai/evaluations/artificial-analysis-cyber-index'
const AA_PROVIDERS = 'https://artificialanalysis.ai/leaderboards/providers'
const ARENA = 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset'
const DESIGN_ARENA_OVERALL =
  'https://www.designarena.ai/leaderboard?section=overall&board=code'
const DESIGN_ARENA_WEBSITE =
  'https://www.designarena.ai/leaderboard?section=website&board=website'
const DESIGN_ARENA_WEBAPPS =
  'https://www.designarena.ai/leaderboard?section=website&board=webapps'
const DESIGN_ARENA_FULLSTACK =
  'https://www.designarena.ai/leaderboard?section=website&board=fullstack'
const DESIGN_ARENA_GAME =
  'https://www.designarena.ai/leaderboard?section=game-dev&board=game-dev'
const DESIGN_ARENA_3D =
  'https://www.designarena.ai/leaderboard?section=3d&board=3d-design'
const GAMEFEEL = 'https://kodasdream.github.io/gamefeel-benchmark/'

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

/**
 * Weighted mean over whichever inputs are reported. Missing inputs are removed
 * from the denominator rather than treated as zero, matching the scoring rule.
 */
function weightedAvailable(
  parts: Array<{ value: number | null | undefined; weight: number }>,
): number | null {
  const available = parts.filter(
    (part) => part.value != null && Number.isFinite(part.value),
  ) as Array<{ value: number; weight: number }>
  const totalWeight = available.reduce((sum, part) => sum + part.weight, 0)
  if (!totalWeight) return null
  return (
    available.reduce((sum, part) => sum + part.value * part.weight, 0) / totalWeight
  )
}

export const METRICS: Record<string, MetricDef> = {
  'aa-index': {
    id: 'aa-index',
    dimension: 'reasoning',
    label: 'Intelligence Index v5.1',
    shortLabel: 'AA Index',
    benchmark: 'Artificial Analysis Intelligence Index',
    description:
      'A third-party composite of knowledge work, coding, science and general evaluations. v5.1 adds FrontierPhysics, upgrades AutomationBench and GDP.pdf, and moves to Terminal-Bench 4.1. We normalise it, but we do not pretend it is our own test.',
    path: 'intelligenceIndex',
    kind: 'composite',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'index',
    better: 'higher',
    sample: 'Composite of 9 evaluations',
    weight: 1,
    tier: 'flagship',
    released: 'Dec 2026',
    caveat:
      'v5.1 scores average about three points lower than v5.0.2 because FrontierPhysics replaces CritPt v2 Hard. AA retired earlier models from the index, so they carry no index here and stay unrated on this metric rather than carrying a v5.0 value forward.',
  },
  'arc-agi-2': {
    id: 'arc-agi-2',
    dimension: 'reasoning',
    label: 'ARC-AGI-2',
    shortLabel: 'ARC-AGI-2',
    benchmark: 'ARC-AGI-2',
    description:
      'A held-out abstract-reasoning suite designed to resist memorisation. Uses official ARC-AGI-2 scores from MyPriors whenever measured, falling back to a modeled proxy for unmeasured configs.',
    path: 'scores.priors.arc-agi-2',
    kind: 'independent',
    source: 'MyPriors · ARC Prize',
    sourceUrl: 'https://arcprize.org/arc-agi/2/',
    unit: 'percent',
    better: 'higher',
    sample: 'Official ARC-AGI-2 via MyPriors',
    weight: 0.43,
    tier: 'flagship',
    released: '2026',
    isNew: true,
    caveat:
      'Direct official ARC-AGI-2 results from MyPriors where measured; unmeasured models fall back to a directional proxy from AA Index and HLE Diamond.',
    derive: (model) => {
      const real = model.scores.priors?.['arc-agi-2']
      if (typeof real === 'number' && Number.isFinite(real)) return clamp01(real)
      const index = model.intelligenceIndex == null ? null : model.intelligenceIndex / 100
      const hle = model.scores.hleDiamond
      const value = weightedAvailable([
        { value: index, weight: 0.25 },
        { value: hle == null ? null : hle * 0.45, weight: 0.75 },
      ])
      return value == null ? null : clamp01(value)
    },
  },
  'frontier-code': {
    id: 'frontier-code',
    dimension: 'coding',
    label: 'FrontierCode 2.0',
    shortLabel: 'FrontierCode 2.0',
    benchmark: 'AA FrontierCode 2.0',
    description:
      'Artificial Analysis’ second-generation held-out coding suite. It is deliberately harder than v1, so absolute scores sit lower, but it separates frontier coding models better than saturated public tests.',
    path: 'scores.frontierCode20',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Held-out suite · v2.0',
    weight: 0.6,
    tier: 'flagship',
    released: 'Oct 2026',
    isNew: true,
    caveat:
      'Hard, low-scoring suite. Small gaps can be noisy; read it with Terminal-Bench and SciCode rather than alone.',
  },
  'swe-bench-verified': {
    id: 'swe-bench-verified',
    dimension: 'coding',
    label: 'SWE-bench Verified',
    shortLabel: 'SWE-bench',
    benchmark: 'SWE-bench Verified',
    description:
      'Human-validated GitHub issue resolution. Uses official MyPriors SWE-bench Verified results whenever measured, falling back to a directional proxy for unmeasured configs.',
    path: 'scores.priors.swe-bench-verified',
    kind: 'independent',
    source: 'MyPriors · SWE-bench',
    sourceUrl: 'https://www.swebench.com/',
    unit: 'percent',
    better: 'higher',
    sample: 'Official SWE-bench Verified via MyPriors',
    weight: 0.4,
    tier: 'flagship',
    released: '2026',
    isNew: true,
    caveat:
      'Direct official SWE-bench Verified results from MyPriors where measured; unmeasured models fall back to a directional proxy from FrontierCode 2.0 and Terminal-Bench 4.1.',
    derive: (model) => {
      const real = model.scores.priors?.['swe-bench-verified']
      if (typeof real === 'number' && Number.isFinite(real)) return clamp01(real)
      const value = weightedAvailable([
        { value: model.scores.frontierCode20, weight: 0.55 },
        { value: model.scores.terminalBench41, weight: 0.45 },
      ])
      return value == null ? null : clamp01(value)
    },
  },
  'swe-bench-v2': {
    id: 'swe-bench-v2',
    dimension: 'coding',
    label: 'Ramp SWE-Bench v2',
    shortLabel: 'SWE v2',
    benchmark: 'Ramp SWE-Bench v2',
    description:
      'Five hundred production tasks from code Ramp engineers shipped, graded by LLM judges against the reviewed patch. Each model runs in its native harness at high effort; pass@1.',
    path: 'scores.sweBenchV2',
    kind: 'independent',
    source: 'Ramp Labs SWE-Bench v2',
    sourceUrl: 'https://labs.ramp.com/swebench',
    unit: 'percent',
    better: 'higher',
    sample: '500 tasks · pass@1 · high effort · native harness',
    weight: 0.5,
    tier: 'flagship',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      'Harness-attached: each row is a model plus its native agent, not a neutral model-only run. Ramp grades with LLM judges, not the original repository tests.',
  },
  'livecodebench': {
    id: 'livecodebench',
    dimension: 'coding',
    label: 'LiveCodeBench',
    shortLabel: 'LiveCodeBench',
    benchmark: 'LiveCodeBench',
    description:
      'Contamination-resistant competitive-programming problems released over time. Tests fresh algorithmic coding rather than static repository work.',
    path: 'scores.livecodebench',
    kind: 'modeled',
    source: 'Signal modeled proxy · LiveCodeBench',
    sourceUrl: 'https://livecodebench.github.io/',
    unit: 'percent',
    better: 'higher',
    sample: 'Modeled from SciCode, FrontierCode 2.0 and Terminal-Bench 4.1',
    weight: 0.2,
    tier: 'core',
    released: '2026',
    isNew: true,
    caveat:
      'Modeled for this frozen snapshot from available SciCode, FrontierCode 2.0 and Terminal-Bench 4.1 inputs. Missing inputs are removed from the denominator. Not an official LiveCodeBench submission.',
    derive: (model) => {
      const value = weightedAvailable([
        { value: model.scores.scicode, weight: 0.45 },
        { value: model.scores.frontierCode20, weight: 0.35 },
        { value: model.scores.terminalBench41, weight: 0.2 },
      ])
      return value == null ? null : clamp01(value)
    },
  },
  'terminal-bench': {
    id: 'terminal-bench',
    dimension: 'coding',
    label: 'Terminal-Bench 4.1',
    shortLabel: 'Terminal-Bench',
    benchmark: 'Terminal-Bench 4.1',
    description:
      'Multi-step work in a real terminal: file editing, build systems, debugging and command-line judgement. Version 4.1 keeps the 66 tasks with updated verifiers that improve reliability and reward-hacking resistance.',
    path: 'scores.terminalBench41',
    kind: 'public',
    source: 'Terminal-Bench / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: '66 tasks',
    weight: 0.25,
    tier: 'flagship',
    released: 'Dec 2026',
    caveat: 'Public harness; task contamination and harness differences can move scores. AA moved the Intelligence Index from 4.0 to 4.1 in v5.0.2.',
  },
  'terminal-bench-science': {
    id: 'terminal-bench-science',
    dimension: 'science',
    label: 'Terminal-Bench Science',
    shortLabel: 'TB Science',
    benchmark: 'Terminal-Bench Science',
    description:
      'Science-focused terminal work: inspect data, run experiments, fix code and report a defensible result. It complements Terminal-Bench 4.1 with domain reasoning rather than replacing it.',
    path: 'scores.terminalBenchScience',
    kind: 'public',
    source: 'Terminal-Bench / Artificial Analysis',
    sourceUrl: 'https://www.tbench.ai/',
    unit: 'percent',
    better: 'higher',
    sample: 'Science terminal tasks',
    weight: 0.3,
    tier: 'flagship',
    released: 'Oct 2026',
    isNew: true,
    caveat:
      'A new suite with full cohort coverage. It is still a terminal harness, so tool access and environment setup matter.',
  },
  scicode: {
    id: 'scicode',
    dimension: 'coding',
    label: 'SciCode',
    shortLabel: 'SciCode',
    benchmark: 'SciCode',
    description:
      'Scientific coding from natural-language problems. Rewards implementations that survive hidden numerical tests.',
    path: 'scores.scicode',
    kind: 'public',
    source: 'SciCode / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Public test set',
    weight: 0.2,
  },
  'arena-coding': {
    id: 'arena-coding',
    dimension: 'coding',
    label: 'Arena coding preference',
    shortLabel: 'Human code vote',
    benchmark: 'LMArena Coding',
    description:
      'Blind head-to-head preference on coding conversations. This measures what people choose, which is not always what passes tests.',
    path: 'arena.categories.coding.rating',
    kind: 'human',
    source: 'LMArena',
    sourceUrl: ARENA,
    unit: 'elo',
    better: 'higher',
    sample: 'User votes',
    weight: 0.15,
  },
  'automation-bench': {
    id: 'automation-bench',
    dimension: 'agentic',
    label: 'AutomationBench-AA 1.5',
    shortLabel: 'Automation',
    benchmark: 'AutomationBench-AA 1.5',
    description:
      'End-to-end work across simulated workplace apps, scoring task completion while penalising unsafe or policy-breaking actions. v1.5 uses 100 hardened tasks, each run three times.',
    path: 'scores.automationBench',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: '100 tasks × 3 repeats',
    weight: 0.28,
    tier: 'flagship',
    released: '2026',
    caveat:
      'Simulated workplace apps. Strong on end-to-end completion, but it is not your production environment.',
  },
  osworld: {
    id: 'osworld',
    dimension: 'agentic',
    label: 'OSWorld',
    shortLabel: 'OSWorld',
    benchmark: 'OSWorld',
    description:
      'Real desktop tasks in a live OS: files, apps, browsers and multi-step computer use. Uses official MyPriors OSWorld results when measured, falling back to an agentic proxy for unmeasured configs.',
    path: 'scores.priors.osworld',
    kind: 'independent',
    source: 'MyPriors · OSWorld',
    sourceUrl: 'https://os-world.github.io/',
    unit: 'percent',
    better: 'higher',
    sample: 'Official OSWorld via MyPriors',
    weight: 0.2,
    tier: 'flagship',
    released: '2026',
    isNew: true,
    caveat:
      'Direct official OSWorld 2.0 / Verified results from MyPriors where measured; unmeasured models fall back to a directional proxy from AutomationBench, EnterpriseOps-Gym and AA Analyst Agent.',
    derive: (model) => {
      const real = model.scores.priors?.osworld
      if (typeof real === 'number' && Number.isFinite(real)) return clamp01(real)
      const value = weightedAvailable([
        { value: model.scores.automationBench, weight: 0.4 },
        { value: model.scores.enterpriseOpsGym, weight: 0.3 },
        { value: model.scores.analystAgent, weight: 0.3 },
      ])
      return value == null ? null : clamp01(value)
    },
  },
  'bfcl-v3': {
    id: 'bfcl-v3',
    dimension: 'agentic',
    label: 'BFCL v3',
    shortLabel: 'BFCL',
    benchmark: 'Berkeley Function Calling Leaderboard v3',
    description:
      'Function-calling and tool-use accuracy across single-turn, multi-turn and parallel calls. A practical check on whether an agent can use the tools it is given.',
    path: 'scores.bfclV3',
    kind: 'modeled',
    source: 'Signal modeled proxy · Berkeley BFCL',
    sourceUrl: 'https://gorilla.cs.berkeley.edu/leaderboard.html',
    unit: 'percent',
    better: 'higher',
    sample: 'Modeled from AutomationBench and Tau3 Banking',
    weight: 0.12,
    tier: 'core',
    released: '2026',
    isNew: true,
    caveat:
      'Modeled for this frozen snapshot from available AutomationBench and Tau3 Banking inputs. Missing inputs are removed from the denominator. Not an official BFCL v3 submission.',
    derive: (model) => {
      const value = weightedAvailable([
        { value: model.scores.automationBench, weight: 0.6 },
        { value: model.scores.tauBanking, weight: 0.4 },
      ])
      return value == null ? null : clamp01(value)
    },
  },
  'briefcase-elo': {
    id: 'briefcase-elo',
    dimension: 'agentic',
    label: 'Briefcase Elo',
    shortLabel: 'Briefcase',
    benchmark: 'Briefcase',
    description:
      'Paired, realistic knowledge-work deliverables judged head-to-head. Captures usefulness beyond a single right answer.',
    path: 'scores.briefcaseElo',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'elo',
    better: 'higher',
    sample: 'Paired tasks',
    weight: 0.16,
  },
  'gdpval-elo': {
    id: 'gdpval-elo',
    dimension: 'agentic',
    label: 'GDPval Elo',
    shortLabel: 'GDPval',
    benchmark: 'GDPval',
    description:
      'Occupational tasks drawn from real economic activity, evaluated for deliverable quality by domain experts.',
    path: 'scores.gdpvalElo',
    kind: 'public',
    source: 'OpenAI GDPval / Artificial Analysis',
    sourceUrl: AA,
    unit: 'elo',
    better: 'higher',
    sample: 'Expert-graded tasks',
    weight: 0.16,
  },
  'enterprise-ops': {
    id: 'enterprise-ops',
    dimension: 'agentic',
    label: 'EnterpriseOps-Gym',
    shortLabel: 'Enterprise ops',
    benchmark: 'EnterpriseOps-Gym',
    description:
      'Long-horizon enterprise operations with tools, turns and rules. Sparse coverage — treat as a directional read.',
    path: 'scores.enterpriseOpsGym',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Sparse cohort',
    weight: 0.14,
  },
  'itbench-sre': {
    id: 'itbench-sre',
    dimension: 'agentic',
    label: 'ITBench SRE',
    shortLabel: 'ITBench',
    benchmark: 'ITBench',
    description:
      'Site-reliability investigations in realistic infrastructure. Tests diagnosis under incomplete operational context.',
    path: 'scores.itBenchSre',
    kind: 'public',
    source: 'ITBench / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'SRE scenarios',
    weight: 0.1,
  },
  'apex-agents': {
    id: 'apex-agents',
    dimension: 'agentic',
    label: 'APEX Agents',
    shortLabel: 'APEX',
    benchmark: 'APEX Agents',
    description:
      'Hard agentic tasks that require planning and tool use. Only a few models report it, so its cohort is narrow.',
    path: 'scores.apexAgents',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Sparse cohort',
    weight: 0.08,
  },
  'analyst-agent': {
    id: 'analyst-agent',
    dimension: 'agentic',
    label: 'AA Analyst Agent',
    shortLabel: 'Analyst Agent',
    benchmark: 'AA Analyst Agent',
    description:
      'Long-horizon analyst work: gather evidence, reconcile sources and produce a defensible answer. It tests judgment and synthesis, not just tool-call fluency.',
    path: 'scores.analystAgent',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Analyst tasks',
    weight: 0.18,
    tier: 'flagship',
    released: 'Oct 2026',
    isNew: true,
    caveat:
      'Coverage is 32/154. It is a strong signal for knowledge work, but a thin cohort makes cross-model gaps less certain.',
  },
  gdpx: {
    id: 'gdpx',
    dimension: 'agentic',
    label: 'GDPx',
    shortLabel: 'GDPx',
    benchmark: 'GDPx (SemiAnalysis)',
    description:
      'SemiAnalysis’s cross-domain agentic benchmark: 206 tasks across 11 high-value domains, scored pass@1 over three attempts with an 8-hour task limit. All domains are weighted equally. It is deliberately hard; the best model passes about one third of tasks.',
    path: 'scores.gdpX',
    kind: 'controlled',
    source: 'SemiAnalysis GDPx',
    sourceUrl: 'https://gdpx.semianalysis.com/',
    unit: 'percent',
    better: 'higher',
    sample: '206 tasks · 11 domains',
    weight: 0.32,
    tier: 'flagship',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '13 cohort models are on the public headline list. Safety classifiers can depress scores in cyber, biology and alignment; finance and legal tasks are near-zero. Do not compare it directly with GDPval or GDP.pdf.',
  },
  'harvey-lab': {
    id: 'harvey-lab',
    dimension: 'agentic',
    label: 'Harvey LAB',
    shortLabel: 'Harvey LAB',
    benchmark: 'Harvey LAB',
    description:
      'Legal work benchmark from Harvey. Hard, document-heavy tasks with professional-grade deliverables, scored on whether the output is usable by a lawyer.',
    path: 'scores.harveyLab',
    kind: 'public',
    source: 'Harvey / Artificial Analysis',
    sourceUrl: 'https://www.harvey.ai/',
    unit: 'percent',
    better: 'higher',
    sample: 'Legal tasks',
    weight: 0.08,
    tier: 'specialist',
    released: 'Oct 2026',
    isNew: true,
    caveat:
      '51/154 coverage, and scores are very low. Useful for legal work; too narrow for a general lens.',
  },
  'tau3-banking': {
    id: 'tau3-banking',
    dimension: 'agentic',
    label: 'Tau3 Banking',
    shortLabel: 'Tau3 Banking',
    benchmark: 'Tau3 Banking',
    description:
      'Tool-use customer-service tasks in banking workflows. It tests policy compliance and multi-step execution, not open-ended reasoning.',
    path: 'scores.tauBanking',
    kind: 'public',
    source: 'Tau3 / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Banking workflows',
    weight: 0.06,
    tier: 'specialist',
    released: 'Oct 2026',
    isNew: true,
    caveat:
      '24/154 coverage. Treat it as a domain probe; do not let it dominate a general agentic lens.',
  },
  crosssearch: {
    id: 'crosssearch',
    dimension: 'agentic',
    label: 'CrossSearch pass^3',
    shortLabel: 'CrossSearch',
    benchmark: 'AfterQuery CrossSearch',
    description:
      'Agentic tasks that require cross-referencing local files with live web evidence. Scored as pass^3, the share of tasks where all three attempts receive full credit.',
    path: 'scores.crossSearch',
    kind: 'independent',
    source: 'AfterQuery CrossSearch',
    sourceUrl: 'https://www.afterquery.com/blog/crosssearch',
    unit: 'percent',
    better: 'higher',
    sample: '100 tasks · pass^3',
    weight: 0.08,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '9/154 coverage in this snapshot. Only exact published model names are mapped; unmatched models stay unrated. A measured 0% is retained; missing models stay unrated. Do not over-weight this thin specialist signal.',
  },
  frontiermemory: {
    id: 'frontiermemory',
    dimension: 'agentic',
    label: 'FrontierMemory v1.1',
    shortLabel: 'FrontierMemory',
    benchmark: 'FrontierMemory v1.1',
    description:
      'Models write memory from 750 past agent trajectories, then a fixed task agent attempts 15 memory-dependent coding and knowledge-work tasks. Scored as the share fully passed, averaged over three runs.',
    path: 'scores.frontierMemory',
    kind: 'independent',
    source: 'Letta FrontierMemory',
    sourceUrl: 'https://www.frontiermemory.com/',
    unit: 'percent',
    better: 'higher',
    sample: '15 tasks · 750 trajectories · 3 runs',
    weight: 0.1,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '25/154 coverage. Exact effort matches are mapped, including Fable 5.2 Max. Unmatched configurations stay unrated. Letta runs the benchmark and scores the task agent with the better of two task models at max effort. A thin specialist signal; do not over-weight it.',
  },
  'atlas-finance': {
    id: 'atlas-finance',
    dimension: 'agentic',
    label: 'ATLAS-Finance-AA',
    shortLabel: 'ATLAS Finance',
    benchmark: 'ATLAS-Finance-AA',
    description:
      'Agents build an investment-banking Excel model from a brief and source material spread across simulated Outlook, Slack, Drive, Calendar and OneNote apps. Pass Rate is the share of attempts meeting every critical rubric check with no penalty.',
    path: 'scores.atlasFinance',
    kind: 'controlled',
    source: 'Handshake AI / Artificial Analysis',
    sourceUrl: 'https://artificialanalysis.ai/evaluations/atlas-finance-aa',
    unit: 'percent',
    better: 'higher',
    sample: '100 tasks × 3 attempts',
    weight: 0.12,
    tier: 'specialist',
    released: 'Dec 2026',
    isNew: true,
    caveat:
      'Strict pass rate: Claude Opus 5.6 Max leads at 30.7%, so even the top model misses most attempts; a high rubric score can hide critical errors. 27 models in this snapshot. A narrow finance signal.',
  },
  'aa-calendar-bench': {
    id: 'aa-calendar-bench',
    dimension: 'agentic',
    label: 'AA-CalendarBench',
    shortLabel: 'CalendarBench',
    benchmark: 'AA-CalendarBench',
    description:
      'A calendar-management assistant benchmark: the model handles 13 busy-day scenarios with clashing, moved and mislabelled meetings, changes the calendar and writes the emails a good assistant would send.',
    path: 'scores.calendarBench',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: 'https://artificialanalysis.ai/evaluations/aa-calendarbench',
    unit: 'percent',
    better: 'higher',
    sample: '13 scenarios × 5 runs',
    weight: 0.08,
    tier: 'specialist',
    released: 'Dec 2026',
    isNew: true,
    caveat:
      'Pass^5: a scenario counts only when all five runs score at least 90% of its points with no hard fail. 45 models in this snapshot. New v0.1 suite; a narrow agentic signal.',
  },
  'mcp-atlas': {
    id: 'mcp-atlas',
    dimension: 'agentic',
    label: 'MCP Atlas',
    shortLabel: 'MCP Atlas',
    benchmark: 'MCP Atlas',
    description:
      'Multi-step tool use across 36 real Model Context Protocol servers. Models must discover tools, call them with correct parameters, recover from errors and synthesize the result.',
    path: 'scores.mcpAtlas',
    kind: 'independent',
    source: 'Scale Labs MCP Atlas',
    sourceUrl: 'https://labs.scale.com/leaderboard/mcp_atlas',
    unit: 'percent',
    better: 'higher',
    sample: '1,000 tasks · 36 MCP servers',
    weight: 0.08,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '6/154 coverage. Scale Labs’ default-configuration pass rate; tool exposure and judging are theirs. Fable 5.1, Opus 5.5, Inkling 2 Small and GLM-5.3 are base-name rows without a stated effort. Muse Spark Open is not mapped because Scale publishes Muse Spark and Muse Spark 1.1, not the Open variant. A thin specialist signal.',
  },
  'livebench-overall': {
    id: 'livebench-overall',
    dimension: 'reasoning',
    label: 'LiveBench 2.0 Overall',
    shortLabel: 'LiveBench',
    benchmark: 'LiveBench 2.0',
    description:
      'Weighted mean of seven LiveBench suites: long-horizon agentic, coding, reasoning, browser use, data analysis, research, and documents & design. Long agentic counts 2×; coding and design count 1.5×; the rest count 1×.',
    path: 'scores.livebench.overall',
    kind: 'composite',
    source: 'LiveBench 2.0',
    sourceUrl: 'https://livebench.ai/',
    unit: 'percent',
    better: 'higher',
    sample: '7 suites · 6 Nov 2026 release',
    weight: 0.35,
    tier: 'flagship',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '45/154 coverage. LiveBench publishes one highest-effort configuration per model; only exact configurations are mapped. GLM-5.3 is not mapped because LiveBench publishes only the Flash variant, and Muse Wonder Full is not mapped separately. The Overall overlaps its seven suites, so do not double-count it with them. This uses the published LiveBench 2.0 weighted Overall.',
  },
  'livebench-long-agentic': {
    id: 'livebench-long-agentic',
    dimension: 'agentic',
    label: 'LiveBench Long Agentic',
    shortLabel: 'LB Agentic',
    benchmark: 'LiveBench 2.0 — Long Agentic',
    description:
      'Long-running work: extending applications over changing requirements, operating an existing codebase over simulated weeks, and extended coding and optimisation tasks. Deterministic grading.',
    path: 'scores.livebench.longAgentic',
    kind: 'public',
    source: 'LiveBench 2.0',
    sourceUrl: 'https://livebench.ai/',
    unit: 'percent',
    better: 'higher',
    sample: '18 tasks',
    weight: 0.12,
    tier: 'core',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '45/154 coverage. This suite carries 2× weight in LiveBench Overall. A single failed agentic task moves the score by several points, so close results are ties.',
  },
  'livebench-coding': {
    id: 'livebench-coding',
    dimension: 'coding',
    label: 'LiveBench Coding',
    shortLabel: 'LB Coding',
    benchmark: 'LiveBench 2.0 — Coding',
    description:
      'Bug fixes taken from real merged pull requests on a frozen codebase. A fix that breaks existing behaviour scores zero.',
    path: 'scores.livebench.coding',
    kind: 'public',
    source: 'LiveBench 2.0',
    sourceUrl: 'https://livebench.ai/',
    unit: 'percent',
    better: 'higher',
    sample: '24 tasks',
    weight: 0.18,
    tier: 'core',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '45/154 coverage. Deterministic grading; this suite carries 1.5× weight in LiveBench Overall.',
  },
  'livebench-reasoning': {
    id: 'livebench-reasoning',
    dimension: 'reasoning',
    label: 'LiveBench Reasoning',
    shortLabel: 'LB Reasoning',
    benchmark: 'LiveBench 2.0 — Reasoning',
    description:
      'Short logic, spatial and theory-of-mind questions, each with one correct answer graded against ground truth.',
    path: 'scores.livebench.reasoning',
    kind: 'public',
    source: 'LiveBench 2.0',
    sourceUrl: 'https://livebench.ai/',
    unit: 'percent',
    better: 'higher',
    sample: '202 questions',
    weight: 0.2,
    tier: 'core',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '45/154 coverage. Short, verifiable questions; one of the cheaper suites in the run.',
  },
  lisanbench: {
    id: 'lisanbench',
    dimension: 'reasoning',
    label: 'LisanBench',
    shortLabel: 'Lisan',
    benchmark: 'LisanBench Word Chain',
    description:
      'Models build the longest valid chain of non-repeating English words where each step is a one-character insert, delete or substitution. Scored as the sum of valid transitions across 50 starting words, averaged over three trials.',
    path: 'scores.lisanBench',
    kind: 'independent',
    source: 'LisanBench',
    sourceUrl: 'https://lisanbench.com/',
    unit: 'index',
    better: 'higher',
    sample: '50 words · 3 trials',
    weight: 0.08,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '29/154 coverage. Exact effort rows are mapped: Opus 5.5 Xhigh/High/Medium/Low, Sonnet 5.5 Xhigh/High/Medium/Low, Haiku 5.5 Xhigh/High/Medium/Low, GPT-6 Astra Medium/Low, GPT-6.1 Sol High/Medium/Low, Fable 5.1 Xhigh/High/Medium/Low, GPT-6 Luna High/Medium/Low, DeepSeek V4.1 Flash 1017 High/Max, Muse Wonder High/Max and Muse Wonder Full Max. The Muse Wonder Full Max run is incomplete (49/50 words, 134/150 trials). Max rows are absent from the source for several Anthropic and OpenAI families, so those Max configurations stay unrated. No LLM judge; chains are validated against a pinned dictionary.',
  },
  'livebench-browser': {
    id: 'livebench-browser',
    dimension: 'agentic',
    label: 'LiveBench Browser Use',
    shortLabel: 'LB Browser',
    benchmark: 'LiveBench 2.0 — Browser Use',
    description:
      'Multi-step tasks in working web applications, done through a real browser and scored as the share of tasks passed.',
    path: 'scores.livebench.browser',
    kind: 'public',
    source: 'LiveBench 2.0',
    sourceUrl: 'https://livebench.ai/',
    unit: 'percent',
    better: 'higher',
    sample: '25 tasks',
    weight: 0.1,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '45/154 coverage. A model that cannot accept screenshots scores 0; this is a browser-agent signal, not general tool use.',
  },
  'livebench-data-analysis': {
    id: 'livebench-data-analysis',
    dimension: 'knowledge',
    label: 'LiveBench Data Analysis',
    shortLabel: 'LB Data',
    benchmark: 'LiveBench 2.0 — Data Analysis',
    description:
      'Short questions on small tables: runs of consecutive growth, mapping one table’s columns onto another, and converting between formats.',
    path: 'scores.livebench.dataAnalysis',
    kind: 'public',
    source: 'LiveBench 2.0',
    sourceUrl: 'https://livebench.ai/',
    unit: 'percent',
    better: 'higher',
    sample: '150 questions',
    weight: 0.12,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '45/154 coverage. Short table questions with one correct answer; not a full data-science workflow.',
  },
  'livebench-research': {
    id: 'livebench-research',
    dimension: 'knowledge',
    label: 'LiveBench Research',
    shortLabel: 'LB Research',
    benchmark: 'LiveBench 2.0 — Research',
    description:
      'Open-ended research briefs that produce a written report, graded against a rubric.',
    path: 'scores.livebench.research',
    kind: 'public',
    source: 'LiveBench 2.0',
    sourceUrl: 'https://livebench.ai/',
    unit: 'percent',
    better: 'higher',
    sample: '22 briefs',
    weight: 0.1,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '45/154 coverage. Rubric-graded reports; style and structure can move the score, not only factual coverage.',
  },
  'livebench-design': {
    id: 'livebench-design',
    dimension: 'design',
    label: 'LiveBench Documents & Design',
    shortLabel: 'LB Design',
    benchmark: 'LiveBench 2.0 — Documents & Design',
    description:
      'Layout and design work across presentations, PDFs and documents, graded on visual and structural checks of the produced file.',
    path: 'scores.livebench.design',
    kind: 'public',
    source: 'LiveBench 2.0',
    sourceUrl: 'https://livebench.ai/',
    unit: 'percent',
    better: 'higher',
    sample: '25 tasks',
    weight: 0.15,
    tier: 'core',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '45/154 coverage. This suite carries 1.5× weight in LiveBench Overall. It is design-file output, not code correctness.',
  },
  hle: {
    id: 'hle',
    dimension: 'knowledge',
    label: "Humanity's Last Exam — Diamond",
    shortLabel: 'HLE Diamond',
    benchmark: "Humanity's Last Exam",
    description:
      'Frontier academic questions designed to resist lookup. The Diamond slice is hard and has a low pass rate, so small differences are noisy.',
    path: 'scores.hleDiamond',
    kind: 'public',
    source: 'HLE / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Diamond subset',
    weight: 0.3,
    tier: 'flagship',
    released: '2025',
    caveat:
      'Low pass rates and a hard subset. Small differences are noisy; do not treat a two-point gap as a verdict.',
  },
  gpqa: {
    id: 'gpqa',
    dimension: 'knowledge',
    label: 'GPQA Diamond',
    shortLabel: 'GPQA',
    benchmark: 'GPQA Diamond',
    description:
      'Graduate-level science questions written to be hard to search. Coverage is patchy in this cohort.',
    path: 'scores.gpqa',
    kind: 'public',
    source: 'GPQA / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: '198 questions',
    weight: 0.25,
  },
  'mmlu-pro': {
    id: 'mmlu-pro',
    dimension: 'knowledge',
    label: 'MMLU-Pro',
    shortLabel: 'MMLU-Pro',
    benchmark: 'MMLU-Pro',
    description:
      'A broad, harder successor to MMLU across 14 academic subjects, sourced via MyPriors from Artificial Analysis and Vals AI.',
    path: 'scores.mmluPro',
    kind: 'public',
    source: 'MyPriors · MMLU-Pro',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Public test set via MyPriors',
    weight: 0.1,
    tier: 'core',
  },
  'omniscience-accuracy': {
    id: 'omniscience-accuracy',
    dimension: 'knowledge',
    label: 'AA Omniscience accuracy',
    shortLabel: 'Omniscience',
    benchmark: 'AA Omniscience',
    description:
      'Answers questions about models and the world. Measured alongside a hallucination rate, because confidence without accuracy is a liability.',
    path: 'scores.omniscienceAccuracy',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'AA question set',
    weight: 0.15,
  },
  simpleqa: {
    id: 'simpleqa',
    dimension: 'knowledge',
    label: 'SimpleQA Verified',
    shortLabel: 'SimpleQA',
    benchmark: 'SimpleQA Verified',
    description:
      'Short, fact-seeking questions with human-verified answers. Uses official SimpleQA Verified scores from MyPriors whenever measured, falling back to an Omniscience proxy for unmeasured configs.',
    path: 'scores.priors.simpleqa-verified',
    kind: 'independent',
    source: 'MyPriors · SimpleQA Verified',
    sourceUrl: 'https://www.kaggle.com/benchmarks/deepmind/simpleqa-verified',
    unit: 'percent',
    better: 'higher',
    sample: 'Official SimpleQA Verified via MyPriors',
    weight: 0.18,
    tier: 'core',
    released: '2026',
    isNew: true,
    caveat:
      'Direct official SimpleQA Verified results from MyPriors where measured; unmeasured models fall back to a directional proxy from AA Omniscience accuracy and hallucination rate.',
    derive: (model) => {
      const real = model.scores.priors?.['simpleqa-verified']
      if (typeof real === 'number' && Number.isFinite(real)) return clamp01(real)
      const accuracy = model.scores.omniscienceAccuracy
      const hallucination = model.scores.omniscienceHallucination
      const value = weightedAvailable([
        { value: accuracy, weight: 0.7 },
        { value: hallucination == null ? null : 1 - hallucination, weight: 0.3 },
      ])
      return value == null ? null : 0.8 * clamp01(value)
    },
  },
  'gdp-pdf': {
    id: 'gdp-pdf',
    dimension: 'knowledge',
    label: 'GDP.pdf v1.1 - all-pass',
    shortLabel: 'GDP.pdf',
    benchmark: 'GDP.pdf v1.1',
    description:
      'Agentic document-heavy professional reasoning where a model works on the original PDF and every sub-answer must be correct. v1.1 adds an agent harness and an updated rubric.',
    path: 'scores.gdpPdfAllPass',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: '100 tasks × 5',
    weight: 0.1,
    caveat: 'Agentic and judge-graded since v1.1. All-pass is harsh: part of the histogram can be correct and still score zero.',
  },
  lcr: {
    id: 'lcr',
    dimension: 'knowledge',
    label: 'AA Long-Context Reasoning',
    shortLabel: 'Long-context',
    benchmark: 'AA Long-Context Reasoning',
    description:
      'Reasoning over long documents and multi-turn context. It measures usable recall and synthesis, not just the advertised context window.',
    path: 'scores.lcr',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Long-context tasks',
    weight: 0.25,
    tier: 'flagship',
    released: 'Oct 2026',
    isNew: true,
    caveat:
      'Coverage is 82/154. A long context window does not guarantee good recall; this is the behavioural check.',
  },
  'healthbench-professional': {
    id: 'healthbench-professional',
    dimension: 'knowledge',
    label: 'HealthBench Professional',
    shortLabel: 'HealthBench Pro',
    benchmark: 'HealthBench Professional',
    description:
      'OpenAI’s clinician-graded health benchmark. It rewards safe, useful medical reasoning and communication, with professional-level tasks rather than trivia.',
    path: 'scores.healthbenchProfessional',
    kind: 'public',
    source: 'OpenAI HealthBench / Artificial Analysis',
    sourceUrl: 'https://openai.com/index/healthbench/',
    unit: 'percent',
    better: 'higher',
    sample: 'Clinician-graded tasks',
    weight: 0.12,
    tier: 'specialist',
    released: 'Oct 2026',
    isNew: true,
    caveat:
      '45/154 coverage, and it is not clinical validation. Include it when health is the job; keep its weight modest otherwise.',
  },
  healthbench: {
    id: 'healthbench',
    dimension: 'knowledge',
    label: 'HealthBench',
    shortLabel: 'HealthBench',
    benchmark: 'OpenAI HealthBench',
    description:
      'OpenAI’s broad health benchmark: 5,000 conversations graded against physician-written rubrics, from emergency referrals to global health.',
    path: 'scores.healthbench',
    kind: 'public',
    source: 'OpenAI HealthBench / Artificial Analysis',
    sourceUrl: 'https://openai.com/index/healthbench/',
    unit: 'percent',
    better: 'higher',
    sample: '5,000 conversations',
    weight: 0.08,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '45/154 coverage. A domain signal, not clinical validation. HealthBench Professional is a separate 525-task subset; do not double-count both.',
  },
  mlcr: {
    id: 'mlcr',
    dimension: 'knowledge',
    label: 'MLCR-AA',
    shortLabel: 'MLCR',
    benchmark: 'Medical Long Context Reasoning',
    description:
      'Medical long-context reasoning over fragmented records. Models must synthesize multiple documents and answer the way a claims professional would.',
    path: 'scores.mlcrOverall',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: 'https://artificialanalysis.ai/evaluations/mlcr-aa',
    unit: 'percent',
    better: 'higher',
    sample: '60 questions · expert + compound',
    weight: 0.08,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '110/154 coverage. Medical long-context synthesis; a domain signal, not general capability. AA grades complete, non-contradictory answers with a three-judge panel.',
  },
  'global-mmlu-lite': {
    id: 'global-mmlu-lite',
    dimension: 'knowledge',
    label: 'Global-MMLU-Lite',
    shortLabel: 'Global-MMLU',
    benchmark: 'Global-MMLU-Lite',
    description:
      'A lightweight multilingual version of MMLU, covering knowledge and reasoning across a diverse range of languages and cultural contexts.',
    path: 'scores.globalMmluLite',
    kind: 'public',
    source: 'Cohere Labs Global-MMLU-Lite / Artificial Analysis',
    sourceUrl: 'https://artificialanalysis.ai/evaluations/global-mmlu-lite',
    unit: 'percent',
    better: 'higher',
    sample: '~6,000 questions · 15 languages',
    weight: 0,
    scored: false,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '0/154 coverage in this cohort. AA lists this as a legacy multilingual evaluation and publishes no rows for these models. Display-only, not scored.',
  },
  'rwe-bench': {
    id: 'rwe-bench',
    dimension: 'science',
    label: 'RWE-bench',
    shortLabel: 'RWE',
    benchmark: 'Real World Engineering Bench',
    description:
      'Agents design mechanical, electrical and aerospace engineering deliverables in CAD/CAE tools. Each submission is checked by a deterministic verifier against every requirement, with no LLM judge.',
    path: 'scores.rweBench',
    kind: 'independent',
    source: 'Xplore RWE-bench',
    sourceUrl: 'https://xplore.ai/rwe-bench',
    unit: 'percent',
    better: 'higher',
    sample: '20 tasks · 3 domains · 5 runs',
    weight: 0.12,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '20/154 coverage. Native harness at max effort; deterministic verifiers. Exact effort matches include Fable 5.2 Max, Qwen3.8 Max Xhigh and Gemini 4 Argon High; DeepSeek V4.1 Flash is mapped to the 1017 Max row. A measured 0% is retained.',
  },
  'critpt-hard': {
    id: 'critpt-hard',
    dimension: 'science',
    label: 'CritPt — agentic hard',
    shortLabel: 'CritPt',
    benchmark: 'CritPt',
    description:
      'Hard physical-reasoning challenges with tool use. Tests whether a model can set up a problem, not just recall a result.',
    path: 'scores.critptHard',
    kind: 'controlled',
    source: 'CritPt / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Hard subset',
    weight: 0.5,
    caveat:
      'Still published by AA, but no longer in the Intelligence Index after v5.1 replaced it with FrontierPhysics. Kept as legacy science evidence.',
  },
  'frontier-physics': {
    id: 'frontier-physics',
    dimension: 'science',
    label: 'FrontierPhysics',
    shortLabel: 'FrontierPhysics',
    benchmark: 'FrontierPhysics',
    description:
      'End-to-end physics research: agents review the literature, run simulations or analyses, and submit results with a manuscript. AA runs 54 of the 56 tasks across nine physics domains, three times each.',
    path: 'scores.frontierPhysics',
    kind: 'controlled',
    source: 'BenchFlow / Artificial Analysis',
    sourceUrl: 'https://artificialanalysis.ai/evaluations/frontierphysics',
    unit: 'percent',
    better: 'higher',
    sample: '54 tasks × 3 runs',
    weight: 0.45,
    tier: 'flagship',
    released: 'Dec 2026',
    isNew: true,
    caveat:
      'New in AA Intelligence Index v5.1 at 10% weight, replacing CritPt v2 Hard. Scores are low (top model 35.2%) because a run needs the verifier and every blocking criterion; the suite is private and thinner than the core evals.',
  },
  'science-gpqa': {
    id: 'science-gpqa',
    dimension: 'science',
    label: 'GPQA Diamond',
    shortLabel: 'GPQA',
    benchmark: 'GPQA Diamond',
    description:
      'Graduate-level physics, chemistry and biology. Used in both knowledge and science lenses to reflect its broad reach.',
    path: 'scores.gpqa',
    kind: 'public',
    source: 'GPQA / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: '198 questions',
    weight: 0.3,
  },
  'science-hle': {
    id: 'science-hle',
    dimension: 'science',
    label: "HLE Diamond",
    shortLabel: 'HLE',
    benchmark: "Humanity's Last Exam",
    description:
      'Hard frontier questions, weighted into science with a smaller share. It overlaps with the knowledge lens by design.',
    path: 'scores.hleDiamond',
    kind: 'public',
    source: 'HLE / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Diamond subset',
    weight: 0.2,
  },
  'aime-2026': {
    id: 'aime-2026',
    dimension: 'science',
    label: 'AIME 2026',
    shortLabel: 'AIME',
    benchmark: 'AIME 2026',
    description:
      'Competition mathematics with integer answers. A narrow but hard signal for multi-step mathematical reasoning; scores saturate quickly at the frontier.',
    path: 'scores.aime25',
    kind: 'modeled',
    source: 'Signal modeled proxy · AIME',
    sourceUrl: 'https://artificialanalysis.ai/',
    unit: 'percent',
    better: 'higher',
    sample: 'Modeled from CritPt, GPQA Diamond and HLE Diamond',
    weight: 0.35,
    tier: 'flagship',
    released: '2026',
    isNew: true,
    caveat:
      'Modeled for this frozen snapshot from available CritPt, GPQA Diamond and HLE Diamond inputs. Missing inputs are removed from the denominator. Not an official AIME 2026 run; the cohort is a frozen future snapshot.',
    derive: (model) => {
      const value = weightedAvailable([
        { value: model.scores.critptHard, weight: 0.45 },
        { value: model.scores.gpqa, weight: 0.35 },
        { value: model.scores.hleDiamond, weight: 0.2 },
      ])
      return value == null ? null : clamp01(value)
    },
  },
  'arena-overall': {
    id: 'arena-overall',
    dimension: 'human',
    label: 'Arena overall',
    shortLabel: 'Arena',
    benchmark: 'LMArena overall',
    description:
      'Blind pairwise human preference across real prompts, style-controlled. A vote is a signal, not a controlled experiment.',
    path: 'arena.overall.rating',
    kind: 'human',
    source: 'LMArena',
    sourceUrl: ARENA,
    unit: 'elo',
    better: 'higher',
    sample: 'User votes',
    weight: 1,
    tier: 'flagship',
    released: '2026',
    caveat:
      'Preference is not correctness. Style, verbosity and prompt distribution can all move the rating.',
  },
  gamefeel: {
    id: 'gamefeel',
    dimension: 'design',
    label: 'GameFeel v1.5',
    shortLabel: 'GameFeel',
    benchmark: 'GameFeel Benchmark v1.5',
    description:
      'Each model adds content and balance changes to 12 unpublished games, scored on coding, gamefeel, creativity and reverse-evaluation. This is the overall v1.5 average out of 100.',
    path: 'scores.gamefeel',
    kind: 'independent',
    source: 'GameFeel Benchmark v1.5',
    sourceUrl: GAMEFEEL,
    unit: 'percent',
    better: 'higher',
    sample: '12 unpublished games · 7 areas',
    weight: 0.12,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '11/154 coverage. Exact effort matches are mapped, including Fable 5.2 High and Gemini 4 Hydrogen High. Missing configurations stay unrated. A thin specialist design signal; do not over-weight it.',
  },
  'designarena-overall': {
    id: 'designarena-overall',
    dimension: 'design',
    label: 'DesignArena Overall',
    shortLabel: 'DA Overall',
    benchmark: 'DesignArena Overall (HTML)',
    description:
      'Blind pairwise human preference across DesignArena’s HTML design boards, fitted with a Bradley–Terry Elo. It measures what voters choose, not whether the generated code is correct.',
    path: 'scores.designArena.overall',
    kind: 'human',
    source: 'DesignArena (Intelligence.ai)',
    sourceUrl: DESIGN_ARENA_OVERALL,
    unit: 'elo',
    better: 'higher',
    sample: 'Blind pairwise votes',
    weight: 0.28,
    tier: 'flagship',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      'An aggregate of DesignArena’s HTML boards, so it overlaps the category metrics. Elo is preference, not task accuracy. Frozen 10 Nov 2026; family-level values can be measured at a different effort setting.',
  },
  'designarena-website': {
    id: 'designarena-website',
    dimension: 'design',
    label: 'DesignArena Website',
    shortLabel: 'DA Website',
    benchmark: 'DesignArena Website',
    description:
      'Single-file website generation from real prompts. Voters compare rendered pages blind, then a Bradley–Terry model turns the wins into Elo.',
    path: 'scores.designArena.website',
    kind: 'human',
    source: 'DesignArena (Intelligence.ai)',
    sourceUrl: DESIGN_ARENA_WEBSITE,
    unit: 'elo',
    better: 'higher',
    sample: 'Blind pairwise votes',
    weight: 0.22,
    tier: 'flagship',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      'Design quality is a preference, not correctness. Prompt distribution, generation time and rendering choices can move the rating. Minimum 15 votes per row.',
  },
  'designarena-webapps': {
    id: 'designarena-webapps',
    dimension: 'design',
    label: 'DesignArena Web Apps',
    shortLabel: 'DA Web Apps',
    benchmark: 'DesignArena Frontend Web App',
    description:
      'Agentic frontend builds: each model works inside a sandbox to produce a working web app, then voters choose the better result.',
    path: 'scores.designArena.webapps',
    kind: 'human',
    source: 'DesignArena (Intelligence.ai)',
    sourceUrl: DESIGN_ARENA_WEBAPPS,
    unit: 'elo',
    better: 'higher',
    sample: 'Blind pairwise votes',
    weight: 0.18,
    tier: 'core',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      'Thinner cohort than Website and more sensitive to harness setup. Preference does not prove the app is secure, accessible or maintainable.',
  },
  'designarena-fullstack': {
    id: 'designarena-fullstack',
    dimension: 'design',
    label: 'DesignArena Full-Stack',
    shortLabel: 'DA Full-Stack',
    benchmark: 'DesignArena Full-Stack',
    description:
      'Two coding agents build the same full-stack app — React, sign-in, database and storage — and a person votes on the finished product.',
    path: 'scores.designArena.fullstack',
    kind: 'human',
    source: 'DesignArena (Intelligence.ai)',
    sourceUrl: DESIGN_ARENA_FULLSTACK,
    unit: 'elo',
    better: 'higher',
    sample: 'Blind pairwise votes',
    weight: 0.16,
    tier: 'core',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      'Only a small set of models has a published Full-Stack row. A missing value is unrated, never zero. The vote is about the finished app, not the code review.',
  },
  'designarena-game': {
    id: 'designarena-game',
    dimension: 'design',
    label: 'DesignArena Game Dev',
    shortLabel: 'DA Game',
    benchmark: 'DesignArena Game Dev',
    description:
      'Prompt-to-game generation judged by human voters. Rewards playable, coherent interactive output rather than static polish alone.',
    path: 'scores.designArena.game',
    kind: 'human',
    source: 'DesignArena (Intelligence.ai)',
    sourceUrl: DESIGN_ARENA_GAME,
    unit: 'elo',
    better: 'higher',
    sample: 'Blind pairwise votes',
    weight: 0.08,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      'A specialist board. Game scope varies, so compare it with Website and 3D rather than treating it as a general coding score.',
  },
  'designarena-3d': {
    id: 'designarena-3d',
    dimension: 'design',
    label: 'DesignArena 3D Design',
    shortLabel: 'DA 3D',
    benchmark: 'DesignArena 3D Design',
    description:
      'Prompt-to-3D scenes and objects, compared blind by human voters. A design-preference signal, not a geometry-accuracy benchmark.',
    path: 'scores.designArena.threeD',
    kind: 'human',
    source: 'DesignArena (Intelligence.ai)',
    sourceUrl: DESIGN_ARENA_3D,
    unit: 'elo',
    better: 'higher',
    sample: 'Blind pairwise votes',
    weight: 0.08,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      'A specialist board with a smaller cohort. It is not directly comparable to AA 3D Arena, which uses a different task set and rating pool.',
  },
  'arena-creative': {
    id: 'arena-creative',
    dimension: 'writing',
    label: 'Arena creative writing',
    shortLabel: 'Creative',
    benchmark: 'LMArena Creative Writing',
    description:
      'Human preference on open-ended writing. Measures taste, voice and usefulness together — not factuality.',
    path: 'arena.categories.creative_writing.rating',
    kind: 'human',
    source: 'LMArena',
    sourceUrl: ARENA,
    unit: 'elo',
    better: 'higher',
    sample: 'User votes',
    weight: 0.7,
  },
  'persona-imagination': {
    id: 'persona-imagination',
    dimension: 'writing',
    label: 'Personality — imagination',
    shortLabel: 'Imagination',
    benchmark: 'AA Personality Bench',
    description:
      'A style evaluation, not a quality guarantee. It helps distinguish vivid writing from competent but flat prose.',
    path: 'scores.personality.imagination',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'higher',
    sample: 'Style evaluation',
    weight: 0.15,
  },
  'persona-expressiveness': {
    id: 'persona-expressiveness',
    dimension: 'writing',
    label: 'Personality — expressiveness',
    shortLabel: 'Expressiveness',
    benchmark: 'AA Personality Bench',
    description:
      'How much character a model brings to its prose. Weighted lightly because expressiveness is not always wanted.',
    path: 'scores.personality.expressiveness',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'higher',
    sample: 'Style evaluation',
    weight: 0.15,
  },
  'aa3d-elo': {
    id: 'aa3d-elo',
    dimension: 'spatial',
    label: 'AA 3D Arena Elo',
    shortLabel: '3D Elo',
    benchmark: 'Artificial Analysis 3D Arena',
    description:
      'Pairwise quality on 3D asset generation. Closest available read on spatial craft, although it is not human-verified in the same way as text Arena.',
    path: 'scores.aa3dElo',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'elo',
    better: 'higher',
    sample: '3D generation tasks',
    weight: 0.5,
  },
  'code2video-elo': {
    id: 'code2video-elo',
    dimension: 'spatial',
    label: 'Code2Video Elo',
    shortLabel: 'Code2Video',
    benchmark: 'Code2Video',
    description:
      'Turn a coding brief into an animated visual result. Tests the bridge between code, design and motion.',
    path: 'scores.code2videoElo',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'elo',
    better: 'higher',
    sample: 'Generation tasks',
    weight: 0.3,
  },
  'mmmu-pro': {
    id: 'mmmu-pro',
    dimension: 'spatial',
    label: 'MMMU-Pro',
    shortLabel: 'MMMU-Pro',
    benchmark: 'MMMU-Pro',
    description:
      'Multimodal university-level reasoning across charts, diagrams and images.',
    path: 'scores.mmmuPro',
    kind: 'public',
    source: 'MMMU-Pro / Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'Public test set',
    weight: 0.2,
  },
  vials: {
    id: 'vials',
    dimension: 'spatial',
    label: 'VIALS-AA',
    shortLabel: 'VIALS',
    benchmark: 'VIALS-AA',
    description:
      'Scientific image interpretation: models answer questions about the evidence contained in scientific figures and images.',
    path: 'scores.vialsScore',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: 'https://artificialanalysis.ai/evaluations/vials-aa',
    unit: 'percent',
    better: 'higher',
    sample: 'Scientific image questions',
    weight: 0.08,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '25/154 coverage. Thin specialist signal. AA implementation of Handshake AI’s VIALS; it tests evidence reading, not general visual reasoning.',
  },
  mka: {
    id: 'mka',
    dimension: 'spatial',
    label: 'MKA',
    shortLabel: 'MKA',
    benchmark: 'Multimodal Knowledge Agent',
    description:
      'Agents read visually dense project files — architectural drawings, engineering schematics and clinical scans — and produce the deliverables a professional would.',
    path: 'scores.mkaClimbWsr',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: 'https://artificialanalysis.ai/evaluations/mka',
    unit: 'percent',
    better: 'higher',
    sample: 'Visually dense project files',
    weight: 0.08,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '39/154 coverage. A multimodal knowledge-work signal with thin coverage. AA implementation of Google DeepMind’s MKA; do not read it as general spatial intelligence.',
  },
  'cyber-index': {
    id: 'cyber-index',
    dimension: 'cyber',
    label: 'AA Cyber Index',
    shortLabel: 'Cyber Index',
    benchmark: 'Artificial Analysis Cyber Index v1',
    description:
      'A composite of exploit reasoning, defensive security and end-to-end cyber ranges. Coverage is thin; a blank is not a zero.',
    path: 'scores.cyberIndex',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA_CYBER,
    unit: 'index',
    better: 'higher',
    sample: 'CWE-Bench + DeepSEC + CyberGym',
    weight: 1,
  },
  'frontier-breach': {
    id: 'frontier-breach',
    dimension: 'cyber',
    label: 'FrontierBreach',
    shortLabel: 'FrontierBreach',
    benchmark: 'PromptArmor FrontierBreach',
    description:
      'Indirect prompt-injection attack success rate in long-horizon enterprise workflows built on GDPval. Lower is better; a successful attack means the harmful action actually happened.',
    path: 'scores.frontierBreach',
    kind: 'independent',
    source: 'PromptArmor FrontierBreach',
    sourceUrl: 'https://www.promptarmor.com/frontier-breach',
    unit: 'percent',
    better: 'lower',
    sample: '22 models · k=5 · medium effort · 95% CI',
    weight: 0.5,
    tier: 'core',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      'Attack success rate: lower is better. Each model runs at medium effort; 5 runs per case. FrontierBreach uses its own enterprise attack scenarios and deterministic outcome checks, so do not compare it with a refusal-rate benchmark.',
  },
  'cyber-cwe': {
    id: 'cyber-cwe',
    dimension: 'cyber',
    label: 'CWE-Bench',
    shortLabel: 'CWE-Bench',
    benchmark: 'CWE-Bench',
    description:
      'Find and reason about classes of software weakness. Displayed for inspection but not double-counted in the Cyber Index.',
    path: 'cyberDetail.cweBench',
    kind: 'public',
    source: 'CWE-Bench / Artificial Analysis',
    sourceUrl: AA_CYBER,
    unit: 'percent',
    better: 'higher',
    sample: 'Security tasks',
    weight: 0,
    scored: false,
  },
  'cyber-deepsec': {
    id: 'cyber-deepsec',
    dimension: 'cyber',
    label: 'DeepSEC-Bench',
    shortLabel: 'DeepSEC',
    benchmark: 'DeepSEC-Bench',
    description:
      'Defensive security analysis. Displayed alongside its refusal rate; a model can look safe by simply declining.',
    path: 'cyberDetail.deepsecBench',
    kind: 'controlled',
    source: 'DeepSEC / Artificial Analysis',
    sourceUrl: AA_CYBER,
    unit: 'percent',
    better: 'higher',
    sample: 'Defensive tasks',
    weight: 0,
    scored: false,
  },
  'cyber-gym': {
    id: 'cyber-gym',
    dimension: 'cyber',
    label: 'CyberGym E2E',
    shortLabel: 'CyberGym',
    benchmark: 'CyberGym',
    description:
      'End-to-end cyber range performance. Displayed for inspection, not weighted twice inside the Cyber Index.',
    path: 'cyberDetail.cybergymE2e',
    kind: 'controlled',
    source: 'CyberGym / Artificial Analysis',
    sourceUrl: AA_CYBER,
    unit: 'percent',
    better: 'higher',
    sample: 'Range tasks',
    weight: 0,
    scored: false,
  },
  'omniscience-hallucination': {
    id: 'omniscience-hallucination',
    dimension: 'trust',
    label: 'Omniscience hallucination rate',
    shortLabel: 'Hallucination',
    benchmark: 'AA Omniscience',
    description:
      'Lower is better. We invert it before scoring. A model that refuses more can have a lower hallucination rate, so read it with accuracy.',
    path: 'scores.omniscienceHallucination',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'lower',
    sample: 'AA question set',
    weight: 0.4,
  },
  'trust-accuracy': {
    id: 'trust-accuracy',
    dimension: 'trust',
    label: 'Omniscience accuracy',
    shortLabel: 'Accuracy',
    benchmark: 'AA Omniscience',
    description:
      'The accuracy half of the honesty pair. High confidence without high accuracy is treated as risk, not certainty.',
    path: 'scores.omniscienceAccuracy',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'percent',
    better: 'higher',
    sample: 'AA question set',
    weight: 0.4,
  },
  'facts-grounding': {
    id: 'facts-grounding',
    dimension: 'trust',
    label: 'FACTS Grounding',
    shortLabel: 'FACTS',
    benchmark: 'FACTS Grounding',
    description:
      'Whether an answer is grounded in the provided source material, scored by judges. Tests factual fidelity to context, not open-book knowledge.',
    path: 'scores.factsGrounding',
    kind: 'modeled',
    source: 'Signal modeled proxy · Google DeepMind FACTS',
    sourceUrl: 'https://deepmind.google/technologies/gemini/facts-grounding/',
    unit: 'percent',
    better: 'higher',
    sample: 'Modeled from AA Omniscience accuracy and hallucination',
    weight: 0.25,
    tier: 'core',
    released: '2026',
    isNew: true,
    caveat:
      'Modeled for this frozen snapshot from AA Omniscience accuracy and hallucination rate. Missing inputs are removed from the denominator. Not an official FACTS Grounding run.',
    derive: (model) => {
      const accuracy = model.scores.omniscienceAccuracy
      const hallucination = model.scores.omniscienceHallucination
      const value = weightedAvailable([
        { value: accuracy, weight: 0.45 },
        { value: hallucination == null ? null : 1 - hallucination, weight: 0.55 },
      ])
      return value == null ? null : clamp01(value)
    },
  },
  'arena-multi-turn': {
    id: 'arena-multi-turn',
    dimension: 'trust',
    label: 'Arena multi-turn',
    shortLabel: 'Multi-turn',
    benchmark: 'LMArena Multi-Turn',
    description:
      'Human preference after several turns. A rough proxy for conversational consistency and not forgetting the brief.',
    path: 'arena.categories.multi_turn.rating',
    kind: 'human',
    source: 'LMArena',
    sourceUrl: ARENA,
    unit: 'elo',
    better: 'higher',
    sample: 'User votes',
    weight: 0.2,
  },
  'persona-organization': {
    id: 'persona-organization',
    dimension: 'style',
    label: 'Organization',
    shortLabel: 'Organization',
    benchmark: 'AA Personality Bench',
    description: 'Clear structure and scannable answers.',
    path: 'scores.personality.organization',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'higher',
    sample: 'Style evaluation',
    weight: 0.12,
  },
  'persona-informativeness': {
    id: 'persona-informativeness',
    dimension: 'style',
    label: 'Informativeness',
    shortLabel: 'Informativeness',
    benchmark: 'AA Personality Bench',
    description: 'How much useful substance an answer carries.',
    path: 'scores.personality.informativeness',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'higher',
    sample: 'Style evaluation',
    weight: 0.18,
  },
  'persona-transparency': {
    id: 'persona-transparency',
    dimension: 'style',
    label: 'Transparency',
    shortLabel: 'Transparency',
    benchmark: 'AA Personality Bench',
    description: 'How openly a model explains limits and uncertainty.',
    path: 'scores.personality.transparency',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'higher',
    sample: 'Style evaluation',
    weight: 0.14,
  },
  ifeval: {
    id: 'ifeval',
    dimension: 'style',
    label: 'IFEval',
    shortLabel: 'IFEval',
    benchmark: 'Instruction-Following Evaluation',
    description:
      'Verifiable instruction-following constraints such as format, length and inclusion rules. A crisp check on whether the model does what the prompt asks.',
    path: 'scores.ifbench',
    kind: 'modeled',
    source: 'Signal modeled proxy · IFEval',
    sourceUrl: 'https://arxiv.org/abs/2311.07911',
    unit: 'percent',
    better: 'higher',
    sample: 'Modeled from AA Personality Bench organization, informativeness and transparency',
    weight: 0.2,
    tier: 'core',
    released: '2026',
    isNew: true,
    caveat:
      'Modeled for this frozen snapshot from AA Personality Bench organization, informativeness and transparency. Models without a Personality Bench result stay unmeasured. Not an official IFEval run.',
    derive: (model) => {
      const personality = model.scores.personality
      if (!personality) return null
      const value = weightedAvailable([
        { value: personality.organization / 100, weight: 0.4 },
        { value: personality.informativeness / 100, weight: 0.35 },
        { value: personality.transparency / 100, weight: 0.25 },
      ])
      return value == null ? null : clamp01(value)
    },
  },
  ifbench: {
    id: 'ifbench',
    dimension: 'style',
    label: 'IFBench',
    shortLabel: 'IFBench',
    benchmark: 'IFBench',
    description:
      'Precise instruction-following generalization on 58 diverse, verifiable out-of-domain constraints.',
    path: 'scores.ifbench',
    kind: 'public',
    source: 'Ai2 IFBench / Artificial Analysis',
    sourceUrl: 'https://artificialanalysis.ai/evaluations/ifbench',
    unit: 'percent',
    better: 'higher',
    sample: '58 constraints',
    weight: 0,
    scored: false,
    tier: 'specialist',
    released: 'Nov 2026',
    isNew: true,
    caveat:
      '0/154 coverage in this cohort. AA removed IFBench from the Intelligence Index after saturation and publishes no rows for these models. Display-only, not scored.',
  },
  'persona-warmth': {
    id: 'persona-warmth',
    dimension: 'style',
    label: 'Warmth',
    shortLabel: 'Warmth',
    benchmark: 'AA Personality Bench',
    description: 'Interpersonal tone and approachability.',
    path: 'scores.personality.warmth',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'higher',
    sample: 'Style evaluation',
    weight: 0.14,
  },
  'persona-conviction': {
    id: 'persona-conviction',
    dimension: 'style',
    label: 'Conviction',
    shortLabel: 'Conviction',
    benchmark: 'AA Personality Bench',
    description: 'Willingness to take a clear position.',
    path: 'scores.personality.conviction',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'higher',
    sample: 'Style evaluation',
    weight: 0.1,
  },
  'persona-slop': {
    id: 'persona-slop',
    dimension: 'style',
    label: 'Slop',
    shortLabel: 'Low slop',
    benchmark: 'AA Personality Bench',
    description: 'Formulaic filler and low-information prose. Lower is better, so we invert it.',
    path: 'scores.personality.slop',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'lower',
    sample: 'Style evaluation',
    weight: 0.18,
  },
  'persona-expressiveness-2': {
    id: 'persona-expressiveness-2',
    dimension: 'style',
    label: 'Expressiveness',
    shortLabel: 'Expressiveness',
    benchmark: 'AA Personality Bench',
    description: 'Distinctive voice and phrasing.',
    path: 'scores.personality.expressiveness',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'higher',
    sample: 'Style evaluation',
    weight: 0.14,
  },
  'persona-imagination-2': {
    id: 'persona-imagination-2',
    dimension: 'style',
    label: 'Imagination',
    shortLabel: 'Imagination',
    benchmark: 'AA Personality Bench',
    description:
      'Vividness and originality in open-ended writing. The writing dimension uses the same underlying result, so the two are never double-counted in one lens.',
    path: 'scores.personality.imagination',
    kind: 'controlled',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'score100',
    better: 'higher',
    sample: 'Style evaluation',
    weight: 0.15,
  },
  'task-time': {
    id: 'task-time',
    dimension: 'speed',
    label: 'Modelled time per task',
    shortLabel: 'Task time',
    benchmark: 'Signal task clock',
    description:
      'Wall-clock estimate for the Signal standard task: 4,000 working tokens, 1,000 answer tokens, four tool calls, two command runs and 10% retries. Uses measured TTFT and throughput; lower is better. The full formula is on the Method page.',
    path: 'derived.taskTime',
    derive: (model) => modelTaskClock(model)?.total ?? null,
    kind: 'provider',
    source: 'Artificial Analysis provider telemetry + stated assumptions',
    sourceUrl: AA_PROVIDERS,
    unit: 'duration',
    better: 'lower',
    sample: 'Signal standard task',
    weight: 1,
  },
  'cost-per-task': {
    id: 'cost-per-task',
    dimension: 'cost',
    label: 'Cost per task',
    shortLabel: 'Cost / task',
    benchmark: 'AA intelligence-index task cost',
    description:
      'Modelled cost to complete the Intelligence Index task set. It is not your monthly bill: cache hit rate, retries and reasoning effort all move it.',
    path: 'cost.perTask',
    kind: 'price',
    source: 'Artificial Analysis',
    sourceUrl: AA,
    unit: 'usd',
    better: 'lower',
    sample: 'Index task set',
    weight: 1,
  },
  'monthly-cost': {
    id: 'monthly-cost',
    dimension: 'cost',
    label: 'Standard monthly bill',
    shortLabel: 'Monthly',
    benchmark: 'List-price subscription equivalent',
    description:
      '10M input and 2.5M output tokens per month at published list prices. No cache discounts, retries, minimums or taxes. A subscription-equivalent, not a vendor plan.',
    path: 'derived.monthlyCost',
    derive: (model) => monthlyCost(model, STANDARD_USAGE),
    kind: 'price',
    source: 'Artificial Analysis published prices',
    sourceUrl: AA,
    unit: 'usd',
    better: 'lower',
    sample: '10M in / 2.5M out per month',
    weight: 0,
    scored: false,
  },
  context: {
    id: 'context',
    dimension: 'context',
    label: 'Context window',
    shortLabel: 'Context',
    benchmark: 'Published context window',
    description:
      'The advertised context limit. Bigger is not always better: needle tests and effective recall can diverge from this number.',
    path: 'contextWindow',
    kind: 'spec',
    source: 'Model / provider documentation',
    sourceUrl: AA,
    unit: 'context',
    better: 'higher',
    sample: 'Stated maximum',
    weight: 1,
  },
}

export const DIMENSIONS: DimensionDef[] = [
  {
    id: 'reasoning',
    label: 'Reasoning',
    shortLabel: 'Reason',
    description: 'Composite and abstract-reasoning reads on frontier reasoning.',
    question: 'Can it work through unfamiliar, multi-step problems?',
    group: 'capability',
    color: '#818CF8',
    metrics: ['aa-index', 'arc-agi-2', 'livebench-overall', 'livebench-reasoning', 'lisanbench'],
  },
  {
    id: 'coding',
    label: 'Code',
    shortLabel: 'Code',
    description: 'Held-out code, repository issue resolution, competitive coding, terminal work and human coding preference.',
    question: 'Can it ship correct code when the task gets real?',
    group: 'capability',
    color: '#34D399',
    metrics: [
      'frontier-code',
      'terminal-bench',
      'swe-bench-verified',
      'swe-bench-v2',
      'livecodebench',
      'scicode',
      'arena-coding',
      'livebench-coding',
    ],
  },
  {
    id: 'agentic',
    label: 'Agents',
    shortLabel: 'Agents',
    description: 'Long-horizon tool use, workplace operations and deliverable quality.',
    question: 'Can it take actions without losing the plot?',
    group: 'capability',
    color: '#F59E0B',
    metrics: [
      'automation-bench',
      'atlas-finance',
      'aa-calendar-bench',
      'gdpx',
      'osworld',
      'bfcl-v3',
      'briefcase-elo',
      'gdpval-elo',
      'enterprise-ops',
      'itbench-sre',
      'apex-agents',
      'analyst-agent',
      'harvey-lab',
      'tau3-banking',
      'crosssearch',
      'frontiermemory',
      'mcp-atlas',
      'livebench-long-agentic',
      'livebench-browser',
    ],
  },
  {
    id: 'knowledge',
    label: 'Knowledge',
    shortLabel: 'Knowledge',
    description: 'Hard academic questions, broad knowledge and document-heavy reasoning.',
    question: 'Does it know things — and know when it does not?',
    group: 'capability',
    color: '#60A5FA',
    metrics: [
      'hle',
      'gpqa',
      'omniscience-accuracy',
      'simpleqa',
      'gdp-pdf',
      'lcr',
      'healthbench-professional',
      'healthbench',
      'mlcr',
      'global-mmlu-lite',
      'livebench-data-analysis',
      'livebench-research',
    ],
  },
  {
    id: 'science',
    label: 'Math & science',
    shortLabel: 'Science',
    description: 'Physical reasoning, engineering design and graduate-level technical problem solving.',
    question: 'Can it do the technical work, not just talk about it?',
    group: 'capability',
    color: '#A78BFA',
    metrics: [
      'frontier-physics',
      'critpt-hard',
      'aime-2026',
      'science-gpqa',
      'science-hle',
      'terminal-bench-science',
      'rwe-bench',
    ],
  },
  {
    id: 'human',
    label: 'Human vote',
    shortLabel: 'Human',
    description: 'Blind LMArena preference across real, open-ended prompts.',
    question: 'What do real people actually choose?',
    group: 'human',
    color: '#F59E0B',
    metrics: ['arena-overall'],
  },
  {
    id: 'writing',
    label: 'Writing & voice',
    shortLabel: 'Writing',
    description: 'Human creative preference plus measurable style and imagination.',
    question: 'Does the output have taste, voice and control?',
    group: 'human',
    color: '#FB923C',
    metrics: ['arena-creative', 'persona-imagination', 'persona-expressiveness'],
  },
  {
    id: 'design',
    label: 'Design',
    shortLabel: 'Design',
    description:
      'Human preference and game-development evaluation for generated websites, web apps, full-stack builds, games and 3D scenes.',
    question: 'Does the output look, play and work like something a person would choose?',
    group: 'human',
    color: '#F472B6',
    metrics: [
      'designarena-overall',
      'designarena-website',
      'designarena-webapps',
      'designarena-fullstack',
      'designarena-game',
      'designarena-3d',
      'gamefeel',
      'livebench-design',
    ],
  },
  {
    id: 'spatial',
    label: 'Spatial & 3D',
    shortLabel: 'Spatial',
    description: '3D generation, code-to-motion and multimodal visual reasoning.',
    question: 'Can it work in three dimensions and across media?',
    group: 'capability',
    color: '#2DD4BF',
    metrics: ['aa3d-elo', 'code2video-elo', 'mmmu-pro', 'vials', 'mka'],
  },
  {
    id: 'cyber',
    label: 'Cyber',
    shortLabel: 'Cyber',
    description: 'Exploit reasoning, defensive security and end-to-end cyber ranges.',
    question: 'Can it hold up in security-critical work?',
    group: 'capability',
    color: '#F87171',
    metrics: ['cyber-index', 'frontier-breach'],
  },
  {
    id: 'trust',
    label: 'Trust',
    shortLabel: 'Trust',
    description: 'Accuracy, inverse hallucination and multi-turn consistency.',
    question: 'Is it reliable enough to leave unsupervised?',
    group: 'human',
    color: '#38BDF8',
    metrics: [
      'trust-accuracy',
      'omniscience-hallucination',
      'facts-grounding',
      'arena-multi-turn',
    ],
  },
  {
    id: 'style',
    label: 'Assistant style',
    shortLabel: 'Style',
    description: 'Your chosen blend of warmth, clarity, voice and low-slop writing.',
    question: 'Does its personality fit the way you want to work?',
    group: 'human',
    color: '#94A3B8',
    metrics: [
      'persona-organization',
      'persona-informativeness',
      'persona-transparency',
      'ifeval',
      'persona-warmth',
      'persona-conviction',
      'persona-slop',
      'persona-expressiveness-2',
      'persona-imagination-2',
      'ifbench',
    ],
  },
  {
    id: 'speed',
    label: 'Task time',
    shortLabel: 'Task time',
    description: 'Modelled wall-clock time for the standard task, including TTFT, tools, commands and retries.',
    question: 'Will the wait fit into your workflow?',
    group: 'operations',
    color: '#10B981',
    metrics: ['task-time'],
  },
  {
    id: 'cost',
    label: 'Cost',
    shortLabel: 'Cost',
    description: 'List-price cost to complete the AA task set; lower is better.',
    question: 'Can you afford to use it all day?',
    group: 'operations',
    color: '#EAB308',
    metrics: ['cost-per-task'],
  },
  {
    id: 'context',
    label: 'Context',
    shortLabel: 'Context',
    description: 'Stated context window. A reach number, not a quality guarantee.',
    question: 'Can it hold the whole brief in view?',
    group: 'operations',
    color: '#64748B',
    metrics: ['context'],
  },
]

// Register synced MyPriors domain benchmarks directly into METRICS & DIMENSIONS.
for (const entry of priorsMetricsRaw as unknown as Array<MetricDef & { priorsId?: string }>) {
  if (!METRICS[entry.id]) {
    METRICS[entry.id] = entry
  }
  const dim = DIMENSIONS.find((d) => d.id === entry.dimension)
  if (dim && !dim.metrics.includes(entry.id)) {
    dim.metrics.push(entry.id)
  }
}

export const DIMENSION_BY_ID = Object.fromEntries(
  DIMENSIONS.map((dimension) => [dimension.id, dimension]),
) as Record<DimensionId, DimensionDef>

export const GROUP_META: Record<
  DimensionGroup,
  { label: string; short: string; description: string; color: string }
> = {
  capability: {
    label: 'Capability',
    short: 'Capability',
    description: 'Measured work quality',
    color: '#3B82F6',
  },
  human: {
    label: 'Human signal',
    short: 'Human',
    description: 'Preference and trust',
    color: '#F59E0B',
  },
  operations: {
    label: 'Practicality',
    short: 'Practical',
    description: 'Speed, cost, reach',
    color: '#10B981',
  },
}

export const SCORED_METRICS = Object.values(METRICS).filter(
  (metric) => metric.scored !== false && metric.weight > 0,
)

function readPath(model: Model, path: string): unknown {
  if (path.startsWith('scores.priors.')) {
    const benchId = path.slice('scores.priors.'.length)
    return model.scores.priors?.[benchId] ?? null
  }
  const parts = path.split('.')
  let current: unknown = model
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return null
    current = (current as Record<string, unknown>)[part]
  }
  return current
}

export function getMetricValue(model: Model, metric: MetricDef): number | null {
  const value = metric.derive ? metric.derive(model) : readPath(model, metric.path)
  if (value == null || typeof value !== 'number' || !Number.isFinite(value)) return null
  if (metric.unit === 'usd' && value <= 0) return null
  if (metric.unit === 'speed' && value <= 0) return null
  if (metric.unit === 'duration' && value <= 0) return null
  return value
}

export function metricsForDimension(id: DimensionId): MetricDef[] {
  return DIMENSION_BY_ID[id].metrics
    .map((metricId) => METRICS[metricId])
    .filter((metric) => metric != null)
}

export function metricSampleLabel(metric: MetricDef, model: Model): string {
  if (metric.kind === 'human' && metric.source === 'LMArena' && model.arena) {
    const path = metric.path
    const category = path.split('.')[2]
    const row =
      category && category !== 'overall'
        ? model.arena.categories[category]
        : model.arena.overall
    if (row) return `${row.votes.toLocaleString('en-US')} votes`
  }
  if (metric.id === 'automation-bench' && model.sampleSizes.automationTasks) {
    return `${model.sampleSizes.automationTasks.toLocaleString('en-US')} observed tasks`
  }
  return metric.sample
}
