import rawModels from '../data/models.json'
import rawSnapshot from '../data/snapshot.json'
import type { Model, Snapshot } from './types'

export const MODELS = rawModels as unknown as Model[]
export const SNAPSHOT = rawSnapshot as unknown as Snapshot
export const MODEL_BY_SLUG: Record<string, Model> = Object.fromEntries(
  MODELS.map((model) => [model.slug, model]),
)
export const CREATORS = Array.from(
  new Map(MODELS.map((model) => [model.creator.slug, model.creator])).values(),
).sort((a, b) => a.name.localeCompare(b.name))

export const CREATOR_COLORS: Record<string, string> = Object.fromEntries(
  CREATORS.map((creator) => [creator.slug, creator.color]),
)

export const OPEN_MODELS = MODELS.filter((model) => model.isOpenWeights)
export const HUMAN_RATED_MODELS = MODELS.filter((model) => model.arena)

export function getModel(slug: string | undefined): Model | undefined {
  return slug ? MODEL_BY_SLUG[slug] : undefined
}

export function providersFor(model: Model) {
  return [...(model.providers ?? [])].sort((a, b) => b.speed - a.speed)
}

export function providerSpread(model: Model): number | null {
  if (!model.providers || model.providers.length < 2) return null
  const speeds = model.providers.map((provider) => provider.speed).filter(Number.isFinite)
  if (speeds.length < 2) return null
  return Math.max(...speeds) / Math.min(...speeds)
}

export function providerCosts(model: Model) {
  if (!model.providers) return []
  return model.providers
    .filter((provider) => provider.costPerTask > 0)
    .sort((a, b) => a.costPerTask - b.costPerTask)
}

export function sourceCount(): number {
  return SNAPSHOT.sources.length
}

export function modelsWithMetric(
  path: 'cyber' | 'spatial' | 'design' | 'arena' | 'providers',
): Model[] {
  switch (path) {
    case 'cyber':
      return MODELS.filter((model) => model.scores.cyberIndex != null)
    case 'spatial':
      return MODELS.filter((model) => model.scores.aa3dElo != null)
    case 'design':
      return MODELS.filter((model) =>
        Object.values(model.scores.designArena).some((value) => value != null),
      )
    case 'arena':
      return MODELS.filter((model) => model.arena != null)
    case 'providers':
      return MODELS.filter((model) => (model.providers?.length ?? 0) > 0)
  }
}
