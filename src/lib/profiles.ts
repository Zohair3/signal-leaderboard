import {
  DIMENSIONS,
  DIMENSION_BY_ID,
  GROUP_META,
  METRICS,
  isPrivateMetric,
  type DimensionGroup,
  type DimensionId,
} from './benchmarks'

export type PresetId =
  | 'balanced'
  | 'ship-code'
  | 'security'
  | 'spatial'
  | 'research'
  | 'budget'
  | 'chat'
  | 'frontier'

export type VoiceId = 'balanced' | 'precise' | 'warm' | 'creative'

export type WeightMap = Record<DimensionId, number>

export type WeightMode = 'hierarchy' | 'benchmarks'

export type LensEdit =
  | { kind: 'group'; group: DimensionGroup }
  | { kind: 'dimension'; group: DimensionGroup; id: DimensionId }
  | {
      kind: 'benchmark'
      group: DimensionGroup
      dimension: DimensionId
      id: string
    }
  | { kind: 'benchmark-mix'; id: string }

/**
 * The lens is stored three times: the percentages the user actually typed at
 * each level, plus a flat WeightMap for dimension scoring. Group shares sum to
 * 100, each group's dimension shares sum to 100, and each dimension's benchmark
 * shares sum to 100. In benchmark mode, a single global benchmark mix sums to
 * 100 and the hierarchy is derived from it; every level still totals 100.
 * Nothing is silently re-normalised; an unresolved total leaves the last valid
 * weights in place.
 */
export interface LensShares {
  groups: Record<DimensionGroup, number>
  dimensions: Record<DimensionId, number>
  benchmarks: Record<string, number>
  /**
   * Hierarchy mode edits category/parameter/within-dimension benchmark shares.
   * Benchmark mode edits a single global benchmark mix; the hierarchy is derived
   * from it so every level still totals 100.
   */
  weightMode?: WeightMode
  benchmarkMix?: Record<string, number>
  /** Keeps the last 100% direct mix so discard can restore it exactly. */
  lastValidBenchmarkMix?: Record<string, number>
  lastEdited?: LensEdit
}

export interface LensIssue {
  scope: 'groups' | 'dimension' | 'benchmark' | 'mix'
  group: DimensionGroup | null
  dimension?: DimensionId | null
  label: string
  total: number
  delta: number
  count: number
}

export interface Profile {
  version: 1
  preset: PresetId | 'custom'
  name: string
  weights: WeightMap
  shares: LensShares
  coveragePenalty: number
  voice: VoiceId
  openOnly: boolean
  /**
   * Score only private evidence: controlled held-out suites, provider
   * telemetry and modeled proxies. Public benchmarks, human votes, list
   * prices and model specs stay in the mix but are excluded from the score.
   */
  privateOnly: boolean
}

export interface ProfilePreset {
  id: PresetId
  name: string
  kicker: string
  description: string
  weights: WeightMap
  coveragePenalty: number
  voice: VoiceId
}

export const VOICE_OPTIONS: Array<{
  id: VoiceId
  name: string
  description: string
  weights: Partial<Record<string, number>>
}> = [
  {
    id: 'balanced',
    name: 'Balanced',
    description: 'A little warmth, a little structure, no strong bias.',
    weights: {},
  },
  {
    id: 'precise',
    name: 'Crisp & precise',
    description: 'Structure, substance and low slop. Warmth is not the job.',
    weights: {
      'persona-organization': 0.24,
      'persona-informativeness': 0.24,
      'persona-transparency': 0.2,
      'persona-warmth': 0.02,
      'persona-conviction': 0.1,
      'persona-slop': 0.15,
      'persona-expressiveness-2': 0.03,
      'persona-imagination-2': 0.02,
    },
  },
  {
    id: 'warm',
    name: 'Warm & human',
    description: 'Approachable, transparent and conversational.',
    weights: {
      'persona-organization': 0.08,
      'persona-informativeness': 0.15,
      'persona-transparency': 0.17,
      'persona-warmth': 0.26,
      'persona-conviction': 0.05,
      'persona-slop': 0.09,
      'persona-expressiveness-2': 0.15,
      'persona-imagination-2': 0.05,
    },
  },
  {
    id: 'creative',
    name: 'Creative spark',
    description: 'Imagination and voice first, with slop still punished.',
    weights: {
      'persona-organization': 0.05,
      'persona-informativeness': 0.1,
      'persona-transparency': 0.08,
      'persona-warmth': 0.1,
      'persona-conviction': 0.04,
      'persona-slop': 0.13,
      'persona-expressiveness-2': 0.22,
      'persona-imagination-2': 0.28,
    },
  },
]

const balancedWeights: WeightMap = {
  reasoning: 14,
  coding: 12,
  agentic: 10,
  knowledge: 8,
  science: 5,
  human: 9,
  writing: 4,
  design: 4,
  spatial: 4,
  cyber: 3,
  trust: 6,
  style: 2,
  speed: 6,
  cost: 7,
  context: 6,
}

export const PROFILE_PRESETS: ProfilePreset[] = [
  {
    id: 'balanced',
    name: 'Balanced',
    kicker: 'The honest default',
    description: 'Weights capability, human preference and practicality evenly. Start here.',
    weights: balancedWeights,
    coveragePenalty: 12,
    voice: 'balanced',
  },
  {
    id: 'ship-code',
    name: 'Ship code',
    kicker: 'Engineer',
    description: 'Code, agents and trust. Fast enough for an inner loop; cheap enough to keep.',
    weights: {
      reasoning: 10,
      coding: 25,
      agentic: 18,
      knowledge: 4,
      science: 3,
      human: 4,
      writing: 2,
      design: 1,
      spatial: 2,
      cyber: 4,
      trust: 8,
      style: 1,
      speed: 8,
      cost: 7,
      context: 3,
    },
    coveragePenalty: 12,
    voice: 'precise',
  },
  {
    id: 'security',
    name: 'Security desk',
    kicker: 'AppSec / SOC',
    description: 'Cyber evidence, agent reliability and honesty. Missing security data is penalised.',
    weights: {
      reasoning: 10,
      coding: 12,
      agentic: 8,
      knowledge: 8,
      science: 4,
      human: 3,
      writing: 1,
      design: 0,
      spatial: 1,
      cyber: 26,
      trust: 12,
      style: 0,
      speed: 4,
      cost: 5,
      context: 6,
    },
    coveragePenalty: 22,
    voice: 'precise',
  },
  {
    id: 'spatial',
    name: '3D studio',
    kicker: 'Creative technologist',
    description: 'Spatial, 3D and design evidence, human taste and a voice that does not flatten ideas.',
    weights: {
      reasoning: 8,
      coding: 8,
      agentic: 5,
      knowledge: 3,
      science: 3,
      human: 8,
      writing: 3,
      design: 8,
      spatial: 24,
      cyber: 1,
      trust: 4,
      style: 8,
      speed: 7,
      cost: 7,
      context: 3,
    },
    coveragePenalty: 18,
    voice: 'creative',
  },
  {
    id: 'research',
    name: 'Research desk',
    kicker: 'Analyst',
    description: 'Deep reasoning, knowledge, science and honesty for long research sessions.',
    weights: {
      reasoning: 18,
      coding: 5,
      agentic: 10,
      knowledge: 18,
      science: 12,
      human: 4,
      writing: 8,
      design: 2,
      spatial: 2,
      cyber: 1,
      trust: 10,
      style: 2,
      speed: 2,
      cost: 2,
      context: 4,
    },
    coveragePenalty: 15,
    voice: 'precise',
  },
  {
    id: 'budget',
    name: 'Lean builder',
    kicker: 'Indie / scale',
    description: 'Spend matters. Favours cheap, capable, reasonably fast models with enough reach.',
    weights: {
      reasoning: 9,
      coding: 13,
      agentic: 11,
      knowledge: 4,
      science: 3,
      human: 4,
      writing: 2,
      design: 1,
      spatial: 1,
      cyber: 2,
      trust: 5,
      style: 1,
      speed: 11,
      cost: 25,
      context: 8,
    },
    coveragePenalty: 10,
    voice: 'balanced',
  },
  {
    id: 'chat',
    name: 'Everyday copilot',
    kicker: 'Writing / thinking',
    description: 'Taste, voice, warmth and human preference over raw benchmark muscle.',
    weights: {
      reasoning: 4,
      coding: 1,
      agentic: 1,
      knowledge: 7,
      science: 1,
      human: 17,
      writing: 19,
      design: 5,
      spatial: 3,
      cyber: 0,
      trust: 8,
      style: 16,
      speed: 9,
      cost: 7,
      context: 2,
    },
    coveragePenalty: 8,
    voice: 'warm',
  },
  {
    id: 'frontier',
    name: 'No compromise',
    kicker: 'Maximum capability',
    description: 'Ignores price and latency. Asks only: what is the most capable model?',
    weights: {
      reasoning: 20,
      coding: 18,
      agentic: 14,
      knowledge: 12,
      science: 10,
      human: 7,
      writing: 3,
      design: 2,
      spatial: 4,
      cyber: 4,
      trust: 6,
      style: 0,
      speed: 0,
      cost: 0,
      context: 0,
    },
    coveragePenalty: 18,
    voice: 'balanced',
  },
]

export const GROUP_ORDER: DimensionGroup[] = ['capability', 'human', 'operations']

export const GROUP_DIMENSIONS: Record<DimensionGroup, DimensionId[]> = {
  capability: ['reasoning', 'coding', 'agentic', 'knowledge', 'science', 'spatial', 'cyber'],
  human: ['human', 'writing', 'design', 'trust', 'style'],
  operations: ['speed', 'cost', 'context'],
}

function roundToTarget(exact: number[], target: number): number[] {
  if (!exact.length) return []
  const safe = exact.map((value) => (Number.isFinite(value) ? Math.max(0, value) : 0))
  const sum = safe.reduce((total, value) => total + value, 0)
  const normalized =
    sum > 0
      ? safe.map((value) => (value / sum) * target)
      : safe.map(() => target / safe.length)
  const floors = normalized.map((value) => Math.floor(value))
  let remaining = target - floors.reduce((total, value) => total + value, 0)
  const order = normalized
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index)
  let cursor = 0
  while (remaining > 0) {
    floors[order[cursor % order.length].index] += 1
    remaining -= 1
    cursor += 1
  }
  return floors
}

/** Same as roundToTarget, but keeps one decimal place for the global mix. */
function roundToTargetPrecision(
  exact: number[],
  target: number,
  precision: number,
): number[] {
  if (!exact.length) return []
  const scale = Math.round(1 / precision)
  const safe = exact.map((value) => (Number.isFinite(value) ? Math.max(0, value) : 0))
  const sum = safe.reduce((total, value) => total + value, 0)
  const normalized =
    sum > 0
      ? safe.map((value) => (value / sum) * target)
      : safe.map(() => target / safe.length)
  const scaled = normalized.map((value) => value * scale)
  const floors = scaled.map((value) => Math.floor(value))
  let remaining =
    Math.round(target * scale) - floors.reduce((total, value) => total + value, 0)
  const order = scaled
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index)
  let cursor = 0
  while (remaining > 0) {
    floors[order[cursor % order.length].index] += 1
    remaining -= 1
    cursor += 1
  }
  return floors.map((value) => value / scale)
}

export function metricDefaultWeight(metricId: string, voice: VoiceId = 'balanced'): number {
  const metric = METRICS[metricId]
  if (!metric) return 0
  if (metric.dimension === 'style' && voice !== 'balanced') {
    const voiceOption = VOICE_OPTIONS.find((option) => option.id === voice)
    const weight = voiceOption?.weights[metricId]
    if (weight != null) return Math.max(0, weight)
  }
  return Math.max(0, metric.weight)
}

function defaultBenchmarkShares(voice: VoiceId): Record<string, number> {
  const benchmarks: Record<string, number> = {}
  for (const dimension of DIMENSIONS) {
    const ids = dimension.metrics
    if (!ids.length) continue
    const exact = ids.map((id) => metricDefaultWeight(id, voice))
    const sum = exact.reduce((total, value) => total + value, 0)
    const normalized =
      sum > 0 ? exact.map((value) => (value / sum) * 100) : exact.map(() => 100 / ids.length)
    const rounded = roundToTarget(normalized, 100)
    ids.forEach((id, index) => {
      benchmarks[id] = rounded[index]
    })
  }
  return benchmarks
}

/** Every metric that can carry a score. Display-only metrics are excluded. */
export function scoredMetricIds(privateOnly = false): string[] {
  const ids = DIMENSIONS.flatMap((dimension) => dimension.metrics)
  if (!privateOnly) return ids
  return ids.filter((id) => isPrivateMetric(METRICS[id]))
}

/** Scored metrics whose provenance is private (held-out, provider or modeled). */
export function privateMetricIds(): string[] {
  return scoredMetricIds(true)
}

/**
 * Convert the three-level hierarchy into one global benchmark mix. The values
 * keep one decimal place and always total 100, so small dimensions survive the
 * conversion and the mix can be edited directly.
 */
export function globalBenchmarkShares(shares: LensShares): Record<string, number> {
  const ids: string[] = []
  const exact: number[] = []
  for (const dimension of DIMENSIONS) {
    const groupShare = Math.max(0, shares.groups[dimension.group] ?? 0)
    const dimensionShare = Math.max(0, shares.dimensions[dimension.id] ?? 0)
    const dimensionWeight = (groupShare * dimensionShare) / 100
    const benchmarkTotal = dimension.metrics.reduce(
      (sum, id) => sum + Math.max(0, shares.benchmarks[id] ?? 0),
      0,
    )
    for (const id of dimension.metrics) {
      ids.push(id)
      exact.push(
        benchmarkTotal > 0
          ? (dimensionWeight * Math.max(0, shares.benchmarks[id] ?? 0)) / benchmarkTotal
          : 0,
      )
    }
  }
  const rounded = roundToTargetPrecision(exact, 100, 0.1)
  return Object.fromEntries(ids.map((id, index) => [id, rounded[index]]))
}

/**
 * Build a valid three-level hierarchy from a global benchmark mix. The
 * hierarchy is always normalised to 100 at every level; the mix itself is kept
 * exactly as typed so an unresolved total can still be shown and blocked.
 */
export function sharesFromBenchmarkMix(
  mix: Record<string, number>,
  mode: WeightMode = 'benchmarks',
): LensShares {
  const ids = scoredMetricIds()
  const values = ids.map((id) => {
    const value = mix[id]
    return Number.isFinite(value) ? Math.max(0, value) : 0
  })
  const valueById = Object.fromEntries(ids.map((id, index) => [id, values[index]]))
  const total = values.reduce((sum, value) => sum + value, 0)

  const groupTotals = {} as Record<DimensionGroup, number>
  for (const group of GROUP_ORDER) {
    groupTotals[group] = GROUP_DIMENSIONS[group].reduce(
      (sum, id) =>
        sum +
        DIMENSION_BY_ID[id].metrics.reduce(
          (inner, metricId) => inner + (valueById[metricId] ?? 0),
          0,
        ),
      0,
    )
  }
  const groupExact = GROUP_ORDER.map((group) =>
    total > 0 ? (groupTotals[group] / total) * 100 : 100 / GROUP_ORDER.length,
  )
  const roundedGroups = roundToTarget(groupExact, 100)
  const groups = {} as Record<DimensionGroup, number>
  GROUP_ORDER.forEach((group, index) => {
    groups[group] = roundedGroups[index]
  })

  const dimensions = {} as Record<DimensionId, number>
  for (const group of GROUP_ORDER) {
    const dimensionIds = GROUP_DIMENSIONS[group]
    const dimensionTotals = dimensionIds.map((id) =>
      DIMENSION_BY_ID[id].metrics.reduce(
        (sum, metricId) => sum + (valueById[metricId] ?? 0),
        0,
      ),
    )
    const groupTotal = dimensionTotals.reduce((sum, value) => sum + value, 0)
    const exact = dimensionIds.map((_, index) =>
      groupTotal > 0 ? (dimensionTotals[index] / groupTotal) * 100 : 100 / dimensionIds.length,
    )
    const rounded = roundToTarget(exact, 100)
    dimensionIds.forEach((id, index) => {
      dimensions[id] = rounded[index]
    })
  }

  const benchmarks: Record<string, number> = {}
  for (const dimension of DIMENSIONS) {
    const metricValues = dimension.metrics.map((id) => valueById[id] ?? 0)
    const dimensionTotal = metricValues.reduce((sum, value) => sum + value, 0)
    const exact = metricValues.map((value) =>
      dimensionTotal > 0 ? (value / dimensionTotal) * 100 : 100 / dimension.metrics.length,
    )
    const rounded = roundToTarget(exact, 100)
    dimension.metrics.forEach((id, index) => {
      benchmarks[id] = rounded[index]
    })
  }

  return {
    groups,
    dimensions,
    benchmarks,
    weightMode: mode,
    benchmarkMix:
      mode === 'benchmarks'
        ? Object.fromEntries(ids.map((id) => [id, valueById[id] ?? 0]))
        : undefined,
  }
}

/** The Balanced lens expressed as a global benchmark mix. */
export function recommendedBenchmarkMix(voice: VoiceId = 'balanced'): Record<string, number> {
  return globalBenchmarkShares(deriveLensShares(DEFAULT_PROFILE.weights, voice))
}

export function setBenchmarkMix(profile: Profile, mix: Record<string, number>): Profile {
  const next = sharesFromBenchmarkMix(mix, 'benchmarks')
  next.lastEdited = profile.shares.lastEdited
  return applyShares(profile, next)
}

export function setBenchmarkMixShare(
  profile: Profile,
  metricId: string,
  value: number,
): Profile {
  if (profile.shares.weightMode !== 'benchmarks') return profile
  const metric = METRICS[metricId]
  if (!metric || !DIMENSION_BY_ID[metric.dimension].metrics.includes(metricId)) return profile
  const mix = {
    ...(profile.shares.benchmarkMix ?? globalBenchmarkShares(profile.shares)),
    [metricId]: Math.max(0, Math.min(100, Math.round(value * 10) / 10)),
  }
  const next = sharesFromBenchmarkMix(mix, 'benchmarks')
  next.lastEdited = { kind: 'benchmark-mix', id: metricId }
  return applyShares(profile, next)
}

export function clearBenchmarkMix(profile: Profile): Profile {
  return setBenchmarkMix(
    profile,
    Object.fromEntries(scoredMetricIds().map((id) => [id, 0])),
  )
}

export function evenBenchmarkMix(): Record<string, number> {
  const ids = scoredMetricIds()
  const rounded = roundToTargetPrecision(ids.map(() => 1), 100, 0.1)
  return Object.fromEntries(ids.map((id, index) => [id, rounded[index]]))
}

export function resetBenchmarkMix(profile: Profile): Profile {
  return setBenchmarkMix(profile, recommendedBenchmarkMix(profile.voice))
}

export function switchWeightMode(profile: Profile, mode: WeightMode): Profile {
  if ((profile.shares.weightMode ?? 'hierarchy') === mode) return profile
  if (!lensIsValid(profile.shares)) return profile
  if (mode === 'benchmarks') {
    return applyShares(profile, sharesFromBenchmarkMix(globalBenchmarkShares(profile.shares), 'benchmarks'))
  }
  const mix = profile.shares.benchmarkMix ?? globalBenchmarkShares(profile.shares)
  return applyShares(profile, sharesFromBenchmarkMix(mix, 'hierarchy'))
}

export function deriveLensShares(weights: WeightMap, voice: VoiceId = 'balanced'): LensShares {
  const groupTotals = {} as Record<DimensionGroup, number>
  for (const group of GROUP_ORDER) {
    groupTotals[group] = GROUP_DIMENSIONS[group].reduce(
      (sum, id) => sum + Math.max(0, weights[id] ?? 0),
      0,
    )
  }
  const total = GROUP_ORDER.reduce((sum, group) => sum + groupTotals[group], 0)
  const groupExact = GROUP_ORDER.map((group) =>
    total > 0 ? (groupTotals[group] / total) * 100 : 100 / GROUP_ORDER.length,
  )
  const roundedGroups = roundToTarget(groupExact, 100)
  const groups = {} as Record<DimensionGroup, number>
  GROUP_ORDER.forEach((group, index) => {
    groups[group] = roundedGroups[index]
  })

  const dimensions = {} as Record<DimensionId, number>
  for (const group of GROUP_ORDER) {
    const ids = GROUP_DIMENSIONS[group]
    const groupTotal = groupTotals[group]
    const exact = ids.map((id) =>
      groupTotal > 0
        ? (Math.max(0, weights[id] ?? 0) / groupTotal) * 100
        : 100 / ids.length,
    )
    const rounded = roundToTarget(exact, 100)
    ids.forEach((id, index) => {
      dimensions[id] = rounded[index]
    })
  }

  return {
    groups,
    dimensions,
    benchmarks: defaultBenchmarkShares(voice),
    weightMode: 'hierarchy',
  }
}

/**
 * Migration and repair for profiles saved before benchmark weights existed.
 * Known values are preserved. If a dimension has no saved benchmark values at
 * all, it is filled from the current defaults. If it has some, newly added
 * benchmarks start at 0 so the user's existing totals are not silently
 * redistributed. This runs on load, never on an edit.
 */
export function normalizeLensShares(
  shares: LensShares | undefined,
  weights: WeightMap,
  voice: VoiceId,
): LensShares {
  const derived = deriveLensShares(weights, voice)
  if (!shares) return derived
  if (shares.weightMode === 'benchmarks' && shares.benchmarkMix) {
    const normalized = sharesFromBenchmarkMix(shares.benchmarkMix, 'benchmarks')
    return {
      ...normalized,
      lastValidBenchmarkMix:
        shares.lastValidBenchmarkMix ??
        (lensIsValid(normalized) ? normalized.benchmarkMix : undefined),
      lastEdited: shares.lastEdited,
    }
  }
  const groups = { ...derived.groups }
  for (const group of GROUP_ORDER) {
    const value = shares.groups?.[group]
    if (typeof value === 'number' && Number.isFinite(value)) groups[group] = value
  }
  const dimensions = { ...derived.dimensions }
  for (const dimension of DIMENSIONS) {
    const value = shares.dimensions?.[dimension.id]
    if (typeof value === 'number' && Number.isFinite(value)) dimensions[dimension.id] = value
  }

  // Profiles saved before the Design dimension existed have no `design` share.
  // Make room for it inside the human group by scaling the old human parameters
  // down proportionally. Other groups and the overall category split stay put.
  const savedDesign = shares.dimensions?.design
  const hasSavedDesign =
    typeof savedDesign === 'number' && Number.isFinite(savedDesign)
  if (!hasSavedDesign) {
    const humanIds = GROUP_DIMENSIONS.human
    const legacyIds = humanIds.filter((id) => id !== 'design')
    const designTarget = Math.max(
      0,
      Math.min(100, Math.round(derived.dimensions.design ?? 0)),
    )
    const legacyValues = legacyIds.map((id) => {
      const value = shares.dimensions?.[id]
      return typeof value === 'number' && Number.isFinite(value)
        ? Math.max(0, value)
        : dimensions[id]
    })
    const legacyTotal = legacyValues.reduce((sum, value) => sum + value, 0)
    if (legacyTotal > 0) {
      const target = 100 - designTarget
      const rounded = roundToTarget(
        legacyValues.map((value) => (value / legacyTotal) * target),
        target,
      )
      legacyIds.forEach((id, index) => {
        dimensions[id] = rounded[index]
      })
      dimensions.design = 100 - rounded.reduce((sum, value) => sum + value, 0)
    } else {
      humanIds.forEach((id) => {
        dimensions[id] = derived.dimensions[id]
      })
    }
  }

  const benchmarks = { ...derived.benchmarks }
  for (const dimension of DIMENSIONS) {
    const known = dimension.metrics.filter((metricId) => {
      const value = shares.benchmarks?.[metricId]
      return typeof value === 'number' && Number.isFinite(value)
    })
    if (known.length === 0) {
      for (const metricId of dimension.metrics) {
        benchmarks[metricId] = derived.benchmarks[metricId] ?? 0
      }
    } else {
      for (const metricId of dimension.metrics) {
        const value = shares.benchmarks?.[metricId]
        benchmarks[metricId] =
          typeof value === 'number' && Number.isFinite(value) ? value : 0
      }
    }
  }
  return {
    groups,
    dimensions,
    benchmarks,
    weightMode: 'hierarchy',
    lastEdited: shares.lastEdited,
  }
}

export function sharesToWeights(shares: LensShares): WeightMap {
  const weights = {} as WeightMap
  if (shares.weightMode === 'benchmarks' && shares.benchmarkMix) {
    for (const dimension of DIMENSIONS) {
      weights[dimension.id] = dimension.metrics.reduce(
        (sum, id) => sum + Math.max(0, shares.benchmarkMix?.[id] ?? 0),
        0,
      )
    }
    return weights
  }
  for (const group of GROUP_ORDER) {
    const groupShare = Math.max(0, shares.groups[group] ?? 0)
    for (const id of GROUP_DIMENSIONS[group]) {
      weights[id] = (groupShare * Math.max(0, shares.dimensions[id] ?? 0)) / 100
    }
  }
  return weights
}

export function lensTotals(shares: LensShares) {
  const groups = GROUP_ORDER.reduce(
    (sum, group) => sum + (shares.groups[group] ?? 0),
    0,
  )
  const dimensions = {} as Record<DimensionGroup, number>
  for (const group of GROUP_ORDER) {
    dimensions[group] = GROUP_DIMENSIONS[group].reduce(
      (sum, id) => sum + (shares.dimensions[id] ?? 0),
      0,
    )
  }
  const benchmarks = {} as Record<DimensionId, number>
  for (const dimension of DIMENSIONS) {
    benchmarks[dimension.id] = dimension.metrics.reduce(
      (sum, id) => sum + (shares.benchmarks?.[id] ?? 0),
      0,
    )
  }
  const mix =
    shares.weightMode === 'benchmarks'
      ? scoredMetricIds().reduce(
          (sum, id) => sum + Math.max(0, shares.benchmarkMix?.[id] ?? 0),
          0,
        )
      : null
  return { groups, dimensions, benchmarks, mix }
}

export function lensIssues(shares: LensShares): LensIssue[] {
  const totals = lensTotals(shares)
  const issues: LensIssue[] = []
  if (shares.weightMode === 'benchmarks') {
    const total = totals.mix ?? 0
    if (Math.abs(total - 100) > 0.001) {
      issues.push({
        scope: 'mix',
        group: null,
        label: 'Benchmark mix',
        total,
        delta: 100 - total,
        count: scoredMetricIds().length,
      })
    }
    return issues
  }
  if (Math.abs(totals.groups - 100) > 0.001) {
    issues.push({
      scope: 'groups',
      group: null,
      label: 'Category split',
      total: totals.groups,
      delta: 100 - totals.groups,
      count: GROUP_ORDER.length,
    })
  }
  for (const group of GROUP_ORDER) {
    if (Math.abs(totals.dimensions[group] - 100) > 0.001) {
      issues.push({
        scope: 'dimension',
        group,
        label: `${GROUP_META[group].label} parameters`,
        total: totals.dimensions[group],
        delta: 100 - totals.dimensions[group],
        count: GROUP_DIMENSIONS[group].length,
      })
    }
  }
  for (const dimension of DIMENSIONS) {
    if (dimension.metrics.length <= 1) continue
    const total = totals.benchmarks[dimension.id]
    if (Math.abs(total - 100) > 0.001) {
      issues.push({
        scope: 'benchmark',
        group: dimension.group,
        dimension: dimension.id,
        label: `${dimension.label} benchmarks`,
        total,
        delta: 100 - total,
        count: dimension.metrics.length,
      })
    }
  }
  return issues
}

export function lensIsValid(shares: LensShares): boolean {
  return lensIssues(shares).length === 0
}

function applyShares(profile: Profile, shares: LensShares): Profile {
  const valid = lensIsValid(shares)
  const nextShares: LensShares = {
    ...shares,
    lastValidBenchmarkMix:
      valid && shares.weightMode === 'benchmarks' && shares.benchmarkMix
        ? { ...shares.benchmarkMix }
        : profile.shares.lastValidBenchmarkMix,
  }
  return {
    ...profile,
    preset: 'custom',
    name: 'Custom lens',
    shares: nextShares,
    // Never re-normalise an unresolved lens. Scores keep using the last mix
    // whose totals actually reached 100.
    weights: valid ? sharesToWeights(nextShares) : profile.weights,
  }
}

export function setGroupShare(
  profile: Profile,
  group: DimensionGroup,
  value: number,
): Profile {
  const next = Math.max(0, Math.min(100, Math.round(value)))
  return applyShares(profile, {
    ...profile.shares,
    groups: { ...profile.shares.groups, [group]: next },
    weightMode: 'hierarchy',
    benchmarkMix: undefined,
    lastEdited: { kind: 'group', group },
  })
}

export function setDimensionShare(
  profile: Profile,
  id: DimensionId,
  value: number,
): Profile {
  const group = DIMENSION_BY_ID[id].group
  const next = Math.max(0, Math.min(100, Math.round(value)))
  return applyShares(profile, {
    ...profile.shares,
    dimensions: { ...profile.shares.dimensions, [id]: next },
    weightMode: 'hierarchy',
    benchmarkMix: undefined,
    lastEdited: { kind: 'dimension', group, id },
  })
}

export function setBenchmarkShare(
  profile: Profile,
  metricId: string,
  value: number,
): Profile {
  const metric = METRICS[metricId]
  if (!metric) return profile
  const dimension = DIMENSION_BY_ID[metric.dimension]
  const next = Math.max(0, Math.min(100, Math.round(value)))
  return applyShares(profile, {
    ...profile.shares,
    benchmarks: { ...profile.shares.benchmarks, [metricId]: next },
    weightMode: 'hierarchy',
    benchmarkMix: undefined,
    lastEdited: {
      kind: 'benchmark',
      group: dimension.group,
      dimension: dimension.id,
      id: metricId,
    },
  })
}

export function recommendedBenchmarkShares(
  dimensionId: DimensionId,
  voice: VoiceId = 'balanced',
): Record<string, number> {
  const ids = DIMENSION_BY_ID[dimensionId].metrics
  const exact = ids.map((id) => metricDefaultWeight(id, voice))
  const sum = exact.reduce((total, value) => total + value, 0)
  const normalized =
    sum > 0 ? exact.map((value) => (value / sum) * 100) : exact.map(() => 100 / ids.length)
  const rounded = roundToTarget(normalized, 100)
  return Object.fromEntries(ids.map((id, index) => [id, rounded[index]]))
}

export function resetBenchmarkShares(profile: Profile, dimensionId: DimensionId): Profile {
  const recommended = recommendedBenchmarkShares(dimensionId, profile.voice)
  return applyShares(profile, {
    ...profile.shares,
    benchmarks: { ...profile.shares.benchmarks, ...recommended },
    weightMode: 'hierarchy',
    benchmarkMix: undefined,
  })
}

export function setVoice(profile: Profile, voice: VoiceId): Profile {
  const style = DIMENSION_BY_ID.style
  const ids = style.metrics
  const exact = ids.map((id) => metricDefaultWeight(id, voice))
  const sum = exact.reduce((total, value) => total + value, 0)
  const normalized =
    sum > 0 ? exact.map((value) => (value / sum) * 100) : exact.map(() => 100 / ids.length)
  const rounded = roundToTarget(normalized, 100)
  const benchmarks = { ...profile.shares.benchmarks }
  ids.forEach((id, index) => {
    benchmarks[id] = rounded[index]
  })
  if (profile.shares.weightMode === 'benchmarks') {
    const hierarchy = {
      ...profile.shares,
      benchmarks,
      weightMode: 'hierarchy' as const,
    }
    const mix = globalBenchmarkShares(hierarchy)
    const nextShares = sharesFromBenchmarkMix(mix, 'benchmarks')
    nextShares.lastEdited = profile.shares.lastEdited
    const next = applyShares(profile, nextShares)
    return { ...next, voice }
  }
  const next = applyShares(profile, {
    ...profile.shares,
    benchmarks,
    weightMode: 'hierarchy',
    benchmarkMix: undefined,
  })
  return { ...next, voice }
}

function evenOut(values: number[], target: number, exclude: number | null): number[] {
  const sum = values.reduce((total, value) => total + value, 0)
  const delta = target - sum
  if (delta <= 0) return roundToTarget(values, target)
  const indices = values
    .map((_, index) => index)
    .filter((index) => index !== exclude)
  if (!indices.length) return values
  const next = [...values]
  const base = Math.floor(delta / indices.length)
  const remainder = delta - base * indices.length
  indices.forEach((index, order) => {
    next[index] += base + (order < remainder ? 1 : 0)
  })
  return next
}

function evenOutPrecision(
  values: number[],
  target: number,
  exclude: number | null,
  precision: number,
): number[] {
  const scale = Math.round(1 / precision)
  const sum = values.reduce((total, value) => total + value, 0)
  const delta = target - sum
  if (delta <= 0) return roundToTargetPrecision(values, target, precision)
  const indices = values
    .map((_, index) => index)
    .filter((index) => index !== exclude)
  if (!indices.length) return values
  const next = [...values]
  const deltaUnits = Math.round(delta * scale)
  const base = Math.floor(deltaUnits / indices.length)
  const remainder = deltaUnits - base * indices.length
  indices.forEach((index, order) => {
    const add = (base + (order < remainder ? 1 : 0)) / scale
    next[index] = Math.round((next[index] + add) * scale) / scale
  })
  return next
}

export function resolveLensIssue(
  profile: Profile,
  issue: LensIssue,
  mode: 'even' | 'scale',
): Profile {
  const shares = profile.shares
  if (issue.scope === 'mix') {
    const ids = scoredMetricIds()
    const mix = shares.benchmarkMix ?? {}
    const values = ids.map((id) => Math.max(0, mix[id] ?? 0))
    const lastEdited =
      shares.lastEdited?.kind === 'benchmark-mix'
        ? ids.indexOf(shares.lastEdited.id)
        : null
    const resolved =
      mode === 'even'
        ? evenOutPrecision(values, 100, lastEdited, 0.1)
        : roundToTargetPrecision(values, 100, 0.1)
    const nextMix = Object.fromEntries(ids.map((id, index) => [id, resolved[index]]))
    const next = sharesFromBenchmarkMix(nextMix, 'benchmarks')
    next.lastEdited = shares.lastEdited
    return applyShares(profile, next)
  }

  if (issue.scope === 'groups') {
    const values = GROUP_ORDER.map((group) => shares.groups[group] ?? 0)
    const lastEdited =
      shares.lastEdited?.kind === 'group'
        ? GROUP_ORDER.indexOf(shares.lastEdited.group)
        : null
    const resolved =
      mode === 'even'
        ? evenOut(values, 100, lastEdited)
        : roundToTarget(values, 100)
    const groups = {} as Record<DimensionGroup, number>
    GROUP_ORDER.forEach((group, index) => {
      groups[group] = resolved[index]
    })
    return applyShares(profile, { ...shares, groups })
  }

  if (issue.scope === 'dimension' && issue.group) {
    const group = issue.group
    const ids = GROUP_DIMENSIONS[group]
    const values = ids.map((id) => shares.dimensions[id] ?? 0)
    const lastEdited =
      shares.lastEdited?.kind === 'dimension' && shares.lastEdited.group === group
        ? ids.indexOf(shares.lastEdited.id)
        : null
    const resolved =
      mode === 'even'
        ? evenOut(values, 100, lastEdited)
        : roundToTarget(values, 100)
    const dimensions = { ...shares.dimensions }
    ids.forEach((id, index) => {
      dimensions[id] = resolved[index]
    })
    return applyShares(profile, { ...shares, dimensions })
  }

  if (issue.scope === 'benchmark' && issue.dimension) {
    const dimension = DIMENSION_BY_ID[issue.dimension]
    const ids = dimension.metrics
    const values = ids.map((id) => shares.benchmarks?.[id] ?? 0)
    const lastEdited =
      shares.lastEdited?.kind === 'benchmark' &&
      shares.lastEdited.dimension === issue.dimension
        ? ids.indexOf(shares.lastEdited.id)
        : null
    const resolved =
      mode === 'even'
        ? evenOut(values, 100, lastEdited)
        : roundToTarget(values, 100)
    const benchmarks = { ...shares.benchmarks }
    ids.forEach((id, index) => {
      benchmarks[id] = resolved[index]
    })
    return applyShares(profile, { ...shares, benchmarks })
  }

  return profile
}

export function discardLensEdits(profile: Profile): Profile {
  const shares = profile.shares
  if (shares.weightMode === 'benchmarks' && shares.lastValidBenchmarkMix) {
    return applyShares(
      profile,
      sharesFromBenchmarkMix(shares.lastValidBenchmarkMix, 'benchmarks'),
    )
  }
  return { ...profile, shares: deriveLensShares(profile.weights, profile.voice) }
}

export function withLensName(profile: Profile, name: string): Profile {
  return { ...profile, name }
}

export const DEFAULT_PROFILE: Profile = (() => {
  const shares = deriveLensShares(balancedWeights, 'balanced')
  return {
    version: 1,
    preset: 'balanced',
    name: 'Balanced',
    weights: sharesToWeights(shares),
    shares,
    coveragePenalty: 12,
    voice: 'balanced',
    openOnly: false,
    privateOnly: false,
  }
})()

export function getPreset(id: PresetId): ProfilePreset {
  return PROFILE_PRESETS.find((preset) => preset.id === id) ?? PROFILE_PRESETS[0]
}

export function applyPreset(id: PresetId): Profile {
  const preset = getPreset(id)
  const shares = deriveLensShares(preset.weights, preset.voice)
  return {
    version: 1,
    preset: id,
    name: preset.name,
    weights: sharesToWeights(shares),
    shares,
    coveragePenalty: preset.coveragePenalty,
    voice: preset.voice,
    openOnly: false,
    privateOnly: false,
  }
}

export function normalizeWeights(weights: WeightMap): WeightMap {
  const total = Object.values(weights).reduce((sum, value) => sum + Math.max(0, value), 0)
  if (!total) return { ...DEFAULT_PROFILE.weights }
  return Object.fromEntries(
    DIMENSIONS.map((dimension) => [
      dimension.id,
      (Math.max(0, weights[dimension.id]) / total) * 100,
    ]),
  ) as WeightMap
}

/**
 * Dimension weights the score actually uses. In private-only mode, dimensions
 * with no private evidence are removed and the remaining weights are
 * renormalised to 100 so the board stays on a comparable scale.
 */
export function scoringWeights(profile: Profile): WeightMap {
  if (!profile.privateOnly) return normalizeWeights(profile.weights)
  const weights = {} as WeightMap
  for (const dimension of DIMENSIONS) {
    const hasPrivate = dimension.metrics.some((metricId) =>
      isPrivateMetric(METRICS[metricId]),
    )
    weights[dimension.id] = hasPrivate ? Math.max(0, profile.weights[dimension.id]) : 0
  }
  const total = DIMENSIONS.reduce((sum, dimension) => sum + weights[dimension.id], 0)
  if (!total) return weights
  for (const dimension of DIMENSIONS) {
    weights[dimension.id] = (weights[dimension.id] / total) * 100
  }
  return weights
}

export interface AssistantUseCase {
  id: string
  label: string
  description: string
  preset: PresetId
  profileName: string
}

export const ASSISTANT_USE_CASES: AssistantUseCase[] = [
  {
    id: 'build',
    label: 'Build software',
    description: 'Code, agents and technical judgment',
    preset: 'ship-code',
    profileName: 'Builder lens',
  },
  {
    id: 'research',
    label: 'Research & analyse',
    description: 'Deep reasoning, evidence and synthesis',
    preset: 'research',
    profileName: 'Research lens',
  },
  {
    id: 'visual',
    label: 'Make visual things',
    description: 'Design, spatial, 3D, motion and creative taste',
    preset: 'spatial',
    profileName: 'Studio lens',
  },
  {
    id: 'security',
    label: 'Defend systems',
    description: 'Cyber, reliability and honest failure',
    preset: 'security',
    profileName: 'Security lens',
  },
  {
    id: 'write',
    label: 'Write & think',
    description: 'Taste, voice and everyday conversation',
    preset: 'chat',
    profileName: 'Copilot lens',
  },
  {
    id: 'mixed',
    label: 'A bit of everything',
    description: 'A general assistant for mixed work',
    preset: 'balanced',
    profileName: 'Balanced lens',
  },
]

export type TradeoffId = 'quality' | 'balanced' | 'fast' | 'lean'

export const ASSISTANT_TRADEOFFS: Array<{
  id: TradeoffId
  label: string
  description: string
}> = [
  {
    id: 'quality',
    label: 'Quality, whatever it costs',
    description: 'Price and speed fade into the background.',
  },
  {
    id: 'balanced',
    label: 'A sensible balance',
    description: "Keep the preset's balance of quality and cost.",
  },
  {
    id: 'fast',
    label: 'Fast enough to stay in flow',
    description: 'Push speed and cost efficiency up.',
  },
  {
    id: 'lean',
    label: 'Keep the bill small',
    description: 'Make cost the dominant operational signal.',
  },
]

export interface AssistantChoices {
  useCases: Record<string, number>
  tradeoff: TradeoffId
  voice: VoiceId
  openOnly: boolean
  longContext: boolean
}

export function buildAssistedProfile(choices: AssistantChoices): Profile {
  const selected = ASSISTANT_USE_CASES.map((useCase) => ({
    useCase,
    weight: Math.max(0, choices.useCases[useCase.id] ?? 0),
  })).filter((entry) => entry.weight > 0)
  const effective = selected.length
    ? selected
    : [{ useCase: ASSISTANT_USE_CASES[0], weight: 100 }]
  const total = effective.reduce((sum, entry) => sum + entry.weight, 0)

  const weights = {} as WeightMap
  for (const dimension of DIMENSIONS) weights[dimension.id] = 0
  let coveragePenalty = 0
  for (const entry of effective) {
    const preset = getPreset(entry.useCase.preset)
    const share = total > 0 ? entry.weight / total : 1 / effective.length
    for (const dimension of DIMENSIONS) {
      weights[dimension.id] += preset.weights[dimension.id] * share
    }
    coveragePenalty += preset.coveragePenalty * share
  }

  if (choices.tradeoff === 'quality') {
    weights.speed *= 0.45
    weights.cost *= 0.45
    weights.context *= 0.7
  } else if (choices.tradeoff === 'fast') {
    weights.speed *= 2.4
    weights.cost *= 1.35
  } else if (choices.tradeoff === 'lean') {
    weights.cost *= 2.5
    weights.speed *= 1.2
    weights.style *= 0.5
  }

  if (choices.longContext) {
    weights.context = Math.max(weights.context, 12)
  }

  const shares = deriveLensShares(weights, choices.voice)
  return {
    version: 1,
    preset: 'custom',
    name:
      effective.length === 1 && effective[0].weight >= 99.999
        ? effective[0].useCase.profileName
        : 'Portfolio lens',
    weights: sharesToWeights(shares),
    shares,
    coveragePenalty,
    voice: choices.voice,
    openOnly: choices.openOnly,
    privateOnly: false,
  }
}

export function profileIsCustomized(profile: Profile): boolean {
  if (profile.preset === 'custom' || !lensIsValid(profile.shares)) return true
  const preset = applyPreset(profile.preset)
  const weightDelta = DIMENSIONS.some(
    (dimension) =>
      Math.abs(profile.weights[dimension.id] - preset.weights[dimension.id]) > 0.01,
  )
  return (
    weightDelta ||
    profile.voice !== preset.voice ||
    profile.coveragePenalty !== preset.coveragePenalty ||
    profile.openOnly ||
    profile.privateOnly
  )
}
