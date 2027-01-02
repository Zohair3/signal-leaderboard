import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const dist = path.join(root, 'dist')
const templatePath = path.join(dist, 'index.html')
if (!fs.existsSync(templatePath)) {
  throw new Error('dist/index.html is missing. Run vite build first.')
}

const template = fs.readFileSync(templatePath, 'utf8')
const models = JSON.parse(fs.readFileSync(path.join(root, 'src/data/models.json'), 'utf8'))
const BASE = 'https://signal-leaderboard.vercel.app'
const TODAY = new Date().toISOString().slice(0, 10)

const STATIC_ROUTES = [
  {
    path: '/atlas',
    file: 'atlas.html',
    label: 'Benchmark Atlas',
    title: 'Benchmark Atlas — Signal',
    description:
      'Explore live AI rankings across 581 benchmarks and 776 models via the official MyPriors API: multi-field standings, linear Pareto frontiers, rank history, and reverse weight fitting.',
  },
  {
    path: '/lens',
    file: 'lens.html',
    label: 'Lens & benchmarks',
    title: 'Lens & benchmarks — Signal',
    description:
      'Build a custom AI model lens with benchmark weights, private-only evidence, human preference, speed and cost. See how the ranking changes as you tune it.',
  },
  {
    path: '/compare',
    file: 'compare.html',
    label: 'Compare models',
    title: 'Compare AI models — Signal',
    description:
      'Compare AI models side by side on capability, human preference, speed, cost and context, with transparent head-to-head evidence.',
  },
  {
    path: '/harnesses',
    file: 'harnesses.html',
    label: 'Coding harnesses & subscriptions',
    title: 'Coding harnesses & subscriptions — Signal',
    description:
      'Compare coding harnesses and subscription value for AI models, including token quotas, task time and monthly cost.',
  },
  {
    path: '/method',
    file: 'method.html',
    label: 'Method & limitations',
    title: 'Method & limitations — Signal',
    description:
      'How Signal scores AI models: cohort percentiles, dimension weights, coverage penalties, private benchmark evidence and known limitations.',
  },
  {
    path: '/data',
    file: 'data.html',
    label: 'Data & sources',
    title: 'Data & sources — Signal',
    description:
      'Download the Signal AI model dataset and inspect benchmark sources, provenance, coverage and the current snapshot.',
  },
]

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function replaceMeta(html, attribute, key, value) {
  const pattern = new RegExp(`<meta\\s+${attribute}="${key}"[\\s\\S]*?\\/>`)
  if (!pattern.test(html)) throw new Error(`Missing meta ${attribute}=${key}`)
  return html.replace(
    pattern,
    `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`,
  )
}

function buildPage({ title, description, routePath, label }) {
  const canonical = `${BASE}${routePath}`
  let html = template
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${canonical}" />`,
  )
  html = replaceMeta(html, 'name', 'description', description)
  html = replaceMeta(html, 'property', 'og:title', title)
  html = replaceMeta(html, 'property', 'og:description', description)
  html = replaceMeta(html, 'property', 'og:url', canonical)
  html = replaceMeta(html, 'name', 'twitter:title', title)
  html = replaceMeta(html, 'name', 'twitter:description', description)
  html = replaceMeta(html, 'property', 'og:image:alt', title)
  html = replaceMeta(html, 'name', 'twitter:image:alt', title)

  const pageJsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url: canonical,
    inLanguage: 'en',
    isPartOf: { '@id': `${BASE}/#website` },
    about: { '@id': `${BASE}/#person` },
  })
  html = html.replace(
    '</head>',
    `    <script type="application/ld+json">${pageJsonLd}</script>\n  </head>`,
  )

  const nav = STATIC_ROUTES.map(
    (route) => `<a href="${route.path}">${escapeHtml(route.label)}</a>`,
  ).join(' · ')
  const noscript = `<noscript><main style="max-width:72ch;margin:8vh auto;padding:0 24px;font-family:system-ui,sans-serif;line-height:1.6"><h1>${escapeHtml(
    label,
  )}</h1><p>${escapeHtml(
    description,
  )}</p><p><a href="${routePath}">Open the interactive page</a></p><nav>${nav}</nav></main></noscript>`
  if (/<noscript>[\s\S]*?<\/noscript>/.test(html)) {
    html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, noscript)
  } else {
    html = html.replace('<div id="root"></div>', `<div id="root"></div>\n${noscript}`)
  }

  return { html, canonical }
}

for (const route of STATIC_ROUTES) {
  const { html } = buildPage({
    title: route.title,
    description: route.description,
    routePath: route.path,
    label: route.label,
  })
  fs.writeFileSync(path.join(dist, route.file), html, 'utf8')
}

for (const model of models) {
  const title = `${model.name} by ${model.creator.name} — Signal`
  const description = `${model.name} by ${model.creator.name} on Signal: benchmark evidence, human preference, speed, cost and context, with every score explained.`
  const routePath = `/model/${model.slug}`
  const { html } = buildPage({
    title,
    description,
    routePath,
    label: model.name,
  })
  const output = path.join(dist, 'model', `${model.slug}.html`)
  fs.mkdirSync(path.dirname(output), { recursive: true })
  fs.writeFileSync(output, html, 'utf8')
}

const sitemapEntries = [
  { loc: '/', changefreq: 'weekly', priority: '1.0' },
  ...STATIC_ROUTES.map((route) => ({
    loc: route.path,
    changefreq: route.path === '/lens' ? 'weekly' : 'monthly',
    priority: route.path === '/lens' ? '0.9' : '0.7',
  })),
  ...models.map((model) => ({
    loc: `/model/${model.slug}`,
    changefreq: 'monthly',
    priority: '0.6',
  })),
]
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (entry) => `  <url>
    <loc>${BASE}${entry.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap, 'utf8')

const rewrites = [
  ...STATIC_ROUTES.map((route) => ({
    source: route.path,
    destination: `/${route.file}`,
  })),
  {
    source: '/live',
    destination: '/atlas.html',
  },
  ...models.map((model) => ({
    source: `/model/${model.slug}`,
    destination: `/model/${model.slug}.html`,
  })),
  {
    source:
      '/((?!assets/|favicon\\.svg|favicon-32x32\\.png|apple-touch-icon\\.png|og-cover\\.png|og-signal-v3\\.png|robots\\.txt|sitemap\\.xml|site\\.webmanifest|vercel\\.json|.*\\.html$).*)',
    destination: '/index.html',
  },
]
const headers = [
  {
    source: '/og-signal-v3.png',
    headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
  },
  {
    source: '/((?!assets/|.*\\.(?:js|css|woff2|png|svg|ico|xml|webmanifest)$).*)',
    headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
  },
]
const vercelConfig = `${JSON.stringify(
  {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    trailingSlash: false,
    headers,
    rewrites,
  },
  null,
  2,
)}\n`
fs.writeFileSync(path.join(dist, 'vercel.json'), vercelConfig, 'utf8')
fs.writeFileSync(path.join(root, 'vercel.json'), vercelConfig, 'utf8')

console.log(
  `SEO shells: ${STATIC_ROUTES.length} routes + ${models.length} models; sitemap: ${sitemapEntries.length} URLs.`,
)
