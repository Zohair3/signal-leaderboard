import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const root = process.cwd()
const DATASET_URL = 'https://mypriors.com/api/v1/dataset'

const LAB_COLORS = {
  anthropic: '#c97b59',
  openai: '#3f9c7b',
  google: '#5887d8',
  deepseek: '#5b72d6',
  meta: '#4b86d4',
  mistral: '#cf7c3c',
  xai: '#9aa4b2',
  alibaba: '#7c6fd4',
  qwen: '#7c6fd4',
  kimi: '#3a98b0',
  moonshot: '#3a98b0',
  minimax: '#c46888',
  nvidia: '#63a33f',
  zhipu: '#4c7cc7',
  zai: '#4c7cc7',
  amazon: '#c98a38',
  aws: '#c98a38',
  stepfun: '#4a85c9',
  tencent: '#467cd1',
  baidu: '#4d73cc',
  xiaomi: '#cf7438',
  upstage: '#7a6cc4',
  reflection: '#7284a8',
  inclusionai: '#4a9688',
  'agnes-ai': '#8c72bd',
  'ant-group': '#3d82c4',
  subquadratic: '#6b7794',
  openbmb: '#5287b8',
  'korea-telecom': '#4f7ea8',
  'china-mobile': '#3e7bb8',
  nanbeige: '#7d74a8',
  'joy-ai': '#b56e5c',
  bytedance: '#3c80c8',
  microsoft: '#4a7ec7',
  cognition: '#64748b',
}

const LAB_SLUG_ALIAS = {
  qwen: 'alibaba',
  moonshot: 'kimi',
  zhipu: 'zai',
  'z-ai': 'zai',
  amazon: 'aws',
  deepmind: 'google',
}

function toCreatorSlug(labId) {
  const clean = String(labId || 'other').toLowerCase().trim()
  return LAB_SLUG_ALIAS[clean] ?? clean.replace(/[^a-z0-9-]+/g, '-')
}

function toPctRatio(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return value > 1.0001 ? value / 100 : value
}

function normalizeEffort(effort) {
  const clean = String(effort || 'default').toLowerCase().trim()
  if (!clean || clean === 'default' || clean === 'base') return 'default'
  return clean
}

function capitalizeEffort(effort) {
  const norm = normalizeEffort(effort)
  if (norm === 'default' || norm === 'none') return null
  const map = {
    xhigh: 'Xhigh',
    max: 'Max',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    minimal: 'Minimal',
    cyber: 'Cyber',
    persistent: 'Persistent',
  }
  return map[norm] ?? norm.charAt(0).toUpperCase() + norm.slice(1)
}

function slugifyVariant(modelId, effort) {
  const base = modelId
    .toLowerCase()
    .replace(/^aa-/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const norm = normalizeEffort(effort)
  const eff =
    norm && norm !== 'default' && norm !== 'none'
      ? norm.replace(/[^a-z0-9]+/g, '-')
      : ''
  return eff && !base.endsWith(`-${eff}`) ? `${base}-${eff}` : base
}

function normKey(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/^claude\s+/i, '')
    .replace(/\s*\((max|xhigh|high|medium|low|minimal|base|cyber|persistent)\)\s*/gi, ' ')
    .replace(/[^a-z0-9]+/g, '')
}

function mergeMetadata(target, source) {
  if (!source || typeof source !== 'object') return target
  const out = { ...(target || {}) }
  for (const [k, v] of Object.entries(source)) {
    if (v !== null && v !== undefined && (out[k] === null || out[k] === undefined)) {
      out[k] = v
    }
  }
  return out
}

// Benchmarks already mapped into named ModelScores fields (skip duplicating in scores.priors extra list)
const ALREADY_MAPPED_BENCHMARKS = new Set([
  'aa-intelligence-index-v5.1.1',
  'aa-intelligence-index-v5.1',
  'aa-intelligence-index-v5.0.2',
  'arc-agi-2',
  'aa-hle-diamond',
  'bg-hle-diamond',
  'aa-humanitys-last-exam',
  'aa-critpt-v2-hard',
  'aa-critpt',
  'bg-critpt-v2',
  'aa-gpqa-diamond',
  'epoch-gpqa-diamond',
  'aa-frontiercode-2-0',
  'frontiercode-2.0-main',
  'frontiercode-1.1-main',
  'frontiercode-1.1-extended',
  'aa-frontiercode',
  'bh-swe-bench-verified',
  'epoch-swe-bench-verified',
  'vals-swebench',
  'ramp-swebench-v2',
  'ramp-swebench-v2-bash',
  'aa-scicode',
  'aa-livecodebench',
  'vals-lcb',
  'aa-terminalbench-v4-0',
  'aa-terminalbench-v4-1',
  'terminalbench-4.1',
  'terminalbench-4',
  'terminalbench-4.0',
  'vals-terminal-bench-4',
  'aa-terminalbench-science',
  'vals-terminal-bench-science',
  'aa-automationbench-aa',
  'automationbench-v1.5',
  'automationbench',
  'osworld-2',
  'osworld-verified',
  'aa-enterprise-ops-gym-aa',
  'aa-analyst-agent',
  'aa-briefcase',
  'aa-gdpval-aa',
  'aa-apex-agents-aa',
  'aa-itbench-aa',
  'aa-harvey-lab-aa',
  'vals-harvey-legal-agent',
  'aa-tau3-banking',
  'gdpx',
  'gdpx-finance',
  'vals-finance-agent-v2.1',
  'vals-finance-agent-v2',
  'vals-finance-index',
  'aa-omniscience-v1-1-accuracy',
  'aa-omniscience-accuracy',
  'aa-omniscience-v1-1-non-hallucination',
  'aa-omniscience-non-hallucination',
  'simpleqa-verified',
  'epoch-simpleqa-verified',
  'aa-gdp-pdf',
  'bh-surge-gdp-pdf-100-tasks',
  'aa-mmlu-pro',
  'vals-mmlu-pro',
  'aa-global-mmlu-lite',
  'aa-mlcr-aa',
  'aa-artificial-analysis-long-context-reasoning',
  'aa-omniscience-v1-1-health',
  'bg-dayjob-healthcare',
  'aa-mka',
  'aa-3d',
  'aa-code2video-aa',
  'aa-mmmu-pro',
  'vals-mmmu',
  'bh-mmmu',
  'aa-cyber-index',
  'aa-cybergym-e2e',
  'aa-cybergym-e2e-refusal-rate',
  'aa-cwe-bench',
  'aa-cwe-bench-refusal-rate',
  'aa-deepsec-bench',
  'aa-deepsec-bench-refusal-rate',
  'frontier-breach',
  'aa-frontierphysics',
  'frontierphysics',
  'aa-ifbench',
  'aa-aime-2025',
  'vals-aime',
  'bh-matharena-aime-2026',
  'vals-math500',
  'epoch-math-level-5',
  'vals-web-search-index',
  'aa-openness-index',
  'gamefeel-v1.5.4',
  'gamefeel-v1.5.3',
  'gamefeel-v1.5.2',
  'gamefeel-v1.5.1',
  'gamefeel-v1.5',
  'gamefeel',
  'frontiermemory-v1.2',
  'frontiermemory',
  'rwe-bench',
  'bh-mcp-atlas',
  'lisanbench',
  'lisanbench-all-runs',
  'designarena-hii',
  'bh-livebench-2026-06-25',
  'aa-output-speed',
  'openrouter-tps',
  'aa-ttft',
  'openrouter-latency',
  'aa-price-blended',
  'aa-cost-per-task-index',
  'aa-cost-to-run-index',
  'arena-text',
  'arena-text-coding',
  'arena-text-creative-writing',
  'arena-text-hard-prompts',
  'arena-text-instruction-following',
  'arena-text-multi-turn',
  'arena-text-expert',
  'aa-personality-expressiveness',
  'aa-personality-organization',
  'aa-personality-informativeness',
  'aa-personality-transparency',
  'aa-personality-warmth',
  'aa-personality-conviction',
  'aa-personality-imagination',
  'aa-personality-slop',
])

function mapBenchmarkToDimension(bench) {
  const id = bench.id.toLowerCase()
  const cats = new Set([bench.category, ...(bench.categories || [])].filter(Boolean))
  if (
    id.includes('vendingbench') ||
    id.includes('price') ||
    id.includes('cost') ||
    id.includes('speed') ||
    id.includes('ttft') ||
    id.includes('turn-time') ||
    id.includes('latency') ||
    id.includes('tps') ||
    id.includes('error-rate') ||
    id.includes('uptime') ||
    id.startsWith('bg-')
  ) {
    return null
  }
  if (cats.has('safety') || id.includes('cyber') || id.includes('sec') || id.includes('exploit')) return 'cyber'
  if (id.includes('design') || id.includes('ui') || id.includes('frontend') || id.includes('webdev') || id.includes('website')) return 'design'
  if (cats.has('vision') || id.includes('3d') || id.includes('spatial') || id.includes('video') || id.includes('svg')) return 'spatial'
  if (cats.has('coding') || id.includes('swe') || id.includes('code') || id.includes('programming')) return 'coding'
  if (cats.has('agentic') || cats.has('professional') || id.includes('agent') || id.includes('finance') || id.includes('legal') || id.includes('medical') || id.includes('tau')) return 'agentic'
  if (cats.has('math') || cats.has('science') || id.includes('physics') || id.includes('bio') || id.includes('chem') || id.includes('aime')) return 'science'
  if (cats.has('reasoning') || cats.has('games') || id.includes('arc-agi') || id.includes('logic')) return 'reasoning'
  if (cats.has('creative') || id.includes('writing') || id.includes('story') || id.includes('eq-bench')) return 'writing'
  if (cats.has('preference') || id.includes('arena')) return 'human'
  if (cats.has('behavior') || cats.has('reliability') || id.includes('halluc') || id.includes('truth') || id.includes('honest')) return 'trust'
  if (cats.has('knowledge') || cats.has('long-context') || cats.has('multilingual')) return 'knowledge'
  return 'reasoning'
}

function mapUnit(unit) {
  if (unit === 'percent') return 'percent'
  if (unit === 'elo') return 'elo'
  if (unit === 'usd') return 'usd'
  return 'score100'
}

async function fetchDataset() {
  const localFlag = process.argv.includes('--local')
  const scratchPath =
    'C:\\Users\\Zohair\\.gemini\\antigravity\\brain\\7c99dea2-4950-423f-a520-97e98e9abed2\\scratch\\priors-dataset.json'
  if (localFlag && fs.existsSync(scratchPath)) {
    console.log('Reading local scratch MyPriors dataset...')
    return JSON.parse(fs.readFileSync(scratchPath, 'utf8'))
  }
  console.log(`Fetching official MyPriors dataset from ${DATASET_URL}...`)
  const res = await fetch(DATASET_URL)
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${DATASET_URL}`)
  const buf = Buffer.from(await res.arrayBuffer())
  const raw = buf[0] === 0x1f && buf[1] === 0x8b ? zlib.gunzipSync(buf) : buf
  return JSON.parse(raw.toString('utf8'))
}

async function main() {
  const dataset = await fetchDataset()
  const existingModelsPath = path.join(root, 'src/data/models.json')
  const existingModels = fs.existsSync(existingModelsPath)
    ? JSON.parse(fs.readFileSync(existingModelsPath, 'utf8'))
    : []

  // Index existing static metadata as secondary fallback (providers, capabilities)
  const existingBySlug = new Map(existingModels.map((m) => [m.slug, m]))
  const existingByNorm = new Map()
  for (const m of existingModels) {
    const k = normKey(m.name)
    if (!existingByNorm.has(k) || (m.providers?.length ?? 0) > (existingByNorm.get(k).providers?.length ?? 0)) {
      existingByNorm.set(k, m)
    }
  }

  const labById = new Map(dataset.labs.map((l) => [l.id, l]))
  const modelById = new Map(dataset.models.map((m) => [m.id, m]))
  const benchById = new Map(dataset.benchmarks.map((b) => [b.id, b]))

  // 1. Group observations by raw variantId first
  const rawObsByVariant = new Map()
  for (const obs of dataset.observations) {
    if (!obs.variantId || typeof obs.value !== 'number' || !Number.isFinite(obs.value)) continue
    let map = rawObsByVariant.get(obs.variantId)
    if (!map) {
      map = new Map()
      rawObsByVariant.set(obs.variantId, map)
    }
    const prev = map.get(obs.benchmarkId)
    if (!prev || (obs.observedAt || '') >= (prev.observedAt || '')) {
      map.set(obs.benchmarkId, obs)
    }
  }

  // 2. Collect model-level metadata across ALL variants of each modelId (contextWindow, list prices, license, modalities, params)
  const modelMetaById = new Map()
  const modelUrlById = new Map()
  for (const v of dataset.variants) {
    const sm = v.sourceModel
    if (sm?.url && !modelUrlById.has(v.modelId)) {
      modelUrlById.set(v.modelId, sm.url)
    }
    if (sm?.metadata) {
      modelMetaById.set(v.modelId, mergeMetadata(modelMetaById.get(v.modelId), sm.metadata))
    }
  }

  // 3. Merge canonical + ~config sub-variants by (modelId, normalizedEffort) so no variant has split observations!
  const mergedGroups = new Map()
  for (const v of dataset.variants) {
    const model = modelById.get(v.modelId)
    if (!model) continue
    const normEffort = normalizeEffort(v.effort)
    const key = `${v.modelId}@${normEffort}`
    let group = mergedGroups.get(key)
    if (!group) {
      group = {
        id: key,
        modelId: v.modelId,
        effort: normEffort,
        model,
        obsMap: new Map(),
        meta: {},
        sourceUrl: null,
      }
      mergedGroups.set(key, group)
    }
    if (v.sourceModel?.metadata) {
      group.meta = mergeMetadata(group.meta, v.sourceModel.metadata)
    }
    if (v.sourceModel?.url && !group.sourceUrl) {
      group.sourceUrl = v.sourceModel.url
    }
    const vObs = rawObsByVariant.get(v.id)
    if (vObs) {
      for (const [bId, obs] of vObs.entries()) {
        const prev = group.obsMap.get(bId)
        if (!prev || (obs.observedAt || '') >= (prev.observedAt || '')) {
          group.obsMap.set(bId, obs)
        }
      }
    }
  }

  // 4. Score and select rich frontier configs + ALL recent launches (>= 2026-11-01 with >= 5 obs)
  const candidates = [...mergedGroups.values()]
    .map((g) => {
      const count = g.obsMap.size
      const hasAA = g.obsMap.has('aa-intelligence-index-v5.1.1')
      const hasFlagship =
        hasAA ||
        g.obsMap.has('aa-frontiercode-2-0') ||
        g.obsMap.has('frontiercode-2.0-main') ||
        g.obsMap.has('aa-terminalbench-v4-1') ||
        g.obsMap.has('terminalbench-4.1') ||
        g.obsMap.has('aa-hle-diamond') ||
        g.obsMap.has('arena-text') ||
        g.obsMap.has('arc-agi-2')
      const release = g.model.releaseDate || g.meta?.releaseDate || '2025-01-01'
      const isRecentLaunch = release >= '2026-11-01'
      return { ...g, count, hasAA, hasFlagship, release, isRecentLaunch }
    })
    .filter((x) => {
      // Skip tiny bare @default shells that only hold 1-4 wrapper benchmarks when sibling effort variants have >= 12 obs
      if (x.effort === 'default' && x.count < 12) {
        const hasRicherSibling = [...mergedGroups.values()].some(
          (o) => o.modelId === x.modelId && o.effort !== 'default' && o.obsMap.size >= 10,
        )
        if (hasRicherSibling) return false
      }
      if (x.isRecentLaunch && x.count >= 5 && x.hasFlagship) return true
      if (x.isRecentLaunch && x.count >= 10) return true
      if (x.hasAA && x.count >= 12) return true
      return x.count >= 28
    })
    .sort((a, b) => {
      // Keep every new frontier launch near the top of selection, then richest overall coverage
      const scoreA =
        a.count +
        (a.hasAA ? 45 : 0) +
        (a.release >= '2026-12-01' ? 90 : a.release >= '2026-11-01' ? 65 : a.release >= '2026-06-01' ? 35 : 0)
      const scoreB =
        b.count +
        (b.hasAA ? 45 : 0) +
        (b.release >= '2026-12-01' ? 90 : b.release >= '2026-11-01' ? 65 : b.release >= '2026-06-01' ? 35 : 0)
      return scoreB - scoreA
    })

  // Deduplicate slugs and cap cleanly at 260 frontier configurations
  const usedSlugs = new Set()
  const selected = []
  for (const item of candidates) {
    if (selected.length >= 260) break
    let slug = slugifyVariant(item.model.id, item.effort)
    if (!slug || usedSlugs.has(slug)) {
      slug = slugifyVariant(`${item.model.labId}-${item.model.id}`, item.effort)
    }
    if (!slug || usedSlugs.has(slug)) continue
    usedSlugs.add(slug)
    selected.push({ ...item, slug })
  }

  // Pick rich additional MyPriors benchmarks across ALL dimensions (non-duplicate, >= 24 selected configs covered, max 8 per dimension)
  const selectedCoverage = new Map()
  for (const item of selected) {
    for (const benchId of item.obsMap.keys()) {
      selectedCoverage.set(benchId, (selectedCoverage.get(benchId) ?? 0) + 1)
    }
  }

  const dimBuckets = new Map()
  const extraBenchmarks = []
  const seenBenchNames = new Set()
  const sortedExtraCandidates = dataset.benchmarks
    .filter((b) => {
      if (ALREADY_MAPPED_BENCHMARKS.has(b.id)) return false
      if (b.id.startsWith('arena-text-industry-') || b.id.startsWith('arena-text-non-english')) return false
      if (b.id.includes('vendingbench')) return false
      const cov = selectedCoverage.get(b.id) ?? 0
      if (cov < 24) return false
      return mapBenchmarkToDimension(b) != null
    })
    .sort((a, b) => {
      const wa = (a.defaultWeight || 0) * 10 + (selectedCoverage.get(a.id) ?? 0)
      const wb = (b.defaultWeight || 0) * 10 + (selectedCoverage.get(b.id) ?? 0)
      return wb - wa
    })

  for (const b of sortedExtraCandidates) {
    const dim = mapBenchmarkToDimension(b)
    if (!dim) continue
    const normName = String(b.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
    if (!normName || seenBenchNames.has(normName)) continue
    const list = dimBuckets.get(dim) ?? []
    if (list.length >= 8) continue
    seenBenchNames.add(normName)
    list.push(b)
    dimBuckets.set(dim, list)
    extraBenchmarks.push({ bench: b, dim })
  }

  const extraBenchIds = new Set(extraBenchmarks.map((x) => x.bench.id))

  // Build Signal-compatible Model objects sourced 100% from MyPriors observations + sourceModel.metadata
  const outModels = selected.map(({ id, effort, model, obsMap, meta, sourceUrl, slug }) => {
    const lab = labById.get(model.labId)
    const creatorSlug = toCreatorSlug(model.labId)
    const creatorName = lab?.name ?? meta?.creator?.name ?? model.labId
    const creatorColor = LAB_COLORS[creatorSlug] ?? meta?.creator?.color ?? lab?.color ?? '#3b6fd8'
    const effLabel = capitalizeEffort(effort)
    const displayName =
      effLabel && !model.name.toLowerCase().includes(`(${effLabel.toLowerCase()})`)
        ? `${model.name} (${effLabel})`
        : model.name

    const modelMeta = mergeMetadata(meta, modelMetaById.get(model.id))
    const existing = existingBySlug.get(slug) ?? existingByNorm.get(normKey(model.name)) ?? null

    const val = (bId) => {
      const o = obsMap.get(bId)
      return o && typeof o.value === 'number' && Number.isFinite(o.value) ? o.value : null
    }
    const pct = (...ids) => {
      for (const bId of ids) {
        const v = val(bId)
        if (v != null) return toPctRatio(v)
      }
      return null
    }
    const raw = (...ids) => {
      for (const bId of ids) {
        const v = val(bId)
        if (v != null) return v
      }
      return null
    }

    const aaObs = obsMap.get('aa-intelligence-index-v5.1.1')
    const aaDetails = aaObs?.details ?? {}
    const cpt = aaDetails?.costPerTask?.cost ?? {}
    const tok = aaDetails?.outputTokensPerTask ?? {}

    const nonHalluc = pct('aa-omniscience-v1-1-non-hallucination', 'aa-omniscience-non-hallucination')
    const halluc = nonHalluc != null ? Math.max(0, Math.min(1, 1 - nonHalluc)) : null

    const speedMedian = raw('aa-output-speed', 'openrouter-tps')
    const ttftMedian = raw('aa-ttft', 'openrouter-latency')

    const inputPrice =
      typeof modelMeta?.price1mInputTokens === 'number' && Number.isFinite(modelMeta.price1mInputTokens)
        ? modelMeta.price1mInputTokens
        : existing?.cost?.inputPrice ?? null
    const outputPrice =
      typeof modelMeta?.price1mOutputTokens === 'number' && Number.isFinite(modelMeta.price1mOutputTokens)
        ? modelMeta.price1mOutputTokens
        : existing?.cost?.outputPrice ?? null
    const cacheHitPrice =
      typeof modelMeta?.cacheHitPrice === 'number' && Number.isFinite(modelMeta.cacheHitPrice)
        ? modelMeta.cacheHitPrice
        : existing?.cost?.cacheHitPrice ?? null
    const cacheWritePrice =
      typeof modelMeta?.cacheWritePrice === 'number' && Number.isFinite(modelMeta.cacheWritePrice)
        ? modelMeta.cacheWritePrice
        : existing?.cost?.cacheWritePrice ?? null
    const blendedPrice =
      raw('aa-price-blended') ??
      (inputPrice != null && outputPrice != null ? Number(((3 * inputPrice + outputPrice) / 4).toFixed(4)) : null)

    const costPerTask =
      typeof cpt.total === 'number' && cpt.total > 0
        ? cpt.total
        : raw('aa-cost-per-task-index') ?? (typeof aaObs?.costUsd === 'number' && aaObs.costUsd > 0 ? aaObs.costUsd : null)

    const contextWindow =
      typeof modelMeta?.contextWindowTokens === 'number' && modelMeta.contextWindowTokens > 0
        ? modelMeta.contextWindowTokens
        : existing?.contextWindow ?? null

    const parameters =
      typeof model.paramsB === 'number' && model.paramsB > 0
        ? model.paramsB
        : typeof modelMeta?.parameters === 'number' && modelMeta.parameters > 0
          ? modelMeta.parameters
          : existing?.parameters ?? null

    const modalities =
      modelMeta &&
      (typeof modelMeta.inputModalityImage === 'boolean' ||
        typeof modelMeta.inputModalitySpeech === 'boolean' ||
        typeof modelMeta.inputModalityVideo === 'boolean')
        ? {
            image: Boolean(modelMeta.inputModalityImage),
            speech: Boolean(modelMeta.inputModalitySpeech),
            video: Boolean(modelMeta.inputModalityVideo),
          }
        : existing?.modalities ?? { image: true, speech: false, video: false }

    const license = modelMeta?.licenseName
      ? String(modelMeta.licenseName)
      : model.openWeights
        ? existing?.license ?? 'Open weights'
        : 'Proprietary'

    // Arena Text rows directly from MyPriors
    const arenaOverall = val('arena-text')
    let arena = null
    if (arenaOverall != null) {
      const overallObs = obsMap.get('arena-text')
      const makeArenaRow = (benchId, category) => {
        const o = obsMap.get(benchId)
        if (!o) return null
        const ci = Array.isArray(o.ci) && o.ci.length === 2 ? o.ci : [o.value - 8, o.value + 8]
        return {
          rating: o.value,
          lower: ci[0],
          upper: ci[1],
          rank: 0,
          votes: o.details?.votes ?? existing?.arena?.categories?.[category]?.votes ?? 2500,
          variance: 0,
          category,
          publishDate: o.observedAt || dataset.date,
        }
      }
      const categories = {}
      const catMap = [
        ['arena-text', 'overall'],
        ['arena-text-coding', 'coding'],
        ['arena-text-creative-writing', 'creative_writing'],
        ['arena-text-hard-prompts', 'hard_prompts'],
        ['arena-text-instruction-following', 'instruction_following'],
        ['arena-text-multi-turn', 'multi_turn'],
        ['arena-text-expert', 'expert'],
      ]
      for (const [bId, catKey] of catMap) {
        const row = makeArenaRow(bId, catKey)
        if (row) categories[catKey] = row
      }
      arena = {
        modelName: model.name,
        publishDate: overallObs?.observedAt || dataset.date,
        overall: categories.overall,
        categories,
      }
    }

    // PersonalityBench directly from MyPriors
    const pExp = raw('aa-personality-expressiveness')
    const pOrg = raw('aa-personality-organization')
    const pInf = raw('aa-personality-informativeness')
    const pTra = raw('aa-personality-transparency')
    const pWar = raw('aa-personality-warmth')
    const pCon = raw('aa-personality-conviction')
    const pIma = raw('aa-personality-imagination')
    const pSlo = raw('aa-personality-slop')
    const personality =
      pExp != null && pOrg != null && pInf != null && pTra != null && pWar != null && pCon != null && pIma != null && pSlo != null
        ? {
            expressiveness: pExp,
            organization: pOrg,
            informativeness: pInf,
            transparency: pTra,
            warmth: pWar,
            conviction: pCon,
            imagination: pIma,
            slop: pSlo,
          }
        : null

    // Extra MyPriors domain benchmark scores + direct official values for Signal's built-in metrics
    const priors = {}
    const directArc2 = pct('arc-agi-2')
    if (directArc2 != null) priors['arc-agi-2'] = directArc2
    const directSwe = pct('bh-swe-bench-verified', 'epoch-swe-bench-verified', 'vals-swebench')
    if (directSwe != null) priors['swe-bench-verified'] = directSwe
    const directOsWorld = pct('osworld-2', 'osworld-verified')
    if (directOsWorld != null) priors.osworld = directOsWorld
    const directSimpleQa = pct('simpleqa-verified', 'epoch-simpleqa-verified')
    if (directSimpleQa != null) priors['simpleqa-verified'] = directSimpleQa

    for (const benchId of extraBenchIds) {
      const o = obsMap.get(benchId)
      if (!o) continue
      const def = benchById.get(benchId)
      priors[benchId] = def?.unit === 'percent' ? toPctRatio(o.value) : o.value
    }

    const cyberCwe = pct('aa-cwe-bench')
    const cyberCweRef = pct('aa-cwe-bench-refusal-rate')
    const cyberDeepsec = pct('aa-deepsec-bench')
    const cyberDeepsecRef = pct('aa-deepsec-bench-refusal-rate')
    const cyberCyg = pct('aa-cybergym-e2e')
    const cyberRef = pct('aa-cybergym-e2e-refusal-rate')
    const cyberDetail =
      cyberCwe != null || cyberDeepsec != null || cyberCyg != null || cyberRef != null
        ? {
            cweBench: cyberCwe,
            cweBenchRefusalRate: cyberCweRef,
            deepsecBench: cyberDeepsec,
            deepsecBenchRefusalRate: cyberDeepsecRef,
            cybergymE2e: cyberCyg,
            cybergymE2eRefusalRate: cyberRef,
          }
        : null

    return {
      id,
      slug,
      name: displayName,
      fullName: `${creatorName} ${displayName}`,
      variant: effLabel,
      creator: {
        name: creatorName,
        slug: creatorSlug,
        color: creatorColor,
      },
      releaseDate: model.releaseDate ?? modelMeta?.releaseDate ?? existing?.releaseDate ?? dataset.date,
      isOpenWeights: Boolean(model.openWeights ?? modelMeta?.isOpenWeights),
      publiclyAvailable: true,
      license,
      parameters,
      contextWindow,
      isReasoning: Boolean(model.reasoning ?? modelMeta?.isReasoning),
      modalities,
      intelligenceIndex: raw('aa-intelligence-index-v5.1.1'),
      intelligenceEstimated: aaDetails?.estimatedByAA ?? null,
      scores: {
        hleDiamond: pct('aa-hle-diamond', 'aa-humanitys-last-exam', 'bg-hle-diamond'),
        critptHard: pct('aa-critpt-v2-hard', 'aa-critpt', 'bg-critpt-v2'),
        gpqa: pct('aa-gpqa-diamond', 'epoch-gpqa-diamond'),
        frontierCode20: pct('aa-frontiercode-2-0', 'frontiercode-2.0-main'),
        frontierCode: pct('aa-frontiercode', 'frontiercode-1.1-main'),
        sweBenchV2: pct('ramp-swebench-v2', 'ramp-swebench-v2-bash'),
        scicode: pct('aa-scicode'),
        livecodebench: pct('aa-livecodebench', 'vals-lcb'),
        terminalBench40: pct('aa-terminalbench-v4-0', 'terminalbench-4', 'vals-terminal-bench-4'),
        terminalBench41: pct('aa-terminalbench-v4-1', 'terminalbench-4.1'),
        terminalBenchScience: pct('aa-terminalbench-science', 'vals-terminal-bench-science'),
        automationBench: pct('aa-automationbench-aa', 'automationbench-v1.5', 'automationbench'),
        enterpriseOpsGym: pct('aa-enterprise-ops-gym-aa'),
        briefcaseElo: raw('aa-briefcase'),
        gdpvalElo: raw('aa-gdpval-aa'),
        apexAgents: pct('aa-apex-agents-aa'),
        itBenchSre: pct('aa-itbench-aa'),
        analystAgent: pct('aa-analyst-agent'),
        harveyLab: pct('aa-harvey-lab-aa', 'vals-harvey-legal-agent'),
        tauBanking: pct('aa-tau3-banking'),
        gdpX: raw('gdpx'),
        omniscienceAccuracy: pct('aa-omniscience-v1-1-accuracy', 'aa-omniscience-accuracy'),
        omniscienceHallucination: halluc,
        gdpPdfAllPass: pct('aa-gdp-pdf', 'bh-surge-gdp-pdf-100-tasks'),
        mmluPro: pct('aa-mmlu-pro', 'vals-mmlu-pro'),
        mlcrOverall: pct('aa-mlcr-aa'),
        lcr: pct('aa-artificial-analysis-long-context-reasoning'),
        healthbench: pct('aa-omniscience-v1-1-health'),
        healthbenchProfessional: pct('bg-dayjob-healthcare'),
        vialsScore: null,
        mkaClimbWsr: pct('aa-mka'),
        globalMmluLite: pct('aa-global-mmlu-lite'),
        aa3dElo: raw('aa-3d'),
        code2videoElo: raw('aa-code2video-aa'),
        mmmuPro: pct('aa-mmmu-pro', 'vals-mmmu', 'bh-mmmu'),
        cyberIndex: raw('aa-cyber-index'),
        frontierBreach: pct('frontier-breach'),
        frontierPhysics: pct('aa-frontierphysics', 'frontierphysics'),
        atlasFinance: pct('vals-finance-agent-v2.1', 'vals-finance-agent-v2', 'vals-finance-index', 'gdpx-finance'),
        calendarBench: null,
        ifbench: pct('aa-ifbench'),
        aime25: pct('aa-aime-2025', 'vals-aime', 'bh-matharena-aime-2026'),
        math500: pct('vals-math500', 'epoch-math-level-5'),
        personality,
        opennessIndex: raw('aa-openness-index'),
        crossSearch: pct('vals-web-search-index'),
        gamefeel: raw('gamefeel-v1.5.4', 'gamefeel-v1.5.3', 'gamefeel-v1.5.2', 'gamefeel-v1.5.1', 'gamefeel-v1.5', 'gamefeel'),
        frontierMemory: pct('frontiermemory-v1.2', 'frontiermemory'),
        rweBench: pct('rwe-bench'),
        mcpAtlas: pct('bh-mcp-atlas'),
        lisanBench: raw('lisanbench', 'lisanbench-all-runs'),
        designArena: {
          overall: raw('designarena-hii'),
          website: null,
          webapps: null,
          fullstack: null,
          game: null,
          threeD: null,
        },
        livebench: {
          overall: raw('bh-livebench-2026-06-25'),
          longAgentic: null,
          coding: null,
          reasoning: null,
          browser: null,
          dataAnalysis: null,
          research: null,
          design: null,
        },
        priors,
      },
      cyberDetail,
      sampleSizes: {
        automationTasks: null,
        automationToolCalls: null,
        agentTurns: null,
        arenaVotes: arena?.overall?.votes ?? null,
      },
      capabilities: existing?.capabilities ?? null,
      cost: {
        perTask: costPerTask,
        input: typeof cpt.input === 'number' ? cpt.input : null,
        output: typeof cpt.output === 'number' ? cpt.output : null,
        reasoning: typeof cpt.reasoning === 'number' ? cpt.reasoning : null,
        answer: typeof cpt.answer === 'number' ? cpt.answer : null,
        cacheRead: typeof cpt.cacheRead === 'number' ? cpt.cacheRead : null,
        cacheWrite: typeof cpt.cacheWrite === 'number' ? cpt.cacheWrite : null,
        inputPrice,
        outputPrice,
        cacheHitPrice,
        cacheWritePrice,
        blended: blendedPrice,
      },
      tokens: {
        reasoning: typeof tok.reasoning === 'number' ? tok.reasoning : null,
        answer: typeof tok.answer === 'number' ? tok.answer : null,
        total: typeof tok.output === 'number' ? tok.output : aaObs?.outputTokens ?? null,
      },
      speed: {
        median: speedMedian,
        p05: existing?.speed?.p05 ?? null,
        p25: existing?.speed?.p25 ?? null,
        p75: existing?.speed?.p75 ?? null,
        p95: existing?.speed?.p95 ?? null,
        avg: speedMedian,
      },
      ttft: {
        median: ttftMedian,
        p05: existing?.ttft?.p05 ?? null,
        p25: existing?.ttft?.p25 ?? null,
        p75: existing?.ttft?.p75 ?? null,
        p95: existing?.ttft?.p95 ?? null,
        avg: ttftMedian,
      },
      publishedTimePerTask:
        typeof aaDetails?.estimatedDecodeSecondsPerTask === 'number'
          ? aaDetails.estimatedDecodeSecondsPerTask
          : null,
      arena,
      providers: existing?.providers ?? null,
      source: {
        aaSnapshot: dataset.date,
        arenaSnapshot: arena ? dataset.date : null,
        designArenaSnapshot: raw('designarena-hii') != null ? dataset.date : null,
        aaUrl: aaObs?.sourceUrl ?? sourceUrl ?? modelUrlById.get(model.id) ?? `https://mypriors.com/models/${model.id}`,
      },
    }
  })

  // Assign deterministic Arena ranks across the cohort
  const arenaModels = outModels
    .filter((m) => m.arena?.overall)
    .sort((a, b) => b.arena.overall.rating - a.arena.overall.rating)
  arenaModels.forEach((m, idx) => {
    m.arena.overall.rank = idx + 1
  })

  // Build extra Priors metrics metadata file
  const priorsMetrics = extraBenchmarks.map(({ bench, dim }) => {
    const cov = selectedCoverage.get(bench.id) ?? 0
    const isControlled = bench.sourceId === 'aa' || bench.sourceId === 'epoch'
    const isHuman = dim === 'human' || bench.id.includes('arena')
    return {
      id: `priors-${bench.id}`,
      priorsId: bench.id,
      dimension: dim,
      label: bench.name,
      shortLabel: bench.name.length > 26 ? `${bench.name.slice(0, 24)}…` : bench.name,
      benchmark: bench.name,
      description: bench.description || `Published benchmark tracked via MyPriors (${bench.categories?.join(', ') || dim}).`,
      path: `scores.priors.${bench.id}`,
      kind: isHuman ? 'human' : isControlled ? 'controlled' : 'independent',
      source: `MyPriors · ${bench.sourceId}`,
      sourceUrl: bench.url || `https://mypriors.com/benchmarks/${bench.id}`,
      unit: mapUnit(bench.unit),
      better: bench.higherIsBetter === false ? 'lower' : 'higher',
      sample: `${cov} ranked configs in MyPriors (${dataset.date})`,
      weight: bench.defaultWeight > 0 ? Math.max(0.6, Math.min(1.6, bench.defaultWeight / 10)) : 0.45,
      tier: bench.defaultWeight > 0 ? 'flagship' : cov >= 70 ? 'core' : 'specialist',
    }
  })

  // Build exact snapshot.json matching validate-data.mjs
  const withArena = outModels.filter((m) => m.arena != null).length
  const withProviders = outModels.filter((m) => Array.isArray(m.providers) && m.providers.length > 0).length
  const openWeights = outModels.filter((m) => m.isOpenWeights).length
  const coverage = {
    arena: withArena,
    design: outModels.filter((m) => m.scores.designArena && Object.values(m.scores.designArena).some((v) => v != null)).length,
    cyber: outModels.filter((m) => m.scores.cyberIndex != null).length,
    spatial: outModels.filter((m) => m.scores.aa3dElo != null).length,
    providers: withProviders,
    cost: outModels.filter((m) => m.cost?.perTask != null).length,
    context: outModels.filter((m) => m.contextWindow != null).length,
  }

  // Unique top sources from MyPriors dataset
  const seenSources = new Set()
  const sources = [
    {
      name: 'Priors (mypriors.com)',
      url: 'https://mypriors.com/docs',
      snapshot: dataset.date,
      license: 'Open API · credit required',
    },
  ]
  seenSources.add('Priors (mypriors.com)')

  const topDatasetSources = [...dataset.sources]
    .filter((s) => s.status === 'ok' && s.rowCount > 0 && s.sourceId !== 'vendingbench')
    .sort((a, b) => b.rowCount - a.rowCount)
    .slice(0, 32)

  for (const s of topDatasetSources) {
    const sampleBench = dataset.benchmarks.find((b) => b.sourceId === s.sourceId && b.url)
    const label = `${s.sourceId} (${s.rowCount.toLocaleString()} rows)`
    if (seenSources.has(label)) continue
    seenSources.add(label)
    sources.push({
      name: label,
      url: sampleBench?.url || 'https://mypriors.com/benchmarks',
      snapshot: (s.fetchedAt || dataset.date).slice(0, 10),
      license: 'Publisher terms via Priors',
    })
  }

  const snapshot = {
    builtAt: dataset.generatedAt || new Date().toISOString(),
    modelCount: outModels.length,
    withArena,
    withProviders,
    openWeights,
    coverage,
    priorsTotalBenchmarks: dataset.benchmarks.length,
    priorsTotalModels: dataset.models.length,
    priorsTotalObservations: dataset.observations.length,
    sources,
  }

  fs.writeFileSync(path.join(root, 'src/data/models.json'), `${JSON.stringify(outModels, null, 2)}\n`, 'utf8')
  fs.writeFileSync(path.join(root, 'src/data/priors-metrics.json'), `${JSON.stringify(priorsMetrics, null, 2)}\n`, 'utf8')
  fs.writeFileSync(path.join(root, 'src/data/snapshot.json'), `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')

  const ctxFilled = outModels.filter((m) => m.contextWindow != null).length
  const priceFilled = outModels.filter((m) => m.cost?.inputPrice != null).length
  const speedFilled = outModels.filter((m) => m.speed?.median != null).length
  const enterpriseFilled = outModels.filter((m) => m.scores.enterpriseOpsGym != null).length
  const analystFilled = outModels.filter((m) => m.scores.analystAgent != null).length
  const mmluFilled = outModels.filter((m) => m.scores.mmluPro != null).length
  const financeFilled = outModels.filter((m) => m.scores.atlasFinance != null).length
  console.log(
    `Synced MyPriors (${dataset.date}): ${outModels.length} configs, ${priorsMetrics.length} extra benchmarks, ${sources.length} sources | ctx=${ctxFilled}, prices=${priceFilled}, speed=${speedFilled}, arena=${withArena}, enterpriseOps=${enterpriseFilled}, analyst=${analystFilled}, mmluPro=${mmluFilled}, finance=${financeFilled}, openWeight=${openWeights}`,
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
