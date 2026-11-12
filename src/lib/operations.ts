import type { Model, ProviderRow } from './types'

/**
 * The Signal standard task.
 *
 * A single benchmark "task" from Artificial Analysis can contain more than a
 * hundred thousand tokens, which makes a task clock dominated by decode time.
 * Signal instead models a smaller, stated work order so first-token latency,
 * tool round-trips, command execution and retries stay visible.
 *
 * Every number below is an assumption, not a measurement. The model-specific
 * inputs are measured throughput and TTFT. Change the assumptions and the
 * clock moves; nothing here is hidden inside the score.
 */
export interface TaskProfile {
  reasoningTokens: number
  answerTokens: number
  toolCalls: number
  toolSeconds: number
  commandRuns: number
  commandSeconds: number
  retryRate: number
}

export const SIGNAL_TASK: TaskProfile = {
  reasoningTokens: 4_000,
  answerTokens: 1_000,
  toolCalls: 4,
  toolSeconds: 6,
  commandRuns: 2,
  commandSeconds: 3,
  retryRate: 0.1,
}

export const TASK_ASSUMPTIONS: Array<{
  label: string
  value: string
  note: string
}> = [
  {
    label: 'Working tokens',
    value: '4,000',
    note: 'Hidden reasoning where reported; otherwise draft or scratch output.',
  },
  {
    label: 'Answer tokens',
    value: '1,000',
    note: 'The visible response that ends the task.',
  },
  {
    label: 'Tool calls',
    value: '4 × 6s',
    note: 'External latency per round-trip, plus a first-token wait to resume.',
  },
  {
    label: 'Command runs',
    value: '2 × 3s',
    note: 'Terminal or code execution, plus a first-token wait to resume.',
  },
  {
    label: 'Retry overhead',
    value: '10%',
    note: 'Failed calls, rate limits and validation loops as a share of the rest.',
  },
]

export interface TaskClock {
  total: number
  low: number
  high: number
  rangeSource: 'provider' | 'percentile' | 'single'
  decode: number
  turnWait: number
  tools: number
  commands: number
  retry: number
  throughput: number
  ttft: number
  tokens: number
  profile: TaskProfile
  providerLabel: string | null
}

export interface TaskInput {
  throughput: number | null | undefined
  ttft: number | null | undefined
  profile?: Partial<TaskProfile>
}

export function computeTaskClock(input: TaskInput): TaskClock | null {
  const throughput = input.throughput
  if (throughput == null || !Number.isFinite(throughput) || throughput <= 0) return null
  const profile: TaskProfile = { ...SIGNAL_TASK, ...input.profile }
  const ttft = Math.max(0, input.ttft ?? 0)
  const tokens = Math.max(0, profile.reasoningTokens) + Math.max(0, profile.answerTokens)
  const decode = tokens / throughput
  const turnWait = ttft * (1 + profile.toolCalls + profile.commandRuns)
  const tools = profile.toolCalls * profile.toolSeconds
  const commands = profile.commandRuns * profile.commandSeconds
  const subtotal = turnWait + decode + tools + commands
  const retry = subtotal * profile.retryRate
  const total = subtotal + retry
  return {
    total,
    low: total,
    high: total,
    rangeSource: 'single',
    decode,
    turnWait,
    tools,
    commands,
    retry,
    throughput,
    ttft,
    tokens,
    profile,
    providerLabel: null,
  }
}

export function providerTaskClock(
  provider: ProviderRow,
  profile?: Partial<TaskProfile>,
): TaskClock | null {
  const clock = computeTaskClock({
    throughput: provider.speed,
    ttft: provider.ttft,
    profile,
  })
  if (!clock) return null
  return { ...clock, providerLabel: `${provider.provider} · ${provider.label}` }
}

/**
 * Point estimate for a model, plus a range built from measured endpoints when
 * the snapshot has them, and from the p05/p95 response distribution otherwise.
 * The range is descriptive: it is not a confidence interval for the score.
 */
export function modelTaskClock(model: Model, profile?: Partial<TaskProfile>): TaskClock | null {
  const base = computeTaskClock({
    throughput: model.speed.median,
    ttft: model.ttft.median,
    profile,
  })
  if (!base) return null

  const providerClocks = (model.providers ?? [])
    .map((provider) => providerTaskClock(provider, profile))
    .filter((clock): clock is TaskClock => clock != null)

  if (providerClocks.length >= 2) {
    const totals = providerClocks.map((clock) => clock.total)
    return {
      ...base,
      low: Math.min(...totals),
      high: Math.max(...totals),
      rangeSource: 'provider',
    }
  }

  const fastThroughput = model.speed.p95 ?? model.speed.median
  const slowThroughput = model.speed.p05 ?? model.speed.median
  const fastTtft = model.ttft.p05 ?? model.ttft.median
  const slowTtft = model.ttft.p95 ?? model.ttft.median
  if (
    fastThroughput != null &&
    slowThroughput != null &&
    fastThroughput !== slowThroughput
  ) {
    const fast = computeTaskClock({
      throughput: fastThroughput,
      ttft: fastTtft,
      profile,
    })
    const slow = computeTaskClock({
      throughput: slowThroughput,
      ttft: slowTtft,
      profile,
    })
    if (fast && slow) {
      return {
        ...base,
        low: Math.min(fast.total, slow.total),
        high: Math.max(fast.total, slow.total),
        rangeSource: 'percentile',
      }
    }
  }

  return base
}

export function taskClockFor(value: {
  speed: { median: number | null }
  ttft: { median: number | null }
  providers?: ProviderRow[] | null
}): TaskClock | null {
  return modelTaskClock(value as Model)
}

export function providerTimeSpread(model: Model): number | null {
  const clocks = (model.providers ?? [])
    .map((provider) => providerTaskClock(provider))
    .filter((clock): clock is TaskClock => clock != null)
  if (clocks.length < 2) return null
  const totals = clocks.map((clock) => clock.total)
  const low = Math.min(...totals)
  if (low <= 0) return null
  return Math.max(...totals) / low
}

export function providerTimeRange(model: Model): { low: number; high: number } | null {
  const clocks = (model.providers ?? [])
    .map((provider) => providerTaskClock(provider))
    .filter((clock): clock is TaskClock => clock != null)
  if (!clocks.length) return null
  const totals = clocks.map((clock) => clock.total)
  return { low: Math.min(...totals), high: Math.max(...totals) }
}

/* ------------------------------------------------------------------ */
/* Subscription-equivalent spend                                       */
/* ------------------------------------------------------------------ */

export interface UsageTier {
  id: 'light' | 'standard' | 'heavy'
  label: string
  inputTokens: number
  outputTokens: number
  note: string
}

export const USAGE_TIERS: UsageTier[] = [
  {
    id: 'light',
    label: 'Light',
    inputTokens: 2_000_000,
    outputTokens: 500_000,
    note: 'A few chats and small scripts a day',
  },
  {
    id: 'standard',
    label: 'Standard',
    inputTokens: 10_000_000,
    outputTokens: 2_500_000,
    note: 'Daily coding, writing and agent runs',
  },
  {
    id: 'heavy',
    label: 'Heavy',
    inputTokens: 50_000_000,
    outputTokens: 10_000_000,
    note: 'Long agent sessions most of the day',
  },
]

export const STANDARD_USAGE = USAGE_TIERS[1]

/**
 * A missing or zero task cost is unknown, not free. The snapshot uses zero for
 * models whose token prices were absent, so every display path shares this
 * guard instead of printing a fabricated $0.00.
 */
export function taskCost(model: Model): number | null {
  const value = model.cost.perTask
  return value != null && value > 0 ? value : null
}

export function monthlyCost(model: Model, tier: UsageTier = STANDARD_USAGE): number | null {
  const inputPrice = model.cost.inputPrice
  const outputPrice = model.cost.outputPrice
  if (
    inputPrice == null ||
    outputPrice == null ||
    inputPrice <= 0 ||
    outputPrice <= 0
  ) {
    return null
  }
  return (
    (tier.inputTokens / 1_000_000) * inputPrice +
    (tier.outputTokens / 1_000_000) * outputPrice
  )
}

export function monthlyCostRange(model: Model): { low: number; high: number } | null {
  if (model.providers?.length) {
    const costs = model.providers
      .map((provider) =>
        monthlyCost(
          {
            ...model,
            cost: {
              ...model.cost,
              inputPrice: provider.inputPrice,
              outputPrice: provider.outputPrice,
            },
          },
          STANDARD_USAGE,
        ),
      )
      .filter((value): value is number => value != null)
    if (costs.length >= 2) {
      return { low: Math.min(...costs), high: Math.max(...costs) }
    }
  }
  const cost = monthlyCost(model)
  return cost == null ? null : { low: cost, high: cost }
}

export function dailyCost(model: Model, tier: UsageTier = STANDARD_USAGE): number | null {
  const monthly = monthlyCost(model, tier)
  return monthly == null ? null : monthly / 30
}

/* ------------------------------------------------------------------ */
/* Availability                                                       */
/* ------------------------------------------------------------------ */

export interface Availability {
  endpoints: number | null
  firstParty: boolean | null
  openWeights: boolean
  publiclyAvailable: boolean
  selfHostable: boolean
  providers: string[]
  maxProviderContext: number | null
  modalities: string[]
  label: string
  detail: string
}

export function modelAvailability(model: Model): Availability {
  const providers = model.providers ?? []
  const endpoints = model.providers ? providers.length : null
  const firstParty = model.providers
    ? providers.some(
        (provider) =>
          provider.providerSlug === model.creator.slug ||
          provider.provider === model.creator.name,
      )
    : null
  const maxProviderContext = providers.reduce<number | null>(
    (max, provider) =>
      provider.context == null ? max : Math.max(max ?? 0, provider.context),
    null,
  )
  const modalities = [
    'text',
    model.modalities.image && 'image',
    model.modalities.video && 'video',
    model.modalities.speech && 'speech',
  ].filter((value): value is string => Boolean(value))

  const label = model.isOpenWeights
    ? 'Open weights'
    : endpoints != null
      ? `${endpoints} endpoint${endpoints === 1 ? '' : 's'}`
      : model.subscriptionOnly
        ? 'Subscription only'
        : model.publiclyAvailable
          ? 'Public API'
          : 'Hosted API'

  const detail = model.isOpenWeights
    ? endpoints != null
      ? `${endpoints} measured endpoint${endpoints === 1 ? '' : 's'} · self-host possible`
      : 'self-host possible · endpoints unmeasured'
    : endpoints != null
      ? `${firstParty ? 'first-party endpoint measured' : 'no first-party endpoint measured'}`
      : model.subscriptionOnly
        ? 'consumer subscription · no public API in snapshot'
        : model.publiclyAvailable
          ? 'publicly available · provider table not in snapshot'
          : 'provider table not in snapshot'

  return {
    endpoints,
    firstParty,
    openWeights: model.isOpenWeights,
    publiclyAvailable: model.publiclyAvailable === true,
    selfHostable: model.isOpenWeights,
    providers: Array.from(new Set(providers.map((provider) => provider.provider))),
    maxProviderContext,
    modalities,
    label,
    detail,
  }
}

export function latencyBand(model: Model) {
  return {
    ttftLow: model.ttft.p05,
    ttftHigh: model.ttft.p95,
    speedLow: model.speed.p05,
    speedHigh: model.speed.p95,
  }
}

/* ------------------------------------------------------------------ */
/* Catalogue copy for the Data page                                   */
/* ------------------------------------------------------------------ */

export const OPERATING_METHODS: Array<{
  id: string
  label: string
  unit: string
  formula: string
  source: string
  note: string
}> = [
  {
    id: 'task-clock',
    label: 'Signal task clock',
    unit: 'duration',
    formula: 'T = TTFT × (1 + calls + commands) + (R + A) ÷ s + calls × t_tool + commands × t_cmd + ρ × subtotal',
    source: 'Measured TTFT and throughput; stated task assumptions',
    note: 'Lower is better. The scored speed dimension uses the model-level point estimate, not the displayed range.',
  },
  {
    id: 'monthly-cost',
    label: 'Standard monthly bill',
    unit: 'USD / month',
    formula: '10M input tokens × input price + 2.5M output tokens × output price',
    source: 'Published list prices in the AA snapshot',
    note: 'No cache discounts, retries, subscription minimums or taxes. A subscription-equivalent, not a vendor plan.',
  },
  {
    id: 'availability',
    label: 'Measured availability',
    unit: 'endpoints',
    formula: 'count of provider rows in the snapshot',
    source: 'Artificial Analysis provider benchmarks',
    note: 'An unmeasured provider table is shown as unmeasured, never as zero availability.',
  },
  {
    id: 'provider-range',
    label: 'Task-clock range',
    unit: 'duration',
    formula: 'min / max task clock across measured endpoints',
    source: 'Provider-level TTFT and throughput',
    note: 'A range across endpoints, not a promise of your regional latency.',
  },
]
