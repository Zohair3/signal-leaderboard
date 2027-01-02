import { mirrorCacheWrite, readCacheBackup } from './storage'

export const PRIORS_ORIGIN = 'https://mypriors.com'
const STATUS_CACHE_KEY = 'signal:priors:status:v1'
const STATUS_TTL_MS = 5 * 60 * 1000

export interface PriorsStatus {
  date: string
  version: string
  published: string
  benchmarks: number
  models: number
}

export interface PriorsTopTopic {
  topic: string
  readAs: string
  benchmarks: number
}

export interface PriorsTopModel {
  rank: number
  id: string
  name: string
  lab: string
  standing?: number | null
  topics?: Record<string, { standing: number; benchmarks: number }>
  score: number | null
  effort: string | null
  costUsd: number | null
  planCostUsd: number | null
  seconds: number | null
  tokensPerSecond: number | null
  openWeights: boolean
  released: string | null
  page: string
}

export interface PriorsTopResponse {
  date: string
  version: string
  topics?: PriorsTopTopic[]
  models: PriorsTopModel[]
}

export interface PriorsBenchmarkSummary {
  id: string
  name: string
  description: string
  categories: string[]
  unit: string
  higherIsBetter: boolean
  source: string
  page: string
  scores: number
  version: string
  url: string
}

export interface PriorsBenchmarkScoreRow {
  model: string
  name: string
  effort?: string | null
  score: number
  ci?: [number, number] | null
  costUsd?: number | null
  seconds?: number | null
  source?: string | null
}

export interface PriorsBenchmarkDetail {
  version: string
  id: string
  name: string
  description: string
  categories: string[]
  unit: string
  higherIsBetter: boolean
  source: string
  page: string
  scores: PriorsBenchmarkScoreRow[]
}

export interface PriorsModelSummary {
  id: string
  name: string
  lab: string
  labName: string
  released: string | null
  openWeights: boolean
  paramsB?: number | null
  page: string
  scores: number
  version: string
  url: string
}

export interface PriorsModelScoreRow {
  benchmark: string
  effort?: string | null
  score: number
  costUsd?: number | null
  seconds?: number | null
  outputTokens?: number | null
  source?: string | null
}

export interface PriorsModelDetail {
  version: string
  id: string
  name: string
  lab: string
  labName: string
  released: string | null
  openWeights: boolean
  page: string
  scores: PriorsModelScoreRow[]
}

export interface PriorsSubsidyModel {
  id: string
  name: string
  lab: string
  valuePerDollar?: number | null
  notCounted?: string
  assumed?: boolean
}

export interface PriorsSubsidyPlan {
  name: string
  feeUsd?: number | null
  valuePerDollar?: number | null
  assumed?: boolean
  models: PriorsSubsidyModel[]
}

export interface PriorsSubsidyCompany {
  id: string
  name: string
  defaultPlan?: string
  plans: PriorsSubsidyPlan[]
}

export interface PriorsPromotion {
  id: string
  plan: string
  multiple: number
  from: string
  until: string
  scope: string
  url: string
}

export interface PriorsResetEvent {
  id: string
  kind: 'reset' | 'banked' | string
  scope: string
  url: string
}

export interface PriorsResetGroup {
  id: string
  plan: string
  source: string
  events: PriorsResetEvent[]
}

export interface PriorsSubsidiesResponse {
  date: string
  version: string
  page: string
  sources: Array<{ name: string; url: string }>
  companies: PriorsSubsidyCompany[]
  promotions: PriorsPromotion[]
  resets: PriorsResetGroup[]
}

export interface PriorsParetoPoint {
  label: string
  model: string
  effort: string | null
  lab: string
  score: number
  x: number
  measuredPct?: number
  onFrontier: boolean
}

export interface PriorsParetoResponse {
  x: string | { name: string; better?: string; scale?: string }
  efforts: 'best' | 'all'
  frontier: PriorsParetoPoint[]
  points: PriorsParetoPoint[]
  link?: string
  note?: string
}

export interface PriorsHistoryFrame {
  date: string
  models: number
  benchmarksCounted: number
  rows: Array<{ model: string; effort?: string | null; score: number }>
}

export interface PriorsHistoryResponse {
  name: string
  mode: string
  frames: PriorsHistoryFrame[]
}

export interface PriorsFitResult {
  exactOrder: boolean
  fitScore: number
  weights: Record<string, number>
  benchmarks: Array<{
    id: string
    name: string
    share: number
    was: number
    quality: number
  }>
  link?: string
}

export interface PriorsExplainResult {
  model: string
  rank: number | null
  score: number | null
  above: { name: string; score: number } | null
  below: { name: string; score: number } | null
  benchmarks: Array<{
    id: string
    name: string
    share: number
    value: number
    estimated: boolean
    rankOnBenchmark: number | null
    pullVsAbove: number | null
    pullVsBelow: number | null
  }>
}

export interface PriorsCompareBenchmark {
  benchmark: string
  share: number
  estimated?: string[]
  favours?: string
  points: number
  [modelName: string]: unknown
}

export interface PriorsCompareResult {
  gap: number
  benchmarks: PriorsCompareBenchmark[]
  [modelName: string]: unknown
}

export interface PriorsWhereToUseResult {
  model: string
  modelId: string
  page: string
  providers: Array<{
    provider: string
    input: number | null
    output: number | null
    speed?: number | null
    ttft?: number | null
    errorRate?: number | null
    context?: number | null
    uptime?: number | null
  }>
  plans: Array<{
    plan: string
    feeUsd: number
    valuePerDollar: number
  }>
}

export const PRIORS_TOPICS = [
  { id: '', label: 'General frontier' },
  { id: 'coding', label: 'Coding' },
  { id: 'agentic', label: 'Agentic' },
  { id: 'reasoning', label: 'Reasoning' },
  { id: 'math', label: 'Math' },
  { id: 'science', label: 'Science' },
  { id: 'finance', label: 'Finance' },
  { id: 'legal', label: 'Legal' },
  { id: 'medical', label: 'Medical' },
  { id: 'professional', label: 'Professional' },
  { id: 'vision', label: 'Vision' },
  { id: 'long-context', label: 'Long context' },
  { id: 'creative', label: 'Creative' },
  { id: 'safety', label: 'Safety' },
  { id: 'multilingual', label: 'Multilingual' },
  { id: 'knowledge', label: 'Knowledge' },
  { id: 'games', label: 'Games' },
  { id: 'preference', label: 'Human preference' },
] as const

interface CachedEnvelope<T> {
  version: string
  fetchedAt: number
  data: T
}

const memoryCache = new Map<string, CachedEnvelope<unknown>>()

function readLocalEnvelope<T>(key: string): CachedEnvelope<T> | null {
  const mem = memoryCache.get(key) as CachedEnvelope<T> | undefined
  if (mem) return mem
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedEnvelope<T>
    if (parsed && typeof parsed.version === 'string' && 'data' in parsed) {
      memoryCache.set(key, parsed)
      return parsed
    }
  } catch {
    // Ignore storage read failures in private browsing.
  }
  return null
}

function writeEnvelope<T>(key: string, envelope: CachedEnvelope<T>): void {
  memoryCache.set(key, envelope)
  const serialized = JSON.stringify(envelope)
  try {
    window.localStorage.setItem(key, serialized)
  } catch {
    // LocalStorage quota can fill up on large catalogs; IndexedDB still stores the mirror.
  }
  mirrorCacheWrite(key, serialized)
}

async function readEnvelopeWithBackup<T>(key: string): Promise<CachedEnvelope<T> | null> {
  const local = readLocalEnvelope<T>(key)
  if (local) return local
  const backup = await readCacheBackup(key)
  if (!backup) return null
  try {
    const parsed = JSON.parse(backup) as CachedEnvelope<T>
    if (parsed && typeof parsed.version === 'string' && 'data' in parsed) {
      memoryCache.set(key, parsed)
      return parsed
    }
  } catch {
    return null
  }
  return null
}

export async function fetchPriorsStatus(force = false): Promise<{
  status: PriorsStatus
  fromCache: boolean
}> {
  const cached = readLocalEnvelope<PriorsStatus>(STATUS_CACHE_KEY)
  if (!force && cached && Date.now() - cached.fetchedAt < STATUS_TTL_MS) {
    return { status: cached.data, fromCache: true }
  }
  try {
    const res = await fetch(`${PRIORS_ORIGIN}/api/v1/status`)
    if (!res.ok) throw new Error(`Priors status HTTP ${res.status}`)
    const data = (await res.json()) as PriorsStatus
    writeEnvelope(STATUS_CACHE_KEY, {
      version: data.version,
      fetchedAt: Date.now(),
      data,
    })
    return { status: data, fromCache: false }
  } catch (err) {
    if (cached) return { status: cached.data, fromCache: true }
    const backup = await readEnvelopeWithBackup<PriorsStatus>(STATUS_CACHE_KEY)
    if (backup) return { status: backup.data, fromCache: true }
    throw err
  }
}

async function fetchVersionedGet<T>(
  cacheKey: string,
  url: string,
  version: string,
  force = false,
): Promise<{ data: T; fromCache: boolean }> {
  const cached = await readEnvelopeWithBackup<T>(cacheKey)
  if (!force && cached && cached.version === version) {
    return { data: cached.data, fromCache: true }
  }
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Priors API HTTP ${res.status}`)
    const data = (await res.json()) as T
    writeEnvelope(cacheKey, { version, fetchedAt: Date.now(), data })
    return { data, fromCache: false }
  } catch (err) {
    if (cached) return { data: cached.data, fromCache: true }
    throw err
  }
}

export async function fetchPriorsTop(params: {
  topic?: string
  top?: number
  sort?: 'rank' | 'cost' | 'planCost' | 'speed'
  maxCost?: number | null
  open?: boolean
  older?: boolean
  version: string
  force?: boolean
}): Promise<{ data: PriorsTopResponse; fromCache: boolean }> {
  const q = new URLSearchParams()
  if (params.topic) q.set('topic', params.topic)
  q.set('top', String(params.top ?? 30))
  if (params.sort && params.sort !== 'rank') q.set('sort', params.sort)
  if (params.maxCost != null && params.maxCost > 0) q.set('maxCost', String(params.maxCost))
  if (params.open) q.set('open', '1')
  if (params.older) q.set('older', '1')
  const qs = q.toString()
  return fetchVersionedGet<PriorsTopResponse>(
    `signal:priors:top:${qs}`,
    `${PRIORS_ORIGIN}/api/v1/top?${qs}`,
    params.version,
    params.force,
  )
}

export async function fetchPriorsBenchmarks(
  version: string,
  force = false,
): Promise<{ data: PriorsBenchmarkSummary[]; fromCache: boolean }> {
  const res = await fetchVersionedGet<{ benchmarks: PriorsBenchmarkSummary[] }>(
    'signal:priors:benchmarks:v1',
    `${PRIORS_ORIGIN}/api/v1/benchmarks`,
    version,
    force,
  )
  return { data: res.data.benchmarks ?? [], fromCache: res.fromCache }
}

export async function fetchPriorsBenchmarkDetail(
  id: string,
  version: string,
): Promise<{ data: PriorsBenchmarkDetail; fromCache: boolean }> {
  return fetchVersionedGet<PriorsBenchmarkDetail>(
    `signal:priors:bench:${id}`,
    `${PRIORS_ORIGIN}/api/v1/benchmarks/${encodeURIComponent(id)}`,
    version,
  )
}

export async function fetchPriorsModels(
  version: string,
  force = false,
): Promise<{ data: PriorsModelSummary[]; fromCache: boolean }> {
  const res = await fetchVersionedGet<{ models: PriorsModelSummary[] }>(
    'signal:priors:models:v1',
    `${PRIORS_ORIGIN}/api/v1/models`,
    version,
    force,
  )
  return { data: res.data.models ?? [], fromCache: res.fromCache }
}

export async function fetchPriorsModelDetail(
  id: string,
  version: string,
): Promise<{ data: PriorsModelDetail; fromCache: boolean }> {
  return fetchVersionedGet<PriorsModelDetail>(
    `signal:priors:model:${id}`,
    `${PRIORS_ORIGIN}/api/v1/models/${encodeURIComponent(id)}`,
    version,
  )
}

export async function fetchPriorsSubsidies(
  version: string,
  force = false,
): Promise<{ data: PriorsSubsidiesResponse; fromCache: boolean }> {
  return fetchVersionedGet<PriorsSubsidiesResponse>(
    'signal:priors:subsidies:v1',
    `${PRIORS_ORIGIN}/api/v1/subsidies`,
    version,
    force,
  )
}

export async function callPriorsTool<T>(
  toolName: string,
  body: Record<string, unknown>,
  version?: string,
): Promise<T> {
  const cacheKey = version ? `signal:priors:tool:${toolName}:${JSON.stringify(body)}` : null
  if (cacheKey && version) {
    const cached = await readEnvelopeWithBackup<T>(cacheKey)
    if (cached && cached.version === version) return cached.data
  }
  const res = await fetch(`${PRIORS_ORIGIN}/api/tools/${encodeURIComponent(toolName)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Priors tool ${toolName} HTTP ${res.status}${text ? `: ${text.slice(0, 120)}` : ''}`)
  }
  const data = (await res.json()) as T
  if (cacheKey && version) {
    writeEnvelope(cacheKey, { version, fetchedAt: Date.now(), data })
  }
  return data
}

const LAB_TO_CREATOR_SLUG: Record<string, string> = {
  anthropic: 'anthropic',
  openai: 'openai',
  google: 'google',
  deepmind: 'google',
  meta: 'meta',
  alibaba: 'alibaba',
  qwen: 'alibaba',
  deepseek: 'deepseek',
  zhipu: 'zai',
  'z.ai': 'zai',
  'z-ai': 'zai',
  zai: 'zai',
  mistral: 'mistral',
  xai: 'xai',
  moonshot: 'kimi',
  kimi: 'kimi',
  minimax: 'minimax',
  stepfun: 'stepfun',
  tencent: 'tencent',
  xiaomi: 'xiaomi',
  amazon: 'aws',
  aws: 'aws',
  baidu: 'baidu',
  upstage: 'upstage',
  nvidia: 'nvidia',
  reflection: 'reflection',
  inclusionai: 'inclusionai',
  'agnes-ai': 'agnes-ai',
}

export function creatorFromPriorsLab(lab: string, labName?: string) {
  const key = lab.toLowerCase().trim()
  const slug = LAB_TO_CREATOR_SLUG[key] ?? key.replace(/[^a-z0-9]+/g, '-')
  return {
    slug,
    name: labName ?? lab,
    color: '#3b6fd8',
    short: (labName ?? lab).slice(0, 2).toUpperCase(),
  }
}

function normalizeModelKey(input: string): string {
  return input
    .toLowerCase()
    .replace(/\s*\((max|xhigh|high|medium|low|minimal|base|cyber|thinking|non-reasoning)\)\s*/gi, ' ')
    .replace(/^claude\s+/i, '')
    .replace(/[^a-z0-9]+/g, '')
}

export function matchPriorsModel(
  signalName: string,
  signalSlug: string,
  models: PriorsModelSummary[],
): PriorsModelSummary | null {
  const cleanSlug = signalSlug
    .toLowerCase()
    .replace(/-(max|xhigh|high|medium|low|minimal|cyber)$/i, '')
  const targetNorm = normalizeModelKey(signalName)
  const targetWithClaude = signalName
    .toLowerCase()
    .replace(/\s*\((max|xhigh|high|medium|low|minimal|base|cyber)\)\s*/gi, ' ')
    .replace(/[^a-z0-9]+/g, '')

  let best: PriorsModelSummary | null = null
  let bestScore = 0

  for (const candidate of models) {
    const candIdNorm = candidate.id.toLowerCase().replace(/[^a-z0-9]+/g, '')
    const candNameNorm = normalizeModelKey(candidate.name)
    let score = 0
    if (candidate.id.toLowerCase() === cleanSlug) score = 100
    else if (candIdNorm === targetWithClaude) score = 96
    else if (candNameNorm === targetNorm) score = 92
    else if (candIdNorm.endsWith(targetNorm) && targetNorm.length >= 6) score = 84
    else if (targetWithClaude.includes(candNameNorm) && candNameNorm.length >= 7) score = 74

    if (score > bestScore || (score === bestScore && best && candidate.scores > best.scores)) {
      best = candidate
      bestScore = score
    }
  }

  return bestScore >= 74 ? best : null
}
