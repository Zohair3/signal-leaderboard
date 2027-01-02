# Design: Signal x MyPriors Live Intelligence Integration

**Date:** 2027-01-02  
**Status:** Proposed (awaiting user approval)  
**Scope:** Project (multi-route live API integration, additive only)

## Intent & Why

Signal currently ships a high-trust, frozen 22 Dec 2026 analytical snapshot (`154` configurations, `92` signals, `15` dimensions, `26` sources). Meanwhile, [mypriors.com](https://mypriors.com) publishes an open, CORS-enabled, no-auth official API (`/api/v1/*` and 37 read tools at `/api/tools/*`) rebuilt roughly every 15 minutes covering `576` benchmarks across `23` fields, `756` models across reasoning efforts, daily historical rankings back to `2026-09-05`, and live subscription subsidy / limit-reset telemetry.

Integrating MyPriors as a live, additive intelligence layer lets Signal preserve 100% of its existing curated leaderboard, custom lens studio, receipts, and methodology while expanding into live multi-field rankings, a 576-benchmark explorer, reverse-fitted ranking weights, Pareto efficiency frontiers, historical trajectories, live subscription subsidies, and cross-page model enrichment.

## Goals, Non-Goals & Anti-Goals

- **Goals:**
  1. Preserve 100% of existing Signal pages, scoring math, lens workbench, snapshot data, and exports untouched.
  2. Consume official `mypriors.com` REST (`/api/v1/*`) and tool (`POST /api/tools/{name}`) endpoints directly from the browser (`Access-Control-Allow-Origin: *`), with zero backend proxy required.
  3. Cache live payloads in `localStorage` + IndexedDB keyed by `/api/v1/status` (`version` hash, 5-min status check TTL) so large catalogs (`benchmarks`, `models`, `subsidies`) fetch once per 15-min Priors publish and render immediately on revisit.
  4. Honor Priors attribution terms by visibly crediting `mypriors.com` and original benchmark publishers on every live surface.
  5. Match Signal's Swiss Paper (light default) and Graphite Precision (dark) design tokens and pass the `ui-craft-qa` visual gate across every new tab and section.
- **Non-Goals:**
  - Replacing Signal's frozen 154-model snapshot or altering existing Signal score formulas.
  - Implementing Clerk authentication, `pri_...` write mutations, or server-side webhook receivers (Signal remains a static Vercel SPA).
- **Anti-Goals:**
  - Breaking or slowing down existing Signal routes if `mypriors.com` is offline or rate-limited (`429`).
  - Adding cramped right sidebars, bloated single-column control stacks, empty grey bars, or neon dark-mode styling.

## Approaches Considered

1. **Hybrid Live Hub (Selected):** Keep all existing Signal pages intact, add a dedicated `/live` multi-tool hub (Field Rankings + Pareto/History, 576-Benchmark Atlas, Rank Fitter, 756-Model Explorer), and enrich `/harnesses`, `/model/:slug`, and `/compare` with additive live Priors panels.
2. **Full Live Data Replacement (Rejected):** Replace `models.json` with `/api/v1/dataset`. Rejected because the user explicitly wants everything in Signal Leaderboard to stay intact.
3. **Isolated Single Route Only (Rejected):** Put everything in `/live` without enriching `/harnesses`, `/model/:slug`, or `/compare`. Rejected because live subsidies, limit resets, and 576-benchmark model cross-checks add high value directly on existing Signal surfaces.

## Architecture & Decisions

### 1. Official API Client & Version-Keyed Cache (`src/lib/priors.ts`)
- Endpoints used:
  - `GET /api/v1/status` (lightweight 365B check, returns `version`, `published`, `benchmarks`, `models`).
  - `GET /api/v1/top` (multi-topic rankings with `topic`, `top`, `sort`, `maxCost`, `open`, `older`).
  - `GET /api/v1/benchmarks` & `GET /api/v1/benchmarks/{id}` (full 576-benchmark catalog + individual benchmark leaderboards with scores, CIs, cost, duration, and publisher source links).
  - `GET /api/v1/models` & `GET /api/v1/models/{id}` (all 756 models + per-model benchmark scores across efforts).
  - `GET /api/v1/subsidies` (live `valuePerDollar` across 21+ subscription plans, active promotions, 90-day early limit resets).
  - `POST /api/tools/{name}` for `pareto_frontier`, `index_history`, `fit_ranking`, `explain_model`, `compare_models`, `where_to_use`, and `find_benchmarks`.
- Cache layer (`src/lib/priors.ts` backed by `src/lib/storage.ts`):
  - Caches responses under `signal:priors:<key>` tagged with `status.version`.
  - Graceful fallback: on network error or `429`, returns stale cached data with a visible status pill (`Cached · <date>`) and manual Retry action.

### 2. New First-Class Route: `/live` (`src/pages/LivePriors.tsx`)
Added to Header navigation (`Live`), `src/lib/hooks.ts`, `src/lib/seo.ts`, and `scripts/postbuild-seo.mjs` (`dist/live.html` + sitemap + `vercel.json`). Uses a compact top header (version/freshness pill, 576 benchmarks / 756 models counters, attribution link, refresh button) and 4 clean segmented workspace tabs with zero right sidebar:

1. **Field Rankings & Frontier:** Multi-topic picker across all 23 Priors domains (`Coding`, `Agentic`, `Finance`, `Legal`, `Medical`, `Science`, `Math`, `Reasoning`, `Vision`, `Long-context`, `Creative`, `Safety`, `Multilingual`, etc.), sort (`Standing`, `API cost`, `Plan cost`, `Speed`), open-weights & max-cost filters, live sortable table with official lab logos, plus switchable **Pareto Frontier** SVG plot (`pareto_frontier` across Cost / Time / Speed / Latency / Tokens) and **Rank History** SVG chart (`index_history`).
2. **576-Benchmark Atlas:** Search + category filter across all 576 benchmarks showing description, category chips, unit, direction, model coverage, and publisher link. Clicking any benchmark expands or opens an inline live leaderboard (`GET /api/v1/benchmarks/{id}`) showing every model's score, CI, task cost, and time.
3. **Rank Fitter (`fit_ranking`):** Pick 3 to 8 models, order them to match your personal preference (move up/down or quick preset), choose focus (`General`, `Capabilities`, `Knowledge`, `Problem-solving`), and run `fit_ranking` to reveal the exact benchmark mix and weights that explain your ordering.
4. **756-Model Explorer:** Search all 756 live Priors models (including models outside Signal's 154-model snapshot), inspect full benchmark scores (`GET /api/v1/models/{id}`), live strengths/weaknesses (`explain_model`), and cheapest subscription/API routes (`where_to_use`).

### 3. Additive Cross-Page Enhancements (Existing Routes Stay 100% Intact)
- **`/harnesses` (`src/pages/Harnesses.tsx`):** Add a **Live Subsidies & Limit Resets** panel sourced from `GET /api/v1/subsidies` showing measured `valuePerDollar` (`$X API value per $1 fee`), active promotions, and 90-day early limit-reset events alongside existing Signal harness tables.
- **`/model/:slug` (`src/pages/ModelPage.tsx`):** Add a **Live Priors Cross-Check** card (lazy-fetched on demand or auto-matched cleanly by normalized model name) showing live Priors standing, outlier strengths/weaknesses (`explain_model`), and `where_to_use` access routes.
- **`/compare` (`src/pages/Compare.tsx`):** Add an optional **Live 576-Benchmark Gap Check** panel (`compare_models`) when the first two compared models match in Priors.
- **`/` (`src/pages/Leaderboard.tsx`):** Keep the opening stage, podium, 154-model board, and 4 feature cards intact; add a clean live status chip/link to `/live` in the stage or guide strip header.

## Verification Plan
- `npm run lint` (0 errors, 0 warnings), `npm run validate`, `npm run build` (including `dist/live.html` SEO shell & updated sitemap).
- Full `ui-craft-qa` browser audit at `1440x900` (Light & Dark modes) and `390x844` mobile across all 4 `/live` tabs plus enriched `/harnesses`, `/model/:slug`, and `/compare`, inspecting every screenshot via `read_file` before PR & Vercel production deploy.
