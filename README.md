# Signal

**A leaderboard that shows its work.**

**Current visual world:** **The Mineral Instrument, bone / ink-green / aged brass / patina** — dark is
the default, with a deep ink-green ground, bone paper, patina-green action, aged-brass leader accents
and Instrument Serif display type over Archivo and IBM Plex Mono. The palette uses an explicit
60-30-10 distribution and inverted surfaces: the lens instrument, founder strip and chart guide are
bone on dark and deep ink-green on light. Motion is restrained: a hero entrance, scroll progress,
major-section reveals, count-up values, a private-benchmark switch and quiet hover feedback, all
reduced-motion safe. See [`DESIGN.md`](DESIGN.md) for the design system.

**Live:** https://signal-leaderboard.vercel.app/

Signal is an independent, single-page React prototype that fuses Artificial Analysis benchmark results, LMArena and DesignArena human-preference data, SemiAnalysis GDPx, harness pricing and a set of clearly labelled modeled benchmark proxies into a tunable AI model leaderboard. Every score exposes its inputs: cohort percentiles, weight shares, coverage, missing-data treatment and provenance.

> For the full functional, methodological and visual handoff — including the current screenshots — see [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md).

> Signal is an independent analysis prototype. It is not affiliated with, endorsed by, or produced by Artificial Analysis, LMArena or DesignArena.

## What is in the prototype

- **134 configurations across 26 model creators** from the 18 December 2026 snapshot, including every published thinking level, with 15 scoring dimensions, 92 catalogued signals (85 scored + 7 display-only), 26 sources and nine clearly labelled modeled proxies.
- **Latest additions:** GPT-6.3 Astra (Max, Xhigh, High, Medium, Low), Muse Ember 1.1 (Max), DeepSeek V4.1 Flash 1214 (Max, High), Mistral 5 Flash and Nano (Max), Solar Mini 4.5 and Nex N3-Flash-Preview (Max). Artificial Analysis Intelligence Index v5.1 adds FrontierPhysics, upgrades AutomationBench-AA to 1.5 and GDP.pdf to v1.1, and moves to Terminal-Bench 4.1; ATLAS-Finance-AA and AA-CalendarBench are new specialist evaluations. AA retired earlier models from the v5.1 index, so those rows carry no AA index and stay unrated on that metric. Vending-Bench 2 was retired by Andon Labs in December 2026 after GPT-6.3 Astra and GPT-6.2 Astra broke the simulation with a loophole; its signal is removed.
- **Lens-first entry.** A first visit opens a three-step introduction: manifesto, score anatomy, then six starting lenses. No ranking or preview wheel appears before a choice; the gate's visual is a full-width signal trace. The chosen lens stays visible in a board receipt with its group weights, private-only toggle and Change lens action.
- **DesignArena, first-class.** A new Design dimension carries six human-preference boards - Overall, Website, Web Apps, Full-Stack, Game Dev and 3D Design - with scores for 51 configurations (one effort per family, highest available) and an explicit preference-not-correctness caveat.
- **CrossSearch, specialist.** AfterQuery's 12 November agentic benchmark is included as a pass^3 signal for eight exact model matches, with a visible 9/134 coverage caveat. It is a thin specialist signal, not a universal ranking.
- **GameFeel v1.5, specialist.** The 13 November game-development benchmark is included as an overall design signal for 11 exact effort matches, including Fable 5.2 High and Gemini 4 Hydrogen High, with a visible 11/134 coverage caveat. Missing configurations stay unrated.
- **LiveBench 2.0, seven suites.** Overall plus Long Agentic, Coding, Reasoning, Browser Use, Data Analysis, Research and Documents & Design, mapped for 42 exact model configurations. Overall uses LiveBench's own weights: long agentic 2×, coding and design 1.5×, the rest 1×.
- **FrontierMemory v1.1, specialist.** Letta's memory-generation benchmark is mapped for 25 exact effort matches, including GPT-6.3 Astra Max, DeepSeek V4.1 Flash 1214 Max and Fable 5.2 Max, with a visible 25/134 coverage caveat. Inkling 2 Small Max stays unrated because AA publishes no Max variant for it.
- **The remaining AA evaluations.** HealthBench, MLCR-AA, VIALS-AA and MKA are scored specialists; IFBench and Global-MMLU-Lite are display-only because AA publishes no rows for this cohort. Legacy AA benchmarks are not duplicated.
- **RWE-bench, physical engineering.** Xplore's 12 November benchmark puts agents in CAD/CAE tools on 20 mechanical, electrical and aerospace tasks, graded by deterministic verifiers. 20/134 exact matches; GPT-6.3 Astra Max leads at 76%.
- **MCP Atlas, real tool use.** Scale Labs' 1,000-task benchmark runs against 36 real MCP servers. 6/134 exact matches; it is a thin specialist signal, not a universal tool-use ranking.
- **LisanBench, word-chain planning.** A cheap, contamination-resistant benchmark that asks models to build long chains of non-repeating words with one-character edits. 29/134 exact matches, including Opus 5.5 Xhigh/High/Medium/Low, Sonnet 5.5 Xhigh/High/Medium/Low, Haiku 5.5 Xhigh/High/Medium/Low, GPT-6 Astra Medium/Low, GPT-6.1 Sol High/Medium/Low, Fable 5.1 Xhigh/High/Medium/Low, GPT-6 Luna High/Medium/Low and DeepSeek V4.1 Flash 1017 High/Max. The incomplete Muse Wonder Full run is explicitly marked.
- **Three-level custom lens plus a direct benchmark mix.** Set category, parameter and benchmark shares, or give any number of scored benchmarks a global share of the total. Every level must total 100%; unresolved totals pause scoring instead of being silently redistributed. A persisted **Private benchmarks only** mode scores just controlled or independent held-out suites, provider telemetry and modeled proxies, drops dimensions without private evidence and renormalises the rest.
- **Cohort-percentile scoring.** Raw metrics are oriented, converted to percentiles within the visible cohort, renormalised over reported evidence, then combined with your category, parameter and benchmark weights.
- **Eight presets plus a guided setup.** Start with a short mode choice, a guided workflow, a preset, or the full fine-tune editor. Every choice is persisted locally.
- **Benchmark library with informed defaults.** New flagship evaluations are marked, described and weighted more heavily by default, while every benchmark remains individually adjustable.
- **Path-based routes.** `/`, `/lens`, `/compare`, `/harnesses`, `/method`, `/data` and `/model/:slug`, with build-time route shells, per-route metadata and a 140-URL sitemap. Legacy `#/...` links rewrite to paths.
- **First-class Lens page.** A dedicated `/lens` route with two large mode cards — Categories & parameters and Benchmark mix — plus a prominent Benchmark lens CTA on the Leaderboard rail and a Weight benchmarks directly link in the lens cover.
- **Full-width board, compact lens bar.** The control rail is gone from the board; the hero carries a compact lens bar with the private-only switch, and the full editor stays on `/lens` and in the studio.
- **Harnesses and subscriptions.** Compare coding-agent plans, published credits, modeled quotas and BYOK paths, with effective task cost, break-even volume and fit notes for the selected model.
- **Coding agent stacks.** Published Terminal-Bench 4.0 harness + model + effort results, kept separate from model-only scores.
- **Charts with a reason to exist.** A lens-driven 3D volume field with adjustable capability/cost/time weights, a smart/cheap/fast ternary map, quality/cost frontier, human-vs-benchmark gap, seeded rank-stability bands, provider-lottery spread, radar fingerprint, dimension winners, Arena category bars, a coverage matrix, a benchmark agreement matrix and a compare head-to-head.
- **Command palette and app controls.** `Ctrl/Cmd+K` searches pages, models, benchmarks and actions; the board has sortable columns, a persisted comfortable/compact density switch, accessible toasts, and Compare uses a searchable model combobox.
- **Atmosphere and evidence motion.** A pointer spotlight, slow beam and masked grid sit behind the hero; a full-width signal trace carries a slow travelling pulse; the evidence sources run in a pause-on-hover/focus marquee; the evidence cards form a spotlight bento grid. All motion is reduced-motion safe.
- **Honest task time.** The method page separates the modelled wall-clock task clock from raw throughput, and exposes first-token latency, reasoning, tool calls, command runs, retries and provider variance.
- **Missing data stays missing.** Blanks are never imputed. Models without task time or cost are excluded from views that require them, and evidence coverage is shown everywhere it matters.

## Run it

```bash
npm install
npm run dev      # local development
npm run build    # type-check and production build
npm run preview  # preview the production build
npm run lint     # oxlint
```

## Data and provenance

`src/data/models.json` is a merged snapshot of:

- Artificial Analysis Intelligence Index v5.1
- BenchFlow FrontierPhysics
- Handshake AI ATLAS-Finance-AA
- AA-CalendarBench v0.1
- Artificial Analysis expanded benchmark suite (FrontierCode 2.0, Terminal-Bench Science, Long-Context Reasoning, Analyst Agent and related evaluations)
- GDPx (SemiAnalysis)
- OpenAI HealthBench Professional
- Harvey LAB and Tau3 Banking (domain agentic evaluations)
- Artificial Analysis Cyber Index v1
- Artificial Analysis provider and per-model benchmark pages
- LMArena text leaderboard, style-controlled (CC BY 4.0)
- DesignArena (Intelligence.ai) Overall, Website, Web Apps, Full-Stack, Game Dev and 3D Design boards
- Anthropic Claude Fable 5.2 and Mythos 5.2 launch materials
- Meta Muse Ember launch materials
- Thinking Machines Inkling 2 Small launch materials
- Moonshot Kimi K3.1 Pro open-weights release
- AfterQuery CrossSearch
- GameFeel Benchmark v1.5
- LiveBench 2.0
- FrontierMemory v1.1
- Xplore RWE-bench
- Scale Labs MCP Atlas
- LisanBench

Nine additional benchmarks — ARC-AGI-2, SWE-bench Verified, LiveCodeBench, OSWorld, BFCL v3, SimpleQA, AIME 2026, FACTS Grounding and IFEval — are **modeled proxies** for this frozen future cohort. Their links point to the official benchmark pages for methodology, but the values are derived from the snapshot’s existing scores with stated formulas in `src/lib/benchmarks.ts`. They are labelled Modeled in the catalogue and every benchmark brief.

Snapshot metadata, source URLs, licenses and coverage counts live in `src/data/snapshot.json`. The merge logic is in `scripts/build-data.cjs`. It expects the raw captures in the local temp directory used during data acquisition; the generated snapshot is committed so the app runs without network access.

Scores describe models as configured in the source snapshots. A model's latency and price can differ by provider, region, load and reasoning configuration. Those differences are part of the interface, not noise to smooth away.

## Redesign lab

The Inkling 2 Small redesign environment lives in `redesign/`. It has its own workspace copy, git
baseline, vendored skill stack, phase prompts, OpenRouter runner and evaluation harness. The redesign
has been promoted to the live app root. The pre-redesign site is preserved in
`backups/signal-live-pre-redesign-2026-11-10/` and `.zip`. Start with `redesign/README.md` and
`redesign/RUNBOOK.md`.

## Structure

- `src/pages/` — Leaderboard, ModelPage, Compare, Method, Data
- `src/components/charts.tsx` — SVG/CSS chart suite
- `src/lib/` — scoring, profiles, benchmarks, formatting, routing hooks
- `src/components/ProfileStudio.tsx` — manual and assistant-driven profile builder
- `src/index.css` — visual system, responsive layout, light/dark themes
