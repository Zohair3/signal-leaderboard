import {
  DIMENSIONS,
  DIMENSION_BY_ID,
  METRICS,
  getMetricValue,
  isPrivateMetric,
  type DimensionId,
  type MetricDef,
} from './benchmarks'
import {
  DEFAULT_PROFILE,
  VOICE_OPTIONS,
  type Profile,
  type WeightMap,
} from './profiles'
import type { Model } from './types'

export type ConfidenceLevel = 'high' | 'good' | 'thin' | 'sparse'

export interface MetricResult {
  metric: MetricDef
  raw: number | null
  percentile: number | null
  effectiveWeight: number
  available: boolean
}

export interface DimensionResult {
  id: DimensionId
  score: number | null
  evidence: number
  metrics: MetricResult[]
  weight: number
  weightShare: number
  contribution: number
  finalContribution: number
}

export interface ScoredModel {
  model: Model
  rawScore: number
  score: number
  coverage: number
  missingPenalty: number
  penaltyFactor: number
  rank: number
  rankable: boolean
  dimensions: Record<DimensionId, DimensionResult>
  availableMetricCount: number
  totalMetricCount: number
  confidence: ConfidenceLevel
  confidenceLabel: string
}

export interface ScoreSet {
  profile: Profile
  results: ScoredModel[]
  bySlug: Record<string, ScoredModel>
  cohortSize: number
  computedAt: string
}

export interface RankBand {
  slug: string
  low: number
  median: number
  high: number
  current: number
}

interface PreparedMetric {
  metric: MetricDef
  percentiles: Record<string, number>
  coverage: number
}

interface PreparedScores {
  metrics: Record<string, PreparedMetric>
  profile: Profile
}

function midrankPercentile(value: number, values: number[], better: 'higher' | 'lower') {
  if (values.length <= 1) return 50
  const oriented = better === 'higher' ? value : -value
  let below = 0
  let equal = 0
  for (const candidate of values) {
    const other = better === 'higher' ? candidate : -candidate
    if (other < oriented) below += 1
    else if (other === oriented) equal += 1
  }
  return (100 * (below + Math.max(0, equal - 1) / 2)) / (values.length - 1)
}

function prepareScores(models: Model[], profile: Profile): PreparedScores {
  const metrics: Record<string, PreparedMetric> = {}

  for (const metric of Object.values(METRICS)) {
    const values = models
      .map((model) => getMetricValue(model, metric))
      .filter((value): value is number => value != null)
    const percentiles: Record<string, number> = {}

    for (const model of models) {
      const raw = getMetricValue(model, metric)
      if (raw == null) continue
      percentiles[model.slug] = midrankPercentile(raw, values, metric.better)
    }

    metrics[metric.id] = {
      metric,
      percentiles,
      coverage: values.length,
    }
  }

  return { metrics, profile }
}

function styleWeightFor(profile: Profile, metricId: string, fallback: number): number {
  if (profile.voice === 'balanced') return fallback
  const voice = VOICE_OPTIONS.find((option) => option.id === profile.voice)
  return voice?.weights[metricId] ?? fallback
}

function metricWeightFor(profile: Profile, metricId: string, fallback: number): number {
  const share = profile.shares.benchmarks?.[metricId]
  if (share != null && Number.isFinite(share)) return Math.max(0, share)
  const metric = METRICS[metricId]
  if (metric?.dimension === 'style') return styleWeightFor(profile, metricId, fallback)
  return fallback
}

interface DimensionScores {
  dimensions: Record<DimensionId, DimensionResult>
  rawScore: number
  coverage: number
  availableWeight: number
  totalWeight: number
}

function activeMetricIds(profile: Profile, dimensionId: DimensionId): string[] {
  const ids = DIMENSION_BY_ID[dimensionId].metrics
  if (!profile.privateOnly) return ids
  return ids.filter((metricId) => isPrivateMetric(METRICS[metricId]))
}

function scoreDimensions(prepared: PreparedScores): DimensionScores {
  const { profile } = prepared
  const dimensions = {} as Record<DimensionId, DimensionResult>

  const dimensionResults = DIMENSIONS.map((dimension) => {
    const metricResults = activeMetricIds(profile, dimension.id).map((metricId) => {
      const metric = METRICS[metricId]
      const effectiveWeight = metricWeightFor(profile, metricId, metric.weight)
      return {
        metric,
        raw: null,
        percentile: null,
        effectiveWeight,
        available: false,
      } satisfies MetricResult
    })

    return {
      dimension,
      metricResults,
      totalMetricWeight: metricResults.reduce(
        (sum, item) => sum + item.effectiveWeight,
        0,
      ),
      // A dimension with no active evidence is excluded from private-only
      // scoring, and its weight is redistributed across the dimensions that
      // still have evidence.
      weight: metricResults.length ? Math.max(0, profile.weights[dimension.id]) : 0,
    }
  })

  const totalWeight = dimensionResults.reduce((sum, item) => sum + item.weight, 0)

  // The caller fills raw values and percentiles per model. This shared scaffold
  // keeps dimension weights and definitions in one place.
  for (const item of dimensionResults) {
    dimensions[item.dimension.id] = {
      id: item.dimension.id,
      score: null,
      evidence: 0,
      metrics: item.metricResults,
      weight: item.weight,
      weightShare: totalWeight > 0 ? (item.weight / totalWeight) * 100 : 0,
      contribution: 0,
      finalContribution: 0,
    }
  }

  return {
    dimensions,
    rawScore: 0,
    coverage: 0,
    availableWeight: 0,
    totalWeight,
  }
}

function scoreModel(
  model: Model,
  prepared: PreparedScores,
  scaffold: DimensionScores,
): ScoredModel {
  const { profile, metrics } = prepared
  const dimensions = {} as Record<DimensionId, DimensionResult>
  let weightedSum = 0
  let availableWeight = 0
  const totalWeight = scaffold.totalWeight

  for (const dimension of DIMENSIONS) {
    const base = scaffold.dimensions[dimension.id]
    const metricResults = base.metrics.map((item) => {
      const metricId = item.metric.id
      const preparedMetric = metrics[metricId]
      const raw = getMetricValue(model, METRICS[metricId])
      const percentile =
        raw == null ? null : (preparedMetric?.percentiles[model.slug] ?? null)
      const effectiveWeight = metricWeightFor(
        profile,
        metricId,
        METRICS[metricId].weight,
      )
      return {
        metric: METRICS[metricId],
        raw,
        percentile,
        effectiveWeight,
        available: raw != null && percentile != null,
      } satisfies MetricResult
    })

    const availableMetricWeight = metricResults
      .filter((item) => item.available)
      .reduce((sum, item) => sum + item.effectiveWeight, 0)
    const totalMetricWeight = metricResults.reduce(
      (sum, item) => sum + item.effectiveWeight,
      0,
    )
    const score =
      availableMetricWeight > 0
        ? metricResults.reduce(
            (sum, item) =>
              sum +
              (item.available ? (item.percentile as number) * item.effectiveWeight : 0),
            0,
          ) / availableMetricWeight
        : null
    const evidence = totalMetricWeight > 0 ? availableMetricWeight / totalMetricWeight : 0
    const weight = base.weight
    const contribution =
      score != null && totalWeight > 0 ? (weight / totalWeight) * score : 0
    if (score != null && weight > 0) {
      weightedSum += weight * score
      availableWeight += weight
    }

    dimensions[dimension.id] = {
      id: dimension.id,
      score,
      evidence,
      metrics: metricResults,
      weight,
      weightShare: base.weightShare,
      contribution,
      finalContribution: contribution,
    }
  }

  const coverage = totalWeight > 0 ? availableWeight / totalWeight : 0
  const rawScore = availableWeight > 0 ? weightedSum / availableWeight : 0
  const missingPenalty = rawScore * (profile.coveragePenalty / 100) * (1 - coverage)
  const score = Math.max(0, rawScore - missingPenalty)
  const finalFactor = rawScore > 0 ? score / rawScore : 0

  for (const dimension of DIMENSIONS) {
    dimensions[dimension.id].finalContribution =
      dimensions[dimension.id].contribution * finalFactor
  }

  const availableMetricCount = Object.values(dimensions).reduce(
    (sum, dimension) => sum + dimension.metrics.filter((metric) => metric.available).length,
    0,
  )
  const totalMetricCount = Object.values(dimensions).reduce(
    (sum, dimension) => sum + dimension.metrics.length,
    0,
  )

  return {
    model,
    rawScore,
    score,
    coverage,
    missingPenalty,
    penaltyFactor: 1 - finalFactor,
    rank: 0,
    rankable: coverage >= 0.25,
    dimensions,
    availableMetricCount,
    totalMetricCount,
    confidence: confidenceForCoverage(coverage),
    confidenceLabel: confidenceLabel(coverage),
  }
}

function confidenceForCoverage(coverage: number): ConfidenceLevel {
  if (coverage >= 0.85) return 'high'
  if (coverage >= 0.65) return 'good'
  if (coverage >= 0.45) return 'thin'
  return 'sparse'
}

export function confidenceLabel(coverage: number): string {
  if (coverage >= 0.85) return 'Strong evidence'
  if (coverage >= 0.65) return 'Good evidence'
  if (coverage >= 0.45) return 'Thin evidence'
  return 'Sparse evidence'
}

export function computeScores(models: Model[], profile: Profile): ScoreSet {
  const safeProfile = {
    ...DEFAULT_PROFILE,
    ...profile,
    weights: {
      ...DEFAULT_PROFILE.weights,
      ...(profile?.weights ?? {}),
    } as WeightMap,
  }
  const prepared = prepareScores(models, safeProfile)
  const scaffold = scoreDimensions(prepared)
  const scored = models.map((model) => scoreModel(model, prepared, scaffold))
  scored.sort((a, b) => {
    if (a.rankable !== b.rankable) return a.rankable ? -1 : 1
    if (Math.abs(b.score - a.score) > 0.0001) return b.score - a.score
    if (Math.abs(b.coverage - a.coverage) > 0.0001) return b.coverage - a.coverage
    return a.model.name.localeCompare(b.model.name)
  })
  scored.forEach((result, index) => {
    result.rank = index + 1
  })
  const bySlug: Record<string, ScoredModel> = {}
  for (const result of scored) bySlug[result.model.slug] = result

  return {
    profile: safeProfile,
    results: scored,
    bySlug,
    cohortSize: models.length,
    computedAt: new Date().toISOString(),
  }
}

function mulberry32(seed: number) {
  let state = seed
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function normal(random: () => number) {
  const u = Math.max(random(), 1e-9)
  const v = Math.max(random(), 1e-9)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function scoreWithWeights(
  base: ScoredModel,
  weights: WeightMap,
  coveragePenalty: number,
): number {
  const totalWeight = DIMENSIONS.reduce((sum, dimension) => {
    const hasEvidence = base.dimensions[dimension.id].metrics.length > 0
    return sum + (hasEvidence ? Math.max(0, weights[dimension.id]) : 0)
  }, 0)
  let sum = 0
  let used = 0
  for (const dimension of DIMENSIONS) {
    if (!base.dimensions[dimension.id].metrics.length) continue
    const score = base.dimensions[dimension.id].score
    const weight = Math.max(0, weights[dimension.id])
    if (score == null || weight <= 0) continue
    sum += score * weight
    used += weight
  }
  if (!totalWeight || !used) return 0
  const raw = sum / used
  const coverage = used / totalWeight
  return raw - raw * (coveragePenalty / 100) * (1 - coverage)
}

function quantile(sorted: number[], q: number) {
  if (!sorted.length) return 0
  const position = (sorted.length - 1) * q
  const base = Math.floor(position)
  const rest = position - base
  const next = sorted[base + 1]
  return sorted[base] + (next == null ? 0 : rest * (next - sorted[base]))
}

export function simulateRankStability(
  scoreSet: ScoreSet,
  iterations = 120,
  volatility = 0.36,
): Record<string, RankBand> {
  const seed = Array.from(JSON.stringify(scoreSet.profile.weights)).reduce(
    (hash, char) => (hash * 31 + char.charCodeAt(0)) | 0,
    2166136261,
  )
  const random = mulberry32(seed)
  const active = scoreSet.results.filter((result) =>
    DIMENSIONS.some(
      (dimension) =>
        result.dimensions[dimension.id].metrics.length > 0 &&
        scoreSet.profile.weights[dimension.id] > 0 &&
        result.dimensions[dimension.id].score != null,
    ),
  )
  if (active.length === 0) return {}

  const rankHistory: Record<string, number[]> = {}
  for (const result of active) rankHistory[result.model.slug] = []

  for (let run = 0; run < iterations; run += 1) {
    const weights = {} as WeightMap
    for (const dimension of DIMENSIONS) {
      const base = scoreSet.profile.weights[dimension.id]
      weights[dimension.id] =
        base <= 0 ? 0 : Math.max(0, base * Math.exp(normal(random) * volatility))
    }
    const ranked = active
      .map((result) => ({
        slug: result.model.slug,
        score: scoreWithWeights(result, weights, scoreSet.profile.coveragePenalty),
      }))
      .sort((a, b) => b.score - a.score)
    ranked.forEach((entry, index) => {
      rankHistory[entry.slug].push(index + 1)
    })
  }

  const bands: Record<string, RankBand> = {}
  for (const result of active) {
    const history = rankHistory[result.model.slug].slice().sort((a, b) => a - b)
    bands[result.model.slug] = {
      slug: result.model.slug,
      low: quantile(history, 0.1),
      median: quantile(history, 0.5),
      high: quantile(history, 0.9),
      current: result.rank,
    }
  }
  return bands
}

export function scoreSummary(scoreSet: ScoreSet) {
  const complete = scoreSet.results.filter((result) => result.score > 0)
  const average =
    complete.reduce((sum, result) => sum + result.score, 0) / (complete.length || 1)
  const averageCoverage =
    complete.reduce((sum, result) => sum + result.coverage, 0) / (complete.length || 1)
  return {
    average,
    averageCoverage,
    strongEvidence: complete.filter((result) => result.coverage >= 0.85).length,
  }
}

export function valueScore(result: ScoredModel): number {
  const cost = result.model.cost.perTask
  if (!cost || cost <= 0) return 0
  return result.score / Math.pow(cost, 0.55)
}

export function groupContributions(
  result: ScoredModel,
): Record<'capability' | 'human' | 'operations', number> {
  const groups = { capability: 0, human: 0, operations: 0 }
  for (const dimension of DIMENSIONS) {
    groups[dimension.group] += result.dimensions[dimension.id].finalContribution
  }
  return groups
}

export function metricById(id: string): MetricDef {
  return METRICS[id]
}
