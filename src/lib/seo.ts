import type { Route } from './hooks'

const BASE = 'https://signal-leaderboard.vercel.app'

export interface SeoModel {
  name: string
  creator: string
}

export interface SeoEntry {
  title: string
  description: string
  path: string
}

const STATIC_SEO: Record<Exclude<Route['name'], 'model'>, SeoEntry> = {
  leaderboard: {
    title: 'Signal — a leaderboard that shows its work',
    description:
      'Rank 260 AI model configurations with a tunable lens across 15 dimensions, 168 signals, 581 Atlas evaluations, human preference, speed, and linear cost. Every Signal score shows its formula, sources, and gaps.',
    path: '/',
  },
  live: {
    title: 'Benchmark Atlas — Signal',
    description:
      'Explore live AI rankings across 581 benchmarks and 776 models via the official MyPriors API: multi-field standings, linear Pareto frontiers, rank history, and reverse weight fitting.',
    path: '/atlas',
  },
  lens: {
    title: 'Lens & benchmarks — Signal',
    description:
      'Build a custom AI model lens with benchmark weights, private-only evidence, human preference, speed and cost. See how the ranking changes as you tune it.',
    path: '/lens',
  },
  compare: {
    title: 'Compare AI models — Signal',
    description:
      'Compare AI models side by side on capability, human preference, speed, cost and context, with transparent head-to-head evidence.',
    path: '/compare',
  },
  harnesses: {
    title: 'Coding harnesses & subscriptions — Signal',
    description:
      'Compare coding harnesses and subscription value for AI models, including token quotas, task time and monthly cost.',
    path: '/harnesses',
  },
  method: {
    title: 'Method & limitations — Signal',
    description:
      'How Signal scores AI models: cohort percentiles, dimension weights, coverage penalties, private benchmark evidence and known limitations.',
    path: '/method',
  },
  data: {
    title: 'Data & sources — Signal',
    description:
      'Download the Signal AI model dataset and inspect benchmark sources, provenance, coverage and the current snapshot.',
    path: '/data',
  },
}

export function seoForRoute(route: Route, model?: SeoModel): SeoEntry {
  if (route.name === 'model') {
    const name = model?.name ?? 'Model'
    const by = model?.creator ? ` by ${model.creator}` : ''
    return {
      title: `${name}${by} — Signal`,
      description: `${name}${by} on Signal: benchmark evidence, human preference, speed, cost and context, with every score explained.`,
      path: `/model/${encodeURIComponent(route.slug)}`,
    }
  }
  return STATIC_SEO[route.name]
}

function setMeta(attribute: 'name' | 'property', key: string, value: string) {
  const element = document.head.querySelector(`meta[${attribute}="${key}"]`)
  if (element) element.setAttribute('content', value)
}

/**
 * Keep the document head in sync with the current path. The static route
 * shells written at build time carry the same values for crawlers that do not
 * execute JavaScript; this keeps client-side navigation equally correct.
 */
export function applyRouteSeo(route: Route, model?: SeoModel) {
  const entry = seoForRoute(route, model)
  const canonical = `${BASE}${entry.path}`

  document.title = entry.title
  setMeta('name', 'description', entry.description)
  setMeta('property', 'og:title', entry.title)
  setMeta('property', 'og:description', entry.description)
  setMeta('property', 'og:url', canonical)
  setMeta('name', 'twitter:title', entry.title)
  setMeta('name', 'twitter:description', entry.description)

  const canonicalLink = document.head.querySelector('link[rel="canonical"]')
  if (canonicalLink) canonicalLink.setAttribute('href', canonical)

  let script = document.getElementById('signal-page-jsonld') as HTMLScriptElement | null
  if (!script) {
    script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = 'signal-page-jsonld'
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: entry.title,
    description: entry.description,
    url: canonical,
    inLanguage: 'en',
    isPartOf: { '@id': `${BASE}/#website` },
    about: { '@id': `${BASE}/#person` },
  })
}
