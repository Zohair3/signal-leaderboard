# Signal

**A leaderboard that shows its work.**

[![Live site](https://img.shields.io/badge/live-signal--leaderboard.vercel.app-2F6F5E?style=flat-square)](https://signal-leaderboard.vercel.app/)
[![CI](https://github.com/Zohair3/signal-leaderboard/actions/workflows/ci.yml/badge.svg)](https://github.com/Zohair3/signal-leaderboard/actions/workflows/ci.yml)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/license-MIT-2F6F5E?style=flat-square)](LICENSE)

Signal is an independent, tunable AI model leaderboard. It combines benchmark capability, human preference (LMArena and DesignArena), provider economics, task time and model specs into one transparent score. Every ranking exposes its weights, inputs, coverage and missing data.

**Live site:** [signal-leaderboard.vercel.app](https://signal-leaderboard.vercel.app/)

![Signal leaderboard](docs/assets/leaderboard.png)

## Why Signal

- **The lens is yours.** Choose a preset, tune category and dimension weights, or set a direct benchmark mix. The board re-ranks around your priorities instead of presenting one hidden composite as the answer.
- **Every score has a receipt.** Raw value, percentile, dimension weight, contribution, coverage and source are visible from the leaderboard through to each model page.
- **Missing is not zero.** Unpublished rows stay unrated. Measured zeroes are kept, missing values are never imputed, and coverage shortfalls lower the score through an explicit penalty.
- **Human preference is separate from correctness.** LMArena and DesignArena are shown as human-vote evidence, with their own caveats and boards.
- **The snapshot has a date.** Benchmark values, source dates and coverage counts are recorded in the repository and on the Data page.

## Snapshot at a glance

Current snapshot: **22 December 2026** (`2026-12-22T12:00:00.000Z`)

| Area | Current coverage |
|---|---:|
| Model configurations | 154 |
| Creators | 27 |
| Open-weight configurations | 39 |
| Scoring dimensions | 15 |
| Catalogued signals | 92 (85 scored, 7 display-only) |
| Modeled proxies | 9 |
| Sources | 26 |
| LMArena matches | 39 |
| DesignArena configurations | 55 (6 boards) |
| Provider configurations | 4 (58 endpoints) |
| Fresh AA Intelligence Index v5.1 rows | 103 of 154 |

Highlights of the 22 December refresh:

- **20 new configurations:** Claude Opus 5.6 (five efforts), Claude Sonnet 5.6 (five efforts), Gemini Helium (five efforts from Xhigh to Minimal), Kimi K3.2 Flash, Muse Glimmer 1.5 Xhigh, SubQ Savant 1.5 and Muse Ember 1.1 Xhigh/High.
- **Gap fills:** Ling 3.2 Flash now has a fresh AA index (29.5). Refreshed AA rows add HealthBench, MKA, GDPval, FrontierPhysics, ATLAS-Finance-AA, MMMU-Pro, cyber and VIALS values. 103 of 154 rows have a fresh AA v5.1 index.
- **External refresh:** LMArena snapshot 20 December (39 matches; Gemini Helium and Mistral 5 Flash/Nano added, Muse Ember 1.0 rename). DesignArena read 22 December (55 configurations; Gemini Helium and Muse Glimmer 1.5 added, Claude Opus 5.6 and Sonnet 5.6 on Game Dev only). LiveBench 20261216 table refreshed with Claude Opus 5.6, Claude Sonnet 5.6 and Gemini Helium (45 models). GDPx public list has 14 rows, 13 in the cohort; Claude Opus 5.6 leads at 33.7.
- **Cleared or excluded:** DeepSeek V4.1 Flash 1017 left the GDPx public list and its old value is cleared. Excluded from this cohort: GPT-6.3 Astra (Default System Prompt) special variant, invite-only GPT-Ada, unbenchmarked Seed 2.2 Turbo and INTELLECT-4, voice/video GPT-Live-1.2 and security-focused GPT-6.2 Cyber.
- **Unchanged on recheck:** FrontierMemory, RWE-bench, MCP Atlas, CrossSearch, LisanBench, GameFeel, PromptArmor FrontierBreach and Ramp SWE-Bench v2 keep their prior snapshots.

Authoritative snapshot metadata lives in [`src/data/snapshot.json`](src/data/snapshot.json). Rules and caveats are in [`docs/DATA.md`](docs/DATA.md).

## Features

- **Guided opening stage and live podium.** The home screen pairs the product thesis and snapshot KPIs with a live Top-3 podium (`ScoreDial`, Gold/Silver/Bronze ranks, live pillar split, preset switcher, and Private-only toggle).
- **Feature guidance strip.** Four interactive cards direct visitors into Custom Lens Studio, Direct Benchmark Mix, Private Benchmarks Only, and Compare & Harnesses before the full cohort table.
- **Tunable lens studio.** Category weights, dimension weights and direct benchmark shares must each total 100%; invalid totals pause scoring rather than being silently redistributed.
- **Private benchmarks only mode.** Scores controlled or independent held-out suites, provider telemetry and modeled proxies, then drops dimensions without private evidence and renormalises the rest.
- **Leaderboard and model receipts.** Sortable table, coverage and confidence labels, alternate boards, model pages with radar, contribution breakdown, provenance and availability details.
- **Compare.** Head-to-head comparison for up to four models across practicalities, score anatomy and benchmarks.
- **Charts.** Lens-driven volume field, smart/cheap/fast ternary map, cost/performance, time/performance, human gap, rank stability, provider spread and radar fingerprints.
- **Harnesses and subscriptions.** Coding-agent plans, access paths, effective task cost, included API value, break-even volume and published agent-stack results.
- **Method and Data pages.** Full scoring explanation, formula, provenance cards, source catalogue, coverage matrix, benchmark agreement and CSV/JSON downloads.
- **Accessible and responsive.** Keyboard-safe dialogs, command palette, reduced-motion support, light/dark themes and layouts tested down to narrow mobile widths.

## Tech stack

| Layer | Choice |
|---|---|
| UI | React 19 |
| Language | TypeScript 7 |
| Build | Vite 8 (Rolldown) |
| Styling | Modular CSS design system (`src/styles/*`) with Obsidian Precision (dark default) and Swiss Paper & Cobalt (light) themes |
| Icons | `lucide-react` |
| Fonts | Fontsource: Manrope Variable, JetBrains Mono Variable (`tabular-nums`) |
| Analytics | Vercel Web Analytics and Speed Insights |
| Lint | oxlint |
| Tests / checks | Node data validation script, TypeScript build and CI workflow |
| Hosting | Vercel static deployment with generated route shells and rewrites |

## Quick start

Requires Node.js 22.12 or newer and npm.

```bash
npm ci
npm run dev
```

Production build and local preview:

```bash
npm run build
npm run preview
```

Quality checks:

```bash
npm run lint
npm run validate
npm run build
```

`npm run build` runs TypeScript, builds the app, generates the SEO route shells, sitemap, `dist/vercel.json` and the root `vercel.json` rewrites.

## Routes

| Route | Purpose |
|---|---|
| `/` | Lens-first leaderboard |
| `/lens` | Lens editor and benchmark weights |
| `/compare` | Head-to-head model comparison |
| `/harnesses` | Coding-agent plans and published stacks |
| `/method` | Scoring method and limitations |
| `/data` | Data catalogue, sources and downloads |
| `/model/:slug` | Individual model receipt and provenance |

## Project structure

```text
.
├─ .github/                  CI, issue templates, PR template, Dependabot
├─ docs/
│  ├─ ARCHITECTURE.md        Stack, modules, scoring flow, build and deployment
│  ├─ DATA.md                Snapshot, sources, coverage and data rules
│  ├─ DESIGN.md              Visual system and interaction design
│  ├─ PRODUCT.md             Product promise, principles and constraints
│  ├─ assets/                Current screenshot
│  └─ archive/               Historical design handoff and visuals
├─ public/                   Static assets and manifest
├─ scripts/
│  ├─ postbuild-seo.mjs      Route shells, sitemap and rewrite config
│  ├─ validate-data.mjs      Data, snapshot and rewrite invariants
│  └─ build-data.cjs         Historical reference builder
├─ src/
│  ├─ components/            UI, charts, profile studio, command palette
│  ├─ data/                  Current snapshot: models.json, snapshot.json
│  ├─ lib/                   Benchmarks, scoring, profiles, harnesses, SEO
│  └─ pages/                 Leaderboard, Lens, Compare, Harnesses, Method, Data, Model
├─ CHANGELOG.md
├─ CONTRIBUTING.md
├─ SECURITY.md
└─ package.json
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the module map and data flow.

## Data and provenance

The committed snapshot in `src/data/models.json` and `src/data/snapshot.json` is the source of truth for the app. Metric definitions, weights, provenance labels, modeled proxies and caveats live in `src/lib/benchmarks.ts`; TypeScript types live in `src/lib/types.ts`.

The 26 sources include Artificial Analysis evaluations, BenchFlow FrontierPhysics, Handshake AI ATLAS-Finance-AA, AA-CalendarBench, GDPx (SemiAnalysis), LMArena, DesignArena, LiveBench 2.0, FrontierMemory v1.1, Xplore RWE-bench, Scale Labs MCP Atlas and LisanBench. Exact source URLs, dates and licenses are recorded in `src/data/snapshot.json` and rendered on the Data page.

Data rules:

1. Match model efforts exactly; a base-name row does not fill a missing effort.
2. Never invent values or carry values across index versions.
3. Missing is not zero; measured zeroes stay zero.
4. Keep partial coverage visible. AA retired earlier models from Intelligence Index v5.1, so 51 rows carry no AA index and stay unrated on that metric.
5. Retired benchmarks are removed from data, metrics and source cards.

See [`docs/DATA.md`](docs/DATA.md) for the full catalogue, current coverage and refresh checklist.

## Development workflow

All changes to `main` go through pull requests and commits. Direct pushes to `main` are disabled once branch protection is enabled.

1. Create a branch: `git switch -c feat/short-name`, `data/...`, `fix/...`, `docs/...` or `chore/...`.
2. Make focused commits with clear messages.
3. Run `npm run lint`, `npm run validate` and `npm run build`.
4. Open a pull request using the repository template.
5. Merge only after CI is green and the change has been reviewed.

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for setup, data contribution rules and review expectations.

## Deployment

Production runs on Vercel at [signal-leaderboard.vercel.app](https://signal-leaderboard.vercel.app/).

- Build command: `npm run build`
- Output directory: `dist`
- Root `vercel.json` is generated by `scripts/postbuild-seo.mjs` and committed; CI verifies it stays in sync with the model cohort.
- No environment variables are required for builds. Vercel Web Analytics and Speed Insights activate on Vercel.

## Changelog and license

Release and snapshot history is in [`CHANGELOG.md`](CHANGELOG.md).

Code and documentation are licensed under the [MIT License](LICENSE). Third-party benchmark data and model names remain subject to their respective source terms; see `src/data/snapshot.json`.

## Disclaimer

Signal is an independent analysis project. It is not affiliated with, endorsed by or produced by Artificial Analysis, LMArena, DesignArena, SemiAnalysis or any model provider. Rankings are cohort-relative and depend on the selected lens, snapshot date and available evidence.
