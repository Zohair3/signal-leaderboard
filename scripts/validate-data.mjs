import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const errors = []

function readJson(relativePath) {
  const filePath = path.join(root, relativePath)
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch (error) {
    errors.push(`${relativePath}: cannot parse JSON (${error.message})`)
    return null
  }
}

const models = readJson('src/data/models.json')
const snapshot = readJson('src/data/snapshot.json')
const vercel = readJson('vercel.json')

if (Array.isArray(models) && models.length > 0) {
  const slugs = new Set()
  const ids = new Set()
  let openWeights = 0
  let arena = 0
  let providers = 0
  let cost = 0
  let context = 0
  let design = 0
  let cyber = 0
  let spatial = 0

  for (const model of models) {
    if (!model.slug || typeof model.slug !== 'string') {
      errors.push('models.json: record missing slug')
      continue
    }
    if (slugs.has(model.slug)) errors.push(`models.json: duplicate slug ${model.slug}`)
    slugs.add(model.slug)

    if (model.id) {
      if (ids.has(model.id)) errors.push(`models.json: duplicate id ${model.id}`)
      ids.add(model.id)
    }

    if (!model.name || !model.creator?.name) {
      errors.push(`models.json: ${model.slug} missing name or creator`)
    }

    if (model.intelligenceIndex != null && !Number.isFinite(model.intelligenceIndex)) {
      errors.push(`models.json: ${model.slug} has non-finite intelligenceIndex`)
    }

    if (!model.scores || typeof model.scores !== 'object') {
      errors.push(`models.json: ${model.slug} missing scores object`)
      continue
    }

    if ('vendingBench2' in model.scores) {
      errors.push(`models.json: ${model.slug} still has retired vendingBench2 field`)
    }

    for (const [key, value] of Object.entries(model.scores)) {
      if (value == null) continue
      if (typeof value === 'number') {
        if (!Number.isFinite(value)) errors.push(`models.json: ${model.slug} ${key} is not finite`)
      } else if (Array.isArray(value) || typeof value === 'object') {
        for (const [nestedKey, nestedValue] of Object.entries(value)) {
          if (
            nestedValue != null &&
            (typeof nestedValue !== 'number' || !Number.isFinite(nestedValue))
          ) {
            errors.push(`models.json: ${model.slug} scores.${key}.${nestedKey} is not numeric`)
          }
        }
      } else {
        errors.push(`models.json: ${model.slug} ${key} has unexpected type ${typeof value}`)
      }
    }

    if (model.isOpenWeights) openWeights += 1
    if (model.arena) arena += 1
    if (Array.isArray(model.providers) && model.providers.length > 0) providers += 1
    if (model.cost?.perTask != null) cost += 1
    if (model.contextWindow != null) context += 1
    if (
      model.scores.designArena &&
      Object.values(model.scores.designArena).some((value) => value != null)
    ) {
      design += 1
    }
    if (model.scores.cyberIndex != null) cyber += 1
    if (model.scores.aa3dElo != null) spatial += 1
  }

  if (snapshot) {
    const expected = {
      modelCount: models.length,
      withArena: arena,
      withProviders: providers,
      openWeights,
    }
    for (const [key, value] of Object.entries(expected)) {
      if (snapshot[key] !== value) {
        errors.push(`snapshot.json: ${key} is ${snapshot[key]}, expected ${value}`)
      }
    }
    const coverage = snapshot.coverage ?? {}
    const expectedCoverage = { arena, design, cyber, spatial, providers, cost, context }
    for (const [key, value] of Object.entries(expectedCoverage)) {
      if (coverage[key] !== value) {
        errors.push(`snapshot.json: coverage.${key} is ${coverage[key]}, expected ${value}`)
      }
    }
    if (!snapshot.builtAt || Number.isNaN(Date.parse(snapshot.builtAt))) {
      errors.push('snapshot.json: builtAt is not a valid date')
    }
  }

  if (snapshot && Array.isArray(snapshot.sources)) {
    const sourceNames = new Set()
    for (const source of snapshot.sources) {
      if (!source.name || !source.url || !source.snapshot || !source.license) {
        errors.push(`snapshot.json: incomplete source entry ${JSON.stringify(source.name ?? source)}`)
      }
      if (sourceNames.has(source.name)) {
        errors.push(`snapshot.json: duplicate source ${source.name}`)
      }
      sourceNames.add(source.name)
      if (source.name === 'Andon Labs Vending-Bench 2') {
        errors.push('snapshot.json: retired Vending-Bench 2 source is still present')
      }
    }
  } else {
    errors.push('snapshot.json: sources must be an array')
  }

  if (vercel && Array.isArray(vercel.rewrites)) {
    const sources = new Map(vercel.rewrites.map((rewrite) => [rewrite.source, rewrite.destination]))
    for (const slug of slugs) {
      const source = `/model/${slug}`
      const destination = `/model/${slug}.html`
      if (sources.get(source) !== destination) {
        errors.push(`vercel.json: missing or wrong rewrite for ${source}`)
      }
    }
    for (const route of ['/lens', '/compare', '/harnesses', '/method', '/data']) {
      if (!sources.has(route)) errors.push(`vercel.json: missing rewrite for ${route}`)
    }
  } else {
    errors.push('vercel.json: rewrites must be an array')
  }

  if (errors.length === 0) {
    const creators = new Set(models.map((model) => model.creator?.name).filter(Boolean))
    console.log(
      `Data validation passed: ${models.length} models, ${creators.size} creators, ${snapshot.sources.length} sources, ${slugs.size} model rewrites.`,
    )
  }
} else if (models !== null) {
  errors.push('models.json: expected a non-empty array')
}

if (errors.length > 0) {
  console.error(`Data validation failed with ${errors.length} issue(s):`)
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}
