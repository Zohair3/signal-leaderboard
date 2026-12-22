# Architecture

Signal is a static, client-rendered React application. Benchmark data, model records and provenance live in versioned JSON; scoring runs in the browser from that snapshot; SEO shells and rewrite rules are generated at build time.

## Stack

| Layer | Implementation |
|---|---|
| UI runtime | React 19 (`src/main.tsx`, `src/App.tsx`) |
| Language | TypeScript 7, strict config in `tsconfig.app.json` |
| Build tool | Vite 8 with Rolldown code splitting (`react` and `vendor` chunks) |
| Styling | CSS custom properties in `src/index.css` and `src/redesign.css`; Tailwind CSS 4 through `@tailwindcss/vite` |
| Icons and fonts | `lucide-react`; Fontsource packages for Archivo, Instrument Serif and IBM Plex Mono |
| Analytics | `@vercel/analytics` and `@vercel/speed-insights` mounted in `src/main.tsx` |
| Linting | oxlint (`npm run lint`) |
| Data validation | `scripts/validate-data.mjs` (`npm run validate`) |
| Hosting | Vercel static output with root rewrites |

## Runtime flow

1. `src/main.tsx` mounts `App` inside `ToastProvider` and imports the two stylesheets.
2. `App` reads the route from the current path (legacy `#/...` URLs are rewritten to real paths) using `useHashRoute` in `src/lib/hooks.ts`.
3. The active lens profile is loaded from `localStorage` and validated by `isProfile`; saved profiles from older versions are migrated by `normalizeLensShares`.
4. `computeScores(MODELS, profile)` recalculates every model's score, rank, dimension receipts, coverage and confidence for the active lens.
5. Route components render the selected page:
   - `src/pages/Leaderboard.tsx`
   - `src/pages/Lens.tsx`
   - `src/pages/Compare.tsx`
   - `src/pages/Harnesses.tsx`
   - `src/pages/Method.tsx`
   - `src/pages/Data.tsx`
   - `src/pages/ModelPage.tsx`

Initial visits on `/` open the lens gate (`src/components/LensGate.tsx`). After choosing a lens or skipping, the choice is persisted locally.

## Routes

| Path | Route object | Notes |
|---|---|---|
| `/` | `{ name: 'leaderboard' }` | Lens-first board |
| `/lens` | `{ name: 'lens', mode? }` | `?mode=benchmarks` opens direct benchmark mix |
| `/compare` | `{ name: 'compare', slugs }` | `?models=slug1,slug2` supports up to four models |
| `/model/:slug` | `{ name: 'model', slug }` | Individual model receipt |
| `/harnesses` | `{ name: 'harnesses' }` | Coding harness plans and stack results |
| `/method` | `{ name: 'method', section? }` | `?section=` focuses a method section |
| `/data` | `{ name: 'data', query? }` | `?q=` filters the catalogue |

`routeHref` and `navigate` in `src/lib/hooks.ts` keep links as real paths. Legacy `#/...` links are replaced with the matching path on load.

## Data layer

### Snapshot files

- `src/data/models.json`: 154 model configurations. Each record carries identity, creator, release date, license, context window, reasoning flag, modalities, `intelligenceIndex`, benchmark scores under `scores`, cost, tokens, latency, speed, arena data, providers, capabilities and per-field source dates.
- `src/data/snapshot.json`: build timestamp, cohort counts, coverage counts and the 26 source records (name, URL, snapshot date, license or terms).

`src/lib/models.ts` parses the JSON and exports `MODELS`, `SNAPSHOT`, `MODEL_BY_SLUG`, `CREATORS`, `OPEN_MODELS`, `HUMAN_RATED_MODELS` and helpers for providers, provider spread, provider cost, source count and metric coverage.

### Metric definitions

`src/lib/benchmarks.ts` is the benchmark catalogue:

- `METRICS` defines every signal: dimension, label, description, value path, kind, source, unit direction, sample, weight, tier, release label, caveat and optional `derive` function.
- `DIMENSIONS` groups metrics into 15 scoring dimensions.
- `PROVENANCE` and `BENCHMARK_TIERS` describe evidence type and signal hierarchy.
- `getMetricValue` resolves simple paths, nested paths and derived proxies.
- Modeled proxies (ARC-AGI-2, SWE-bench Verified, LiveCodeBench, OSWorld, BFCL v3, SimpleQA, AIME 2026, FACTS Grounding, IFEval) are computed from other snapshot fields and labelled as modeled.
- `isPrivateMetric` classifies controlled or independent held-out suites, provider telemetry and modeled proxies for private-only scoring.

`src/lib/types.ts` defines the TypeScript shape of a model record, score fields, cost, telemetry, arena and source metadata.

### Scoring engine

`src/lib/scoring.ts` contains the scoring pipeline:

1. For each metric, gather all non-null values in the cohort and compute a 0-100 midrank percentile, oriented by `metric.better` (`higher` or `lower`).
2. Inside each dimension, combine available metric percentiles using effective metric weights. Direct benchmark-mix shares override metric weights; style metrics can also use voice weights from the profile.
3. Combine dimension scores using profile dimension weights. Dimensions with no available evidence are dropped and remaining weights are redistributed.
4. Compute coverage as available dimension weight divided by total active dimension weight.
5. Apply the coverage penalty: `rawScore * (coveragePenalty / 100) * (1 - coverage)`, clamped at zero.
6. Rank models with coverage of at least 25%. Confidence bands are strong at 85%+, good at 65%+, thin at 45%+ and sparse below that.
7. `simulateRankStability` provides seeded rank-band estimates for the stability chart.

`src/lib/profiles.ts` defines voice options, presets, weight maps, share validation, normalization and migration. Every lens level must total 100% before the benchmark mix or category split is accepted.

### Other domain modules

- `src/lib/operations.ts`: task clock assumptions, token usage, provider time spread and task cost.
- `src/lib/harnesses.ts`: subscription plans, API access, effective task cost, included API value, break-even volume, fit notes and published coding-agent stack results.
- `src/lib/format.ts`: display formatting helpers.
- `src/lib/seo.ts`: client-side route titles and metadata.
- `src/lib/analytics.ts`: Vercel analytics wrapper.
- `src/lib/toast.ts`: toast context and API.
- `src/lib/hooks.ts`: route handling, persisted state and scroll reveal.

## UI components

- `src/components/charts.tsx`: SVG/CSS chart suite (volume field, ternary map, cost/time performance, human gap, rank stability, provider lottery, radar and agreement matrix).
- `src/components/ProfileStudio.tsx`: guided, manual and benchmark-mix lens editor.
- `src/components/LensGate.tsx`: first-visit three-step introduction.
- `src/components/CommandPalette.tsx`: `Ctrl/Cmd+K` navigation and actions.
- `src/components/ModelCombobox.tsx`: searchable model picker.
- `src/components/Atmosphere.tsx`, `motion.tsx`, `SignalWave.tsx`: pointer atmosphere, reveal motion and hero trace.
- `src/components/ui.tsx`, `Brand.tsx`, `Header.tsx`, `Footer.tsx`, `Marquee.tsx`, `Toast.tsx`: shared shell and UI primitives.

Style tokens and layout rules are documented in [DESIGN.md](DESIGN.md).

## Build and SEO pipeline

`npm run build` runs three commands in sequence:

1. `tsc -b` type-checks the app and node configs.
2. `vite build` writes the bundled app to `dist/`.
3. `node scripts/postbuild-seo.mjs` creates static output from `dist/index.html`:
   - Shells for `/lens`, `/compare`, `/harnesses`, `/method`, `/data`
   - One shell per model at `/model/:slug`
   - `dist/sitemap.xml` with 160 URLs
   - `dist/vercel.json` and root `vercel.json` with static route rewrites, every model rewrite and SPA fallback

The root `vercel.json` is generated. Do not hand-edit it; update model data and run the build. CI verifies that `vercel.json` is already in sync.

`scripts/validate-data.mjs` checks:

- Model slug and id uniqueness, required fields and numeric/null score values
- Snapshot counts and coverage against `models.json`
- Source metadata completeness and uniqueness
- Absence of retired `vendingBench2` fields and the retired Vending-Bench source
- Presence of every model rewrite and static route rewrite in `vercel.json`

## Deployment

Production URL: <https://signal-leaderboard.vercel.app/>

- Build command: `npm run build`
- Output directory: `dist`
- Root config: `vercel.json` (generated by the build, committed to git)
- No build secrets or environment variables are required.
- Vercel Analytics and Speed Insights are included in the bundle and only report on Vercel.

## Invariants for future changes

- Keep `src/data/models.json` and `src/data/snapshot.json` counts consistent.
- Keep new benchmark fields typed in `src/lib/types.ts` and wired into `METRICS` and the relevant dimension.
- Update coverage caveats and data-page source notes with the data.
- Never mix composite index versions or fill missing efforts from a base model row.
- Run `npm run validate`, `npm run lint` and `npm run build` before opening a PR.
