> **Archive notice:** This is the full product and design handoff as of 18 November 2026. The visual system, code and data have changed since then. For the current snapshot, see [README](../../README.md), [CHANGELOG](../../CHANGELOG.md), [Architecture](../ARCHITECTURE.md) and [Data](../DATA.md). Screenshots referenced below are historical visuals from 10-13 November 2026.

# Signal — Full Project Context & Handoff

**Last updated:** 13 November 2026  
**Product:** Signal — “A leaderboard that shows its work.”  
**Status:** Working React prototype, production build passing, browser-QAed at desktop and mobile widths.  
**Design status:** The live app uses **The Mineral Instrument** (11 November 2026): deep ink-green
ground, bone paper, patina-green action, aged-brass leader accents and Instrument Serif display type
over Archivo and IBM Plex Mono. Dark is the default theme; the light theme is bone paper with deep
ink-green structure. The site has a readable type floor, paper instruments, one deep ink-green
receipt/formula signature per page, six alternate leaderboards, cost/performance + time/performance
charts and a founder section for AI_Luffy (@KlockSmith009). Carbon is marked publicly available in
its availability label, while Muse Wonder Full is subscription-only. The lens instrument, founder strip
and chart guide use deliberate inverted surfaces (bone on dark, deep ink-green on light). Motion is
restrained and reduced-motion safe: scroll progress, one hero entrance, major-section reveals, count-up
values, quick-card tilt and quiet hover feedback. Vercel Web Analytics, Speed Insights, Open
Graph/Twitter metadata, robots, sitemap and JSON-LD are enabled. Routes are path-based (`/lens`,
`/method`, `/model/:slug`, …) with build-time route shells and legacy `#/...` rewrites. A persisted
**Private benchmarks only** mode restricts scoring to controlled or independent held-out suites, provider telemetry
and modeled proxies. See `DESIGN.md` for the current visual system. The product, data and scoring
sections below remain canonical; the original visual-system section is retained as baseline history.
Where the old visual description conflicts with `DESIGN.md`, `DESIGN.md` wins for visuals.

This file is the handoff for future work. It records the product rules, scoring methods, data
semantics, current interactions, chart behaviour, visual system history and known caveats. A redesign
may replace the look, but it must preserve the functionality and meaning described here.

> **Board simplification (11 November 2026):** the Leaderboard control rail and its “Lens & filters”
> toggle were removed. The board is now one full-width column with a compact lens bar in the hero;
> the full editor remains on `/lens` and in the studio. The separate “Score anatomy” column was merged
> into the Signal cell. Historical rail notes later in this file describe the earlier layout.

> **Component layer (12 November 2026):** the site now includes a curated Astryx / Origin UI /
> Aceternity UI / Magic UI layer rebuilt in Signal's own CSS: `Ctrl/Cmd+K` command palette, accessible
> toasts, sortable leaderboard columns with `aria-sort`, persisted comfortable/compact density,
> searchable Compare model combobox, hero spotlight/beam/grid atmosphere, spotlight bento evidence
> grid, evidence-source marquee and a reduced-motion-safe signal trace.
>
> **Lens-first entry and 13 November data refresh:** first visits now open a three-step gate —
> manifesto, score anatomy, then six explicit starting lenses. The gate never shows a preview
> leaderboard; the board is not presented as the ranking until a lens is chosen. The board carries a
> persistent lens receipt. Gemini 4 Hydrogen (12 November, Xhigh) is added from Artificial Analysis
> model-page data. Sourced nulls are filled for Claude Fable 5.2, Muse Ember, Inkling 2 Small and
> other models. AfterQuery CrossSearch is a specialist agentic pass^3 signal with 8/95 coverage;
> missing values stay missing and measured zeroes are retained. The app is checked at 300–390px with
> no hard 320px minimum.

---

## 0. Quick start

```bash
npm install
npm run dev      # Vite dev server, currently http://127.0.0.1:4173/
npm run build    # tsc -b && vite build
npm run preview  # preview production build
npm run lint     # oxlint src
```

The project is **not a git repository** in the current workspace. Changes are uncommitted files on disk.

### Current QA state

- `npm run build` passes.
- `npm run lint` passes with one pre-existing warning:
  - `src/components/Header.tsx:44` - `react(set-state-in-effect)`.
- Browser QA: no console errors, page errors or horizontal overflow at 1440px and 390px.
- Light and dark themes checked.
- Current screenshots are in `visuals/`.

---

## 1. What Signal is

Signal is an independent, tunable AI model leaderboard. It fuses:

- Artificial Analysis model and provider benchmark data,
- LMArena and DesignArena human-preference data,
- SemiAnalysis GDPx,
- published vendor list prices and harness plans,
- a user-defined “lens” of category, parameter and benchmark weights.

Every score exposes its inputs: cohort percentiles, weight shares, evidence coverage, missing-data treatment, task-time assumptions and provenance.

Signal is a prototype and is not affiliated with Artificial Analysis, LMArena, DesignArena, SemiAnalysis or any model/provider vendor.

### Core product promise

> The rank is not fixed. It is a claim about what matters — and the lens is yours.

The interface must always make it possible to answer:

- Why is this model ranked here?
- What evidence contributed?
- What is missing?
- Which assumptions produced the numbers?
- What changes if I value something else?

---

## 2. Non-negotiable product rules

These came from the user’s explicit requirements. A redesign must not remove or weaken them.

1. **Transparency over polish.** Every number needs a formula, source, sample note and provenance class where applicable.
2. **No silent redistribution.** Category, parameter and benchmark percentages must each total 100. Editing one value must not randomly change siblings.
3. **Invalid totals pause scoring.** The board keeps the last valid 100% mix and clearly says scores are paused.
4. **Errors must block progression.** Invalid lens totals disable mode switching, apply actions and close-without-resolution. The user must fix or explicitly discard.
5. **Missing data is never zero.** Unmeasured stays blank/“unmeasured”; it is never entered as zero or borrowed from another model.
6. **No fabricated values.** Do not invent benchmark scores, plan quotas, uptime or prices. Modeled values must be labelled as modeled.
7. **Gap actions are explicit.** A user can choose one row and absorb the remaining percentage with one click. Nothing moves unless the user clicks.
8. **Custom lenses must not be ignored.** Once a user has a saved/custom lens, opening the studio goes to Fine-tune, not back through onboarding.
9. **Guided setup is optional.** “Guide me” is recommended for new users, but presets and manual editing are first-class paths.
10. **Multiple use cases are weighted.** “What do you use AI for?” supports several selected boxes with individual weights.
11. **No blank layout columns.** The sidebar must feel occupied and useful; no empty rail running down the page.
12. **Completion must be obvious.** Manual editing ends with a clear “Use this lens” action; “Start a new lens” is secondary and never looks like the save button.
13. **Charts must be lens-aware.** Capability is computed under the current lens. Chart weights are adjustable and only affect that chart.
14. **3D blocks must be readable.** They need light, shadow, surface shading, texture, larger scale and a visible 0–100 ruler.
15. **Future redesign must preserve the methods.** Visual language can change; formulas, data semantics, caveats, interactions and chart measures must remain.

---

## 3. Current routes and navigation

Hash-based routing in `src/lib/hooks.ts`.

| Route | Hash | Page |
|---|---|---|
| Leaderboard | `/` | `src/pages/Leaderboard.tsx` |
| Lens | `/lens` or `/lens?mode=benchmarks` | `src/pages/Lens.tsx` |
| Compare | `/compare?models=slug,slug,...` | `src/pages/Compare.tsx` |
| Model detail | `/model/:slug` | `src/pages/ModelPage.tsx` |
| Harnesses | `/harnesses` | `src/pages/Harnesses.tsx` |
| Method | `/method?section=...` | `src/pages/Method.tsx` |
| Data | `/data` | `src/pages/Data.tsx` |

Desktop header order: **Leaderboard · Lens · Compare · Harnesses · Method · Data**.

Header also contains:
- Signal brand mark and "MODEL INTELLIGENCE" lockup.
- Snapshot status: **14 Nov 2026** (links to Data).
- Theme toggle (light/dark).
- "LENS STUDIO [profile name]" button (opens the guided/preset modal; the **Lens** nav item opens the dedicated page).
- Mobile menu button under 940px.

The **Lens** route is the dedicated, first-class benchmark-lens home. It has two large mode cards at the top:
- **Categories & parameters** — the hierarchy editor.
- **Benchmark mix** — the direct global benchmark editor.

The compact lens bar in the Leaderboard hero links to **Full lens** and **Benchmark mix**; the latter opens `/lens?mode=benchmarks` directly in the benchmark editor.

Footer contains:
- Brand and tagline.
- Explore links: Leaderboard, Lens & benchmarks, Compare models, Harnesses, Method, Data & sources.
- Evidence source links.
- Snapshot date, model count and source count.
- “Read the limitations” link.

Page titles:
- Leaderboard: "Signal - a leaderboard that shows its work"
- Lens: "Lens & benchmarks - Signal"
- Compare: "Compare models - Signal"
- Model: “{model} — Signal”
- Harnesses: “Coding harnesses & subscriptions — Signal”
- Method: “Method & limitations — Signal”
- Data: “Data & sources — Signal”

---

## 4. Data snapshot

**Snapshot date:** 18 November 2026  
**Built at:** `2026-11-18T12:00:00.000Z`  
**Cohort:** 95 configurations across 35 model families, including every published thinking level  
**Signals:** 88 benchmark/price/spec signals (81 scored metrics + 7 display-only metrics); 4 operating methods are documented separately. Nine of the scored metrics are transparent modeled proxies for this frozen future snapshot.
**Sources:** 22  
**Arena matches:** 22 configurations (one anchor effort per family), 422,843 human votes  
**DesignArena matches:** 26 configurations across 6 human-vote boards  
**Provider endpoints:** 58 across 4 configurations  
**Scoring dimensions:** 15

### 4.1 Sources

1. Artificial Analysis Intelligence Index v5.0 — https://artificialanalysis.ai/leaderboards/models
2. Artificial Analysis expanded benchmark suite — same source
3. GDPx (SemiAnalysis) — https://gdpx.semianalysis.com/
4. Artificial Analysis Cyber Index v1 — https://artificialanalysis.ai/evaluations/artificial-analysis-cyber-index
5. Artificial Analysis provider benchmarks — https://artificialanalysis.ai/leaderboards/providers
6. Terminal-Bench Science — https://www.tbench.ai/
7. OpenAI HealthBench Professional — https://openai.com/index/healthbench/
8. LMArena text leaderboard, style-controlled — https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset (CC BY 4.0)
9. Anthropic Claude Fable 5.2 and Mythos 5.2 — https://www.anthropic.com/claude-fable-and-mythos-5-2
10. Meta Muse Ember — https://research.meta.ai/blog/muse-ember
11. Thinking Machines Inkling 2 Small — https://thinkingmachines.ai/news/inkling-2-small/
12. Moonshot Kimi K3.1 Pro weights — https://huggingface.co/moonshotai/Kimi-K3.1-Pro
13. DesignArena (Intelligence.ai) — https://www.designarena.ai/leaderboard (methodology: https://notes.designarena.ai/methodology)
14. AfterQuery CrossSearch — https://www.afterquery.com/blog/crosssearch
15. GameFeel Benchmark v1.5 — https://kodasdream.github.io/gamefeel-benchmark/
16. LiveBench 2.0 — https://livebench.ai/
17. FrontierMemory v1.1 — https://www.frontiermemory.com/
18. Xplore RWE-bench — https://xplore.ai/rwe-bench
19. Andon Labs Vending-Bench 2 — https://andonlabs.com/evals/vending-bench-2
20. Scale Labs MCP Atlas — https://labs.scale.com/leaderboard/mcp_atlas
21. LisanBench — https://lisanbench.com/

Additional harness sources are listed on the Harnesses page (Anthropic, OpenAI, Cursor, GitHub Copilot, DeepSeek Harness, OpenCode, Cline/Aider/Roo/Continue/Kilo Code, Terminal-Bench stack results).

Nine benchmark names in the catalogue are **modeled proxies** (ARC-AGI-2, SWE-bench Verified, LiveCodeBench, OSWorld, BFCL v3, SimpleQA, AIME 2026, FACTS Grounding, IFEval). Their links point to the official benchmark pages for methodology, but the values are derived from the snapshot’s existing scores. They are not additional primary data sources.

### 4.2 Model cohort

The catalog carries **95 configurations across 35 model families**. Every published thinking level is a separate row — Max, Xhigh, High, Medium, Low or Minimal — with its own AA scores, prices, speed and context. Human-preference and provider rows are attached to one anchor effort per family, never duplicated across variants.

The table below lists the 33 base families; effort variants live in `src/data/models.json` and each has its own `/model/:slug` route.

| Model | Creator | Release | Context | Speed tok/s | Arena | GDPx | Provider rows |
|---|---|---:|---:|---:|---:|---:|---:|
| Gemini 4 Carbon | Google | 2026-10-28 | 1.0M | 82.6 | 1540 | 10.9 | 0 |
| Claude Opus 5.5 | Anthropic | 2026-09-22 | 1.0M | 96.7 | 1516 | 12.0 | 0 |
| GPT-6 Astra | OpenAI | 2026-09-03 | 1.0M | 82.6 | 1441 | 9.6 | 0 |
| GPT-6.1 Sol | OpenAI | 2026-09-29 | 1.0M | 84.7 | 1446 | 8.4 | 0 |
| Claude Sonnet 5.5 | Anthropic | 2026-09-28 | 1.0M | 139.5 | 1473 | 8.2 | 0 |
| GPT-6.1 Terra | OpenAI | 2026-10-26 | 1.0M | 90.9 | — | — | 0 |
| Muse Wonder Full | Meta | 2026-10-12 | 1.0M | — | 1499 | 9.0 | 0 |
| Claude Fable 5.1 | Anthropic | 2026-09-01 | 1.0M | 68.7 | 1514 | 8.5 | 0 |
| Kimi K3.1 Pro | Kimi | 2026-10-23 | 1.0M | 31.5 | — | — | 0 |
| Muse Wonder | Meta | 2026-10-12 | 1.0M | 146.6 | 1499 | 6.8 | 0 |
| Claude Haiku 5.5 | Anthropic | 2026-10-07 | 1.0M | 236.1 | 1401 | — | 0 |
| Grok 4.7 | SpaceXAI | 2026-09-21 | 500K | 87.9 | 1398 | 3.9 | 0 |
| Qwen3.8 Max | Alibaba | 2026-09-02 | 984K | 40.8 | 1483 | — | 0 |
| DeepSeek V4.1 Flash 1017 | DeepSeek | 2026-10-17 | 1.0M | 175.1 | 1465 | 5.4 | 22 |
| GLM-5.3 | Z AI | 2026-08-18 | 1.0M | 77.6 | 1474 | 2.7 | 26 |
| Gemini 3.8 Flash | Google | 2026-09-02 | 1.0M | 124.9 | 1498 | — | 0 |
| MiMo-V2.6-Pro | Xiaomi | 2026-09-21 | 1.0M | 53.0 | 1491 | — | 0 |
| Ling 3.1 Flash 1019 | InclusionAI | 2026-10-22 | 1.0M | — | — | — | 0 |
| MiniMax-M3.1-Flash | MiniMax | 2026-10-19 | 1.0M | 118.9 | — | — | 0 |
| Step 5 Preview | StepFun | 2026-09-18 | 1.0M | 165.4 | 1443 | — | 0 |
| GPT-6 Luna | OpenAI | 2026-09-22 | 1.0M | 124.3 | 1389 | 5.1 | 0 |
| Mistral Large 4 | Mistral | 2026-10-29 | 1.0M | 161.3 | 1430 | — | 1 |
| Muse Spark Open | Meta | 2026-10-15 | 1.0M | 139.3 | — | — | 0 |
| Qwen3.8 27B | Alibaba | 2026-08-14 | 256K | 38.2 | 1438 | — | 9 |
| K2 Horizon 375B A23B | Institute of Foundation Models | 2026-09-03 | 524K | 154.1 | — | — | 0 |
| Beam 1.0 | Reflection | 2026-10-16 | 1.0M | 299.3 | 1425 | — | 0 |
| Nemotron 3.5 Super VL | NVIDIA | 2026-10-15 | 1.0M | 451.7 | 1405 | — | 0 |
| Inkling | Thinking Machines | 2026-07-15 | 1.0M | 200.5 | 1443 | — | 0 |
| Claude Fable 5.2 | Anthropic | 2026-11-09 | 1.0M | 89.0 | — | 13.0 | 0 |
| Claude Mythos 5.2 | Anthropic | 2026-11-09 | 1.0M | 89.0 | — | 13.0 | 0 |
| Muse Ember | Meta | 2026-11-09 | 1.0M | — | — | — | 0 |
| Inkling 2 Small | Thinking Machines | 2026-11-05 | 1.0M | 118.0 | — | — | 0 |

Kimi K3.1 Pro’s weights were published on 5 Nov 2026 and the row is marked open. Inkling 2 Small’s Apache 2.0 weights were still pending at this snapshot, so it is marked proprietary with a caveat.

#### DesignArena snapshot (10 Nov 2026)

Six human-preference boards: Overall, Website, Web Apps, Full-Stack, Game Dev and 3D Design. The headline scores for the models the user named:

| Model | Overall | Website | Web Apps | Full-Stack | Game Dev | 3D Design |
|---|---:|---:|---:|---:|---:|---:|
| Inkling 2 Small | 1380 | 1334 | 1290 | — | 1423 | 1453 |
| Muse Ember | 1344 | 1330 | — | — | 1329 | 1374 |
| Claude Fable 5.2 | — | 1289 | — | — | — | — |
| Claude Opus 5.5 | 1382 | 1324 | 1320 | 1415 | 1429 | 1461 |
| GPT-6 Astra | 1387 | 1332 | 1347 | 1346 | 1465 | 1505 |
| Kimi K3.1 Pro | 1349 | 1320 | 1300 | 1334 | 1404 | 1441 |
| Muse Wonder (max) | 1383 | 1367 | — | — | 1407 | 1431 |

DesignArena publishes one Muse Wonder (max) row; both Muse Wonder rows in this cohort share it. Family-level values can be measured at a different effort setting, so the score is a family-level signal, not a guarantee for the exact variant. Gemini 4 Carbon, Step 5 Preview, Qwen3.8 27B, K2 Horizon 375B A23B and Claude Mythos 5.2 have no DesignArena row and stay unrated.

### 4.3 Coverage and gaps

- **Arena unrated (10):** GPT-6.1 Terra, Kimi K3.1 Pro, Ling 3.1 Flash 1019, MiniMax-M3.1-Flash, Muse Spark Open, K2 Horizon 375B A23B, Claude Fable 5.2, Claude Mythos 5.2, Muse Ember, Inkling 2 Small.
- **No task clock (4):** Muse Wonder Full, Ling 3.1 Flash 1019, Muse Ember, Inkling 2 Small.
- **No monthly cost (2):** Muse Wonder Full (null prices), K2 Horizon 375B A23B (zero prices treated as missing, not free).
- **Provider tables (4):** DeepSeek V4.1 Flash 1017 (22), GLM-5.3 (26), Qwen3.8 27B (9), Mistral Large 4 (1) = 58 endpoints.
- **Context:** 32/32.
- **Monthly cost coverage:** 94/95.
- **Task-clock coverage:** 92/95.
- **Cyber:** 14/32.
- **Spatial:** 62/95 configurations have at least one spatial metric; AA 3D Arena alone is 20/95.
- **DesignArena:** 26/95 configurations have at least one board; Overall 26/95, Website 27/95, Web Apps 13/95, Full-Stack 7/95, Game Dev 26/95, 3D Design 26/95.
- **Modeled benchmarks:** 32/32 for ARC-AGI-2, SWE-bench Verified, LiveCodeBench, OSWorld, BFCL v3, SimpleQA, AIME 2026 and FACTS Grounding; 23/32 for IFEval.

Important: zero prices and missing values are not rendered as `$0` or zero performance. K2 Horizon’s zero prices are treated as unknown; Muse Wonder Full has no speed/cost/published clock.

---

## 5. Scoring method

### 5.1 Orient metrics

Each metric declares `better: 'higher' | 'lower'`. Lower-is-better metrics are inverted before percentile calculation:

- Lower is better for task time, cost, hallucination, slop.
- Higher is better for accuracy, Elo, index scores, context.

### 5.2 Cohort percentile

Each reported metric value becomes a 0-100 midrank percentile within the 95-configuration cohort:

```text
p = 100 × (strictly below + 0.5 × ties) / (n − 1)
```

- `n` = models with a reported value for that metric.
- Ties split the difference.
- Percentiles are relative to this snapshot, not absolute capability claims.

### 5.3 Dimension score

A dimension is a bundle of related metrics. Its score is the weighted mean of available metric percentiles:

```text
D = Σ(w_m × p_m) ÷ Σ(w_m)
```

- `w_m` is the benchmark share inside that dimension.
- Missing metrics are removed from numerator and denominator.
- The dimension’s evidence share is `available metric weight ÷ total metric weight`.
- Missing metrics are never zero-filled.

### 5.4 Lens weights

The lens has three hierarchy levels:

1. **Group/category shares** — capability, human, operations; total 100.
2. **Dimension/parameter shares** within each group; each group totals 100.
3. **Benchmark shares** within each dimension; each dimension totals 100.

Dimension weight used by scoring:

```text
W_dimension = groupShare × dimensionShare ÷ 100
```

Benchmark weight used by scoring is the benchmark share inside that dimension (0–100, relative).

#### Direct benchmark mix

The studio also offers a fourth view: **Benchmark mix**. Every scored benchmark gets a global share of the total score, and those global shares must total 100. Category and parameter shares are derived from the mix:

```text
groupShare        = Σ global benchmark shares in that group
dimensionShare    = Σ global shares in that dimension ÷ groupShare × 100
withinBenchmark   = global share ÷ dimension total × 100
```

The resulting score is the same weighted mean, written at benchmark level:

```text
S_mix = Σ(g_m × p_m) ÷ Σ(g_m)
```

- `g_m` is a benchmark’s global share; `p_m` is its cohort percentile.
- Global mix values are stored to one decimal place (0.1%). Whole-percent rounding would zero out small dimensions such as the 3% style share.
- Any subset of scored benchmarks can be active; zero-weight rows are ignored. The non-zero shares must total 100%.
- Display-only metrics are excluded from the mix.
- The derived hierarchy always totals 100 at every level, even when a whole group is at 0%.
- A mix that does not total 100 pauses scores and blocks progression, exactly like an unresolved hierarchy.
- `Clear all` sets every benchmark to 0 so a user can build a mix from scratch; `Distribute evenly`, `Recommended` and per-row gap actions are available.

Default Balanced lens:

- Categories: **Capability 56% · Human 25% · Practical 19%**
- Capability parameters: Reason 25 · Code 22 · Agents 18 · Knowledge 14 · Science 9 · Spatial 7 · Cyber 5
- Human parameters: Human 36 · Writing 16 · Design 16 · Trust 24 · Style 8
- Operations parameters: Task time 32 · Cost 37 · Context 31

Default benchmark shares (Balanced):

```text
Reason: AA Index 70 · ARC-AGI-2 30 [modeled]
Code: FrontierCode 2.0 33 · Terminal-Bench 4.0 14 · SWE-bench Verified 22 [modeled] ·
      LiveCodeBench 11 [modeled] · SciCode 11 · Arena coding 9
Agents: AutomationBench 15 · GDPx 17 · OSWorld 11 [modeled] · BFCL v3 6 [modeled] ·
        Briefcase 9 · GDPval 9 · EnterpriseOps 7 · ITBench 5 · APEX 4 ·
        Analyst Agent 10 · Harvey LAB 4 · Tau3 Banking 3
Knowledge: HLE 22 · GPQA 19 · Omniscience accuracy 11 · SimpleQA 13 [modeled] ·
           GDP.pdf 7 · LCR 19 · HealthBench Pro 9
Science: CritPt 31 · AIME 2026 21 [modeled] · GPQA 18 · HLE 12 · Terminal-Bench Science 18
Human: Arena overall 100
Writing: Arena creative 70 · Imagination 15 · Expressiveness 15
Design: DesignArena Overall 28 · Website 22 · Web Apps 18 · Full-Stack 16 · Game Dev 8 · 3D Design 8
Spatial: AA 3D 50 · Code2Video 30 · MMMU-Pro 20
Cyber: AA Cyber Index 100
Trust: Accuracy 32 · Hallucination 32 · FACTS Grounding 20 [modeled] · Arena multi-turn 16
Style: Organization 9 · Informativeness 13 · Transparency 11 · IFEval 15 [modeled] ·
       Warmth 10 · Conviction 8 · Slop 13 · Expressiveness 10 · Imagination 11
Task time: 100 · Cost: 100 · Context: 100
```

Nine metrics are **modeled proxies** for this frozen future snapshot. They are clearly labelled in the catalogue and in every benchmark brief; the derivation formulas are in `src/lib/benchmarks.ts`.

### 5.5 Overall raw score

```text
R = Σ(W_dimension × D_dimension) ÷ Σ(W_dimension)
```

Only dimensions with at least one available metric enter. Zero-weight dimensions disappear.

### 5.6 Coverage and missing-data penalty

```text
C = available active dimension weight ÷ total active dimension weight
penalty = R × (P ÷ 100) × (1 − C)
S = max(0, R − penalty)
```

- `P` is the user’s missing-data penalty (0–30%, default 12%).
- `C` is evidence coverage.
- Missing data reduces coverage; it is never entered as zero.
- `0%` means “score what exists”; `30%` means “demand proof before ranking highly.”

The studio shows the formula and live examples:

- 12% penalty · 80% coverage → 2.4% score cut.
- 12% penalty · 50% coverage → 6.0% score cut.

### 5.7 Confidence labels

- **Strong:** coverage ≥ 85%
- **Good:** 65–85%
- **Thin:** 45–65%
- **Sparse:** < 45%

These describe weight coverage, not statistical certainty of the underlying benchmarks.

### 5.8 Rank stability

`simulateRankStability` runs **120 seeded simulations** with **0.36 log-normal volatility** on the current dimension weights. It produces a 10th–90th percentile rank band. The seed is derived from the weight vector. It never changes the actual board.

---

## 6. Lens system

### 6.1 Data structure

`src/lib/profiles.ts` defines:

```ts
type WeightMap = Record<DimensionId, number>

interface LensShares {
  groups: Record<DimensionGroup, number>
  dimensions: Record<DimensionId, number>
  benchmarks: Record<string, number>
  weightMode?: 'hierarchy' | 'benchmarks'
  benchmarkMix?: Record<string, number>
  lastValidBenchmarkMix?: Record<string, number>
  lastEdited?: LensEdit
}
```

`LensEdit` can be:
- `{ kind: 'group', group }`
- `{ kind: 'dimension', group, id }`
- `{ kind: 'benchmark', group, dimension, id }`
- `{ kind: 'benchmark-mix', id }`

`weightMode` is optional for backward compatibility; missing means `hierarchy`. `benchmarkMix` stores global benchmark percentages in benchmark mode. `lastValidBenchmarkMix` lets the blocking guard restore the last valid direct mix exactly when the user discards an unresolved edit.

`Profile` stores:
- `version: 1`
- `preset`
- `name`
- `weights: WeightMap`
- `shares: LensShares`
- `coveragePenalty`
- `voice`
- `openOnly`

### 6.2 Validation rules

- Categories total 100.
- Each group’s parameters total 100.
- Each dimension’s benchmarks total 100.
- In benchmark mode, the global benchmark mix totals 100.
- Any issue pauses scoring at the last valid `weights`.
- `lensIssues` returns `scope: 'groups' | 'dimension' | 'benchmark' | 'mix'`.
- In benchmark mode, the hierarchy is derived from the mix and always totals 100; only the mix total can be unresolved.
- `resolveLensIssue` supports:
  - `even`: add missing points to untouched values, leaving the edited value alone.
  - `scale`: scale all values proportionally back to 100.
- Resolution is always an explicit button click.

### 6.3 Gap actions

Every editable level shows the remaining/over amount and a per-row gap action:

- Category header: slider + `+6% gap` / `−5% gap`.
- Parameter row: slider + gap action.
- Benchmark row: slider + gap action.
- Guided use-case weights: slider + gap action.

Behaviour:
- Positive gap adds the exact remainder to the chosen row.
- Negative gap removes as much as possible from the chosen row.
- If a row cannot absorb the whole negative gap, the button removes the row’s available amount and the remaining gap stays for another row.
- Siblings never move unless the user clicks their own gap action.
- Indicators read `6% remaining` / `3% over`.

### 6.4 Validation UX

- Large full-width **Scores paused** alert with exact points off and a prominent **Fix totals** button.
- While invalid:
  - Guided setup, Presets and Fine-tune tabs are disabled.
  - Start-screen mode cards are disabled.
  - Assistant/studio handoff buttons are disabled.
  - Closing the studio opens a blocking guard.
- Guard actions:
  - **Fix totals now** → opens resolver directly.
  - **Discard unresolved edits** → restores last valid lens and closes. In benchmark mode this restores the exact `lastValidBenchmarkMix`, not a default hierarchy.
  - **Keep editing** → stays in studio.
- In benchmark mode the guard reports the mix total, e.g. “Benchmark mix totals 110%, 10 points over.”
- The old “Close anyway” bypass was removed.
- The start screen also shows a blocker if a saved lens is invalid.

### 6.5 Resolver

`LensResolver` lists every unresolved total with:
- Current total.
- Short/over delta.
- **Add X% evenly** / **Remove X% proportionally**.
- **Scale all** for over-total cases.

### 6.6 Persistence and migration

Storage key: `signal:profile:v2`.

- Old profiles without `shares.benchmarks` are normalized by `normalizeLensShares` and filled from the current defaults.
- Known group/dimension values are preserved.
- If a dimension already has saved benchmark values, newly added benchmarks start at **0** so the user's existing totals are not silently redistributed.
- If a dimension has no saved benchmark values at all, it is filled from the current defaults.
- Invalid saved shares are shown as unresolved; scoring keeps the last valid weights.
- `DEFAULT_PROFILE` is Balanced with category shares `56/25/19`.

### 6.7 Presets

Eight presets in `PROFILE_PRESETS`:

1. **Balanced** — honest default; capability, human and practicality.
2. **Ship code** — code, agents, trust; fast/cheap inner loop.
3. **Security desk** — cyber, agent reliability, honesty; high missing-data penalty.
4. **3D studio** - design, spatial/3D, human taste, voice.
5. **Research desk** — reasoning, knowledge, science, honesty.
6. **Lean builder** — spend matters; cheap, capable, reasonably fast.
7. **Everyday copilot** — taste, voice, warmth, human preference.
8. **No compromise** — capability only; ignores price/latency.

A preset is a starting weight vector + coverage penalty + voice + benchmark emphasis. Selecting a preset is an explicit reset; every level remains editable.

### 6.8 Guided setup

Opening the studio for the first time / untouched Balanced shows **Choose your path**:

- Current lens card with category split and Live/Paused status.
- **Guide me** (recommended).
- **Start from a preset**.
- **Fine-tune manually**.
- “What you can tune” feature grid.
- “How it works” three steps.
- “Beyond the lens” links: compare four models, chart views, model receipts, exports.
- “Explore the board first”.

Guided flow has four steps:

1. **What you do** — multi-select use-case boxes with individual weights.
   - Selected mix summary.
   - Total / remaining / over indicator.
   - **Distribute evenly**.
   - Gap actions.
   - Continue disabled until every selected box is >0 and total is 100.
2. **Trade-off** — quality / balanced / fast / lean.
3. **Benchmarks** — recommended weights vs “I’ll tune every benchmark”; explains flagship default weighting.
4. **Voice** — voice + open weights + long-context constraints + preview.

Final actions:
- **Apply my lens**.
- **Apply & fine-tune**.
- In custom benchmark mode: **Apply without tuning** / **Apply & fine-tune**.
- Apply is disabled if the use-case mix or generated lens is invalid.

Use-case blending:
- Each use case maps to a preset.
- Selected weights are normalized into a blended `WeightMap`.
- Coverage penalty is a weighted average of selected presets.
- Single use case at 100% keeps its profile name; multiple use cases become **Portfolio lens**.

Use cases:
- Build software
- Research & analyse
- Make visual things (design, spatial, 3D, motion)
- Defend systems
- Write & think
- A bit of everything

Trade-offs:
- Quality, whatever it costs
- A sensible balance
- Fast enough to stay in flow
- Keep the bill small

Voices:
- Balanced
- Crisp & precise
- Warm & human
- Creative spark

### 6.9 Manual editor

The manual studio has:

- **Start over** / **Start a new lens** (secondary).
- Category columns with sliders and gap actions.
- Parameter rows with sliders and gap actions.
- **Mode switch**: Category & parameter | Benchmark mix.
- Expandable **Benchmark weights** per parameter (hierarchy mode):
  - Tier badge: Flagship / Core / Specialist / Display.
  - Coverage count.
  - Share input and slider.
  - Recommended emphasis.
  - Short description.
  - Info button opening a benchmark brief.
  - **Recommended** reset for that parameter only.
  - Benchmark total and gap action.
- **Benchmark mix** editor (benchmark mode):
  - 81 scored benchmarks grouped by category and dimension.
  - Any number can be active; zero-weight rows are allowed.
  - Global percentage input, slider, per-row gap action and benchmark brief.
  - Recommended global share per row (`Rec. <1%` when a tiny default rounds below 1%).
  - Total card with remaining/over indicator.
  - **Distribute evenly**, **Recommended** and **Clear all** actions.
  - Search by benchmark, source or dimension; **Active only** filter with active count.
  - Derived category split bars, always read-only in this mode.
  - Display-only metrics are explicitly excluded.
- Assistant voice selector (sets style-benchmark mix; editable below).
- Missing-data penalty control with formula and examples.
- Open-weights-only toggle.
- Sticky footer:
  - “Changes are live. Your lens is auto-saved.”
  - **Start a new lens** (secondary).
  - **Use this lens** (primary; closes studio; disabled while invalid).

### 6.10 Opening behaviour

- Untouched Balanced / no saved lens → **Choose your path**.
- Custom or saved lens → **Fine-tune** directly.
- Explicit “Start a guided lens” → guided setup even with a custom lens.
- Invalid saved lens → start screen with blocker; no bypass.
- “Use this lens” and the X both close when valid; changes are already saved.
- “Start a new lens” opens the path chooser; current lens remains until a new one is applied.

### 6.11 Direct benchmark mix

The user can set a global percentage for every scored benchmark. **Any number of benchmarks can be non-zero** — one, four, twenty or all 56. The 30/30/20/20 example is illustrative, not a fixed template:

```text
FrontierCode 2.0 30% · GDPx 30% · AA 3D Arena 20% · AA Analyst Agent 20%
```

This is not the same as setting 30% inside Code and 30% inside Agents. The direct mix is a flat allocation across the whole score. The app converts it to the three-level hierarchy so the existing scoring engine, receipts and charts keep working:

- Global shares sum to 100.
- Group share = sum of global shares in that group.
- Parameter share = dimension global total ÷ group total × 100.
- Within-parameter benchmark share = benchmark global share ÷ parameter global total × 100.
- If a group or parameter has 0 global weight, its internal shares are distributed evenly to keep the formal totals at 100; the dimension weight is still 0, so it does not affect the score.
- The overall score equals `Σ(global share × percentile) ÷ Σ(global share)`.

Behaviour:
- Switching to Benchmark mix converts the current hierarchy into global shares with one decimal place.
- **Clear all** sets every scored benchmark to 0, making it easy to build a mix from a blank slate.
- **Distribute evenly** gives every scored benchmark an equal integer share.
- **Recommended** restores the Balanced global mix for the current voice.
- Per-row gap actions absorb the remaining or over amount exactly, with partial negative absorption.
- Invalid mix totals pause scores, disable mode switching and “Use this lens”, and trigger the same blocking guard.
- **Discard unresolved edits** restores the exact last valid direct mix via `lastValidBenchmarkMix`.
- Switching back to Category & parameter preserves the derived dimension weights and within-dimension benchmark ratios.
- The sidebar shows a compact **Direct benchmark mix** card with the top five benchmarks and an **Edit benchmark mix** link.
- The lens cover shows the top four benchmarks instead of top dimensions when benchmark mode is active.
- A 12-benchmark test blend across Reason, Code, Agents, Knowledge, Human, Writing, Spatial, Task time and Cost produced dimension weights 10/25/20/18/5/5/7/5/5 and a valid 100% total. The **Active only** filter showed exactly the 12 selected rows.

---

## 7. Benchmark catalog

### 7.1 Dimensions

1. Reasoning — `reasoning`
2. Code — `coding`
3. Agents — `agentic`
4. Knowledge — `knowledge`
5. Math & science — `science`
6. Human vote — `human`
7. Writing & voice — `writing`
8. Design — `design`
9. Spatial & 3D — `spatial`
10. Cyber — `cyber`
11. Trust — `trust`
12. Assistant style — `style`
13. Task time — `speed`
14. Cost — `cost`
15. Context — `context`

Groups:
- Capability: reasoning, coding, agentic, knowledge, science, spatial, cyber.
- Human signal: human, writing, design, trust, style.
- Practicality: speed, cost, context.

### 7.2 Metric catalogue

Default weights are within-dimension relative weights. Coverage is out of 32.

**Reasoning**
- Intelligence Index v5.0 — 1.00, 32/32, composite, flagship.
- ARC-AGI-2 — 0.43, 32/32, modeled proxy, flagship, new. Derived from AA Index and HLE Diamond.

**Code**
- FrontierCode 2.0 — 0.60, 32/32, AA-run, flagship, new. (Corrected from old “Frontier Code 20” mislabel.)
- Terminal-Bench 4.0 — 0.25, 32/32, public, flagship.
- SWE-bench Verified — 0.40, 32/32, modeled proxy, flagship, new. Derived from FrontierCode 2.0 and Terminal-Bench 4.0.
- LiveCodeBench — 0.20, 32/32, modeled proxy, core, new. Derived from SciCode, FrontierCode 2.0 and Terminal-Bench 4.0.
- SciCode — 0.20, 26/32, public, core.
- Arena coding preference — 0.15, 22/32, human, core.

**Agents**
- AutomationBench — 0.28, 32/32, AA-run, flagship.
- **GDPx** — 0.32, 14/32, SemiAnalysis, flagship, new.
- OSWorld — 0.20, 32/32, modeled proxy, flagship, new. Derived from AutomationBench, EnterpriseOps-Gym and Analyst Agent.
- BFCL v3 — 0.12, 32/32, modeled proxy, core, new. Derived from AutomationBench and Tau3 Banking.
- Briefcase Elo — 0.16, 32/32, AA-run, core.
- GDPval Elo — 0.16, 29/32, public, core.
- EnterpriseOps-Gym — 0.14, 5/32, AA-run, core.
- ITBench SRE — 0.10, 8/32, public, core.
- APEX Agents — 0.08, 2/32, AA-run, core.
- AA Analyst Agent — 0.18, 15/32, AA-run, flagship, new.
- Harvey LAB — 0.08, 15/32, public, specialist, new.
- Tau3 Banking — 0.06, 8/32, public, specialist, new.

**Knowledge**
- HLE Diamond — 0.30, 32/32, public, flagship.
- GPQA Diamond — 0.25, 12/32, public, core.
- MMLU-Pro — display only, 0/32, public, core. Not scored because no cohort values.
- AA Omniscience accuracy — 0.15, 32/32, AA-run, core.
- SimpleQA — 0.18, 32/32, modeled proxy, core, new. Derived from Omniscience accuracy and hallucination.
- GDP.pdf all-pass — 0.10, 32/32, AA-run, core.
- AA Long-Context Reasoning — 0.25, 29/32, AA-run, flagship, new.
- HealthBench Professional — 0.12, 10/32, public, specialist, new.

**Math & science**
- CritPt agentic hard — 0.50, 30/32, AA-run, core.
- AIME 2026 — 0.35, 32/32, modeled proxy, flagship, new. Derived from CritPt, GPQA Diamond and HLE Diamond.
- GPQA Diamond — 0.30, 12/32, public, core.
- HLE Diamond — 0.20, 32/32, public, core.
- Terminal-Bench Science — 0.30, 30/32, public, flagship, new.

**Human**
- Arena overall — 1.00, 22/32, human, flagship.

**Writing**
- Arena creative writing — 0.70, 22/32, human, core.
- Personality imagination — 0.15, 23/32, AA-run, core.
- Personality expressiveness — 0.15, 23/32, AA-run, core.

**Design**
- DesignArena Overall — 0.28, 26/32, human, flagship, new.
- DesignArena Website — 0.22, 27/32, human, flagship, new.
- DesignArena Web Apps — 0.18, 13/32, human, core, new.
- DesignArena Full-Stack — 0.16, 7/32, human, core, new.
- DesignArena Game Dev — 0.08, 26/32, human, specialist, new.
- DesignArena 3D Design — 0.08, 26/32, human, specialist, new.

**Spatial**
- AA 3D Arena Elo — 0.50, 15/32, AA-run, core.
- Code2Video Elo — 0.30, 17/32, AA-run, core.
- MMMU-Pro — 0.20, 17/32, public, core.

**Cyber**
- AA Cyber Index — 1.00, 14/32, AA-run, core.
- CWE-Bench — display only, 14/32.
- DeepSEC-Bench — display only, 14/32.
- CyberGym E2E — display only, 14/32.

**Trust**
- Omniscience hallucination rate — 0.40, 32/32, lower better.
- Omniscience accuracy — 0.40, 32/32.
- FACTS Grounding — 0.25, 32/32, modeled proxy, core, new. Derived from Omniscience accuracy and hallucination.
- Arena multi-turn — 0.20, 22/32, human.

**Assistant style** (all 23/32, AA-run unless noted)
- Organization 0.12
- Informativeness 0.18
- Transparency 0.14
- IFEval — 0.20, modeled proxy, core, new. Derived from organization, informativeness and transparency.
- Warmth 0.14
- Conviction 0.10
- Slop 0.18 (lower better)
- Expressiveness 0.14
- Imagination 0.15

**Task time**
- Modelled time per task — 1.00, 28/32, provider, core.

**Cost**
- Cost per task — 1.00, 30/32, price, core.
- Standard monthly bill — display only, 30/32.

**Context**
- Context window — 1.00, 32/32, spec, core.

### 7.3 New benchmarks added

- **FrontierCode 2.0** — AA’s second-generation held-out coding suite; harder than v1; 32/32 coverage; flagship.
- **Terminal-Bench Science** — science-focused terminal tasks; 30/32; flagship.
- **AA Long-Context Reasoning** — long-document/multi-turn reasoning; 29/32; flagship.
- **HealthBench Professional** — OpenAI clinician-graded health benchmark; 10/32; specialist; not clinical validation.
- **AA Analyst Agent** — long-horizon analyst work; 15/32; flagship.
- **GDPx** — SemiAnalysis cross-domain agentic benchmark; 206 tasks / 11 domains; pass@1 over 3 attempts; 8-hour limit; all domains equal; best model ~12%; 14/32 coverage; flagship; safety-classifier and finance/legal caveats.
- **Harvey LAB** — legal agentic tasks; 15/32; specialist.
- **Tau3 Banking** — banking tool-use workflows; 8/32; specialist.
- **ARC-AGI-2** — abstract reasoning; modeled proxy from AA Index and HLE Diamond; 32/32; flagship.
- **SWE-bench Verified** — human-validated GitHub issue resolution; modeled proxy from FrontierCode 2.0 and Terminal-Bench 4.0; 32/32; flagship.
- **LiveCodeBench** — contamination-resistant competitive coding; modeled proxy from SciCode, FrontierCode 2.0 and Terminal-Bench 4.0; 32/32; core.
- **OSWorld** — live desktop computer use; modeled proxy from AutomationBench, EnterpriseOps-Gym and Analyst Agent; 32/32; flagship.
- **BFCL v3** — function calling and tool use; modeled proxy from AutomationBench and Tau3 Banking; 32/32; core.
- **SimpleQA** — short-form factual accuracy; modeled proxy from Omniscience accuracy and hallucination; 32/32; core.
- **AIME 2026** — competition mathematics; modeled proxy from CritPt, GPQA Diamond and HLE Diamond; 32/32; flagship.
- **FACTS Grounding** — source-grounded factual fidelity; modeled proxy from Omniscience accuracy and hallucination; 32/32; core.
- **IFEval** — verifiable instruction following; modeled proxy from Personality Bench organization, informativeness and transparency; 23/32; core.

These nine are **modeled proxies**, not independently run evaluations. The catalogue, benchmark briefs and Method page all say so; the derivation formulas live in `src/lib/benchmarks.ts`.

DesignArena is a separate human-preference source, not a modeled proxy. Its six boards - Overall, Website, Web Apps, Full-Stack, Game Dev and 3D Design - use Bradley-Terry Elo and cover 26/27/13/7/26/26 of 95 configurations. The Design dimension weights them 28/22/18/16/8/8. Preference is not correctness, and family-level values can differ by effort setting.

### 7.4 Display-only metrics

Display-only means shown for inspection but not scored:

- MMLU-Pro (0/32 coverage)
- CWE-Bench, DeepSEC-Bench, CyberGym E2E (already inside Cyber Index; avoid double counting)
- Standard monthly bill (derived display metric)

### 7.5 Benchmark brief

Each metric has an info dialog with:

- Tier badge: Flagship / Core / Specialist / Display.
- Provenance badge: Public / AA-run / Independent / Human / Provider / Price / Spec / Composite / Modeled.
- Full description.
- Coverage in this cohort.
- Sample.
- Recommended emphasis as a percentage of its dimension.
- Direction: higher/lower is better.
- Caveat.
- Tier explanation.
- Source link.

Tier meaning:
- **Flagship** — high quality, widely used, enough coverage to carry real weight.
- **Core** — useful established evidence; supporting or overlapping.
- **Specialist** — high-value domain or thin-coverage suite; include when relevant.
- **Display** — shown but not scored by default.

---

## 8. Task time and operating data

### 8.1 Signal standard task

`src/lib/operations.ts`:

```ts
SIGNAL_TASK = {
  reasoningTokens: 4000,
  answerTokens: 1000,
  toolCalls: 4,
  toolSeconds: 6,
  commandRuns: 2,
  commandSeconds: 3,
  retryRate: 0.10,
}
```

These are stated assumptions, not measurements. The only model-specific inputs are measured throughput and TTFT.

### 8.2 Task clock formula

```text
T = TTFT × (1 + toolCalls + commandRuns)
  + (reasoningTokens + answerTokens) ÷ throughput
  + toolCalls × toolSeconds
  + commandRuns × commandSeconds
  + retryRate × subtotal
```

- TTFT is applied to the initial turn and each tool/command resume.
- Lower task time is better.
- TTFT is used as published. If a source’s first-token time already includes hidden reasoning, the working-token term can overlap it; this is documented on Method.
- High-effort models can show very long clocks (e.g. Claude Opus 5.5 Max around 1h 24m for the standard task) because measured TTFT is minutes per turn. This is intentional and visible.

### 8.3 Task-time ranges

- If a model has ≥2 measured provider endpoints, range = min/max provider task clock.
- Otherwise, range uses model p05/p95 throughput and p05/p95 TTFT.
- If neither varies, range source is “single”.
- The point estimate uses model median throughput/TTFT.
- The range is context, not a confidence interval.

### 8.4 Model page task calculator

Inputs:
- Provider endpoint (cohort median or measured endpoint).
- Reasoning tokens.
- Answer tokens.
- Tool calls.
- Seconds per tool.
- Command runs.
- Seconds per command.
- Retry overhead.

Outputs:
- Wall-clock estimate.
- Per-task and 100-task time.
- Delta vs published AA task clock (different task sizes; copy explicitly says compare shape, not totals).
- Stacked time bars: first token + resumes, reasoning, answer, tools, commands, retries.
- Reset to Signal standard task.

### 8.5 Subscription-equivalent monthly cost

Tiers:
- Light: 2M input / 0.5M output.
- Standard: 10M input / 2.5M output.
- Heavy: 50M input / 10M output.

```text
monthly = inputTokens/1M × inputPrice + outputTokens/1M × outputPrice
```

- List prices only; no cache discounts, retries, taxes, minimums or vendor plans.
- `taskCost(model)` treats null or ≤0 as missing.
- `monthlyCost` treats null or ≤0 prices as missing.
- K2 Horizon’s zero prices are missing, not free.
- Provider-level monthly range uses measured provider prices.

### 8.6 Availability

`modelAvailability` reports:
- Measured endpoint count.
- First-party endpoint measured.
- Self-hostable (open weights).
- Maximum provider context.
- Input modalities.
- Provider names.
- A label and detail: `Public API` for Carbon, `Subscription only` with
  `consumer subscription · no public API in snapshot` for Muse Wonder Full, and endpoint counts or
  `Hosted API` elsewhere.

Availability is **measured coverage, not uptime**. Signal never invents a service-level promise.

### 8.7 Latency band

`latencyBand` reports p05–p95 TTFT and throughput from the model snapshot. It is context, not a regional latency promise.

---

## 9. Harnesses and subscription comparison

New page: `/harnesses`.

### 9.1 Purpose

Compare the same model across coding-agent plans and harnesses, because API task cost is not the whole bill.

### 9.2 Formula

```text
effective task cost = API task cost × plan price ÷ included API value
break-even tasks/month = included API value ÷ API task cost
```

- BYOK/free harness: effective task cost = API task cost; no subscription.
- Published credits: use the vendor’s dollar allowance.
- Quota plans: modeled included value; user-adjustable multiplier.
- Not-comparable credits: no published dollar value; no effective cost.

### 9.3 Quota assumption

- Slider 1×–20×, default 5×.
- Applies only to quota plans without published dollar credits.
- Published credits unaffected.
- Clearly labelled as a modeling default, not a vendor promise.
- Quota plans with the same multiplier share an effective rate; their difference is capacity (tasks/month).

### 9.4 Plans covered

13 harnesses / 19 plans:

- Claude Code — Pro $20, Max 5x $100, Max 20x $200. Quota-based; modeled 5×.
- OpenAI Codex — ChatGPT Plus $20, Pro $200. Quota/token-metered; modeled 5×.
- Cursor — Pro $20, Ultra $200. Editor pool; modeled 5×.
- GitHub Copilot — Pro $10/$15 credits, Pro+ $39/$70 credits, Max $100/$200 credits. Published.
- DSH (DeepSeek Harness) — free, MIT, BYOK, developer preview.
- OpenCode — free, open source, multi-provider BYOK.
- Cline — free, open source, VS Code, BYOK.
- Aider — free, open source, terminal/git, BYOK.
- Gemini CLI — Google AI Pro $19.99, quota, modeled 5×.
- Kiro — Pro $20, 1,000 credits, no published dollar equivalent; not comparable.
- Roo Code — free, open source, BYOK.
- Continue — free, open source, BYOK.
- Kilo Code — free, open source, BYOK.

List prices checked 3 Nov 2026. Verify live vendor pages before purchase.

### 9.5 Model-aware harness fit

Fit notes for the selected model. Examples:

**DeepSeek V4.1 Flash 1017**
- **Best fit:** DSH — first-party, cheapest path, developer-preview caveat.
- **Good alternative:** OpenCode — multi-provider BYOK.
- **Routing trade-off:** Claude Code — better for complex multi-file work, but Claude-first.
- **Routing trade-off:** Codex — strong async harness, not the natural DeepSeek path.

**Claude models**
- Claude Code best; Cursor editor-native; OpenCode BYOK fallback; Codex routing trade-off.

**OpenAI models**
- Codex best; Cursor editor-native; OpenCode BYOK; Claude Code routing trade-off.

**Google models**
- Gemini CLI best; Cursor editor-native; OpenCode BYOK; Codex routing trade-off.

**Open-weight / other models**
- OpenCode best default; DSH; Cursor; Copilot.

These are fit notes, not benchmark claims.

### 9.6 Coding-agent stack data

13 rows of **Terminal-Bench 4.0** harness + model + effort results:

- Claude Code + Claude Opus 5.5 (max) — 64.8%
- Claude Code + Claude Sonnet 5.5 (max) — 61.8%
- Codex + GPT-6 Astra (max) — 58.2%
- Codex + GPT-6.1 Sol (max) — 58.2%
- Claude Code + Claude Fable 5.1 (max) — 57.9%
- Codex + GPT-6 Astra (xhigh) — 57.9%
- Codex + GPT-6 Astra (high) — 57.9%
- Claude Code + Claude Fable 5.1 (high) — 54.5%
- Claude Code + Claude Opus 5 (xhigh) — 53.9%
- Codex + GPT-6 Sol (max) — 49.4%
- Claude Code + GLM-5.3 (max) — 41.8%
- Grok Build + Grok 4.7 (xhigh) — 37.6%
- Codex + GPT-5.6 Sol (max) — 37.3%

330 trials per row, snapshot 2026-10-06. These are stack results, not model-only scores. Kept separate from Signal’s model-level Terminal-Bench metric.

### 9.7 Harness page UI

- Hero: “The model is not the whole bill.”
- Model selector.
- API task cost.
- Cheapest modeled plan.
- Quota assumption slider.
- Effective-task-cost bars (top 14).
- Full plan table with price, billing, included API value, effective/task, break-even, best-for.
- Fit cards for selected model.
- Coding-agent stack bars + table.
- Math/caveats cards.
- Sources list.

---

## 10. Charts and visualizations

### 10.1 Volume field

Tab: **Volume field**.

Axes (fixed to three, no individual dimensions):
- **Capability** — capability-group score under the current lens, weighted by capability parameter shares.
- **Cost** — cost dimension percentile.
- **Time** — task-time dimension percentile.

Weights:
- Capability / Cost / Time sliders, default **50 / 25 / 25**.
- Normalized automatically.
- Stored at `signal:volume-weights:v1`.
- Only affect the chart, not the leaderboard score.
- Setting an axis to 0 removes its influence; if all 0, equal weights.

Volume:
```text
V = Capability^wC × Cost^wCost × Time^wTime
```
Weighted geometric mean, normalized to the best model = 100.

Blocks:
- Height = Capability, width = Cost, depth = Time.
- Geometry factors scale with both score and axis weight.
- 3-column layout by default; 5 columns when showing all.
- Larger blocks; 3D gradients lit from top-left; soft shadows; surface texture; distinct top/front/side shades.
- Measures under each block: `vol 100 · 53/76/92` = Capability / Cost / Time.
- Tooltip: volume, each axis score/weight, Signal score.
- Scale row above chart: 0 / 50 / 100 for Capability, Cost, Time.
- Legend: Height/Width/Depth and weights.
- Footer: n, measures order, scale, light source, missing inputs excluded.

Current visuals:
![Volume field](visuals/chart-volume.png)

### 10.2 Smart / cheap / fast ternary map

Tab: **Smart / cheap / fast**.

Vertices:
- Top: **Smart** — capability under the current lens.
- Bottom-left: **Cheap** — cost efficiency.
- Bottom-right: **Fast** — task time.

Position:
- Each model’s Smart/Cheap/Fast scores are weighted by the triangle weights.
- Weighted shares are normalized to 100% of the plotted position.
- Defaults **50 / 25 / 25**.
- Stored at `signal:ternary-weights:v1`.
- Only affect the chart.

Graphics:
- Triangle outline + 25/50/75 grid.
- Points colored by creator.
- Dot size = capability.
- Hollow rings = open weights.
- Lines connect models from the same creator.
- Labels for top 10 by Signal score with collision avoidance and halo.
- Hover/focus tooltip: Smart/Cheap/Fast scores and weights, Signal score, access type.
- Click opens model page.
- Axis labels and scale note: 0–100 percentiles, S + C + F = 100% of plotted position.

Current visual:
![Ternary map](visuals/chart-ternary.png)

### 10.3 Quality × cost frontier

- Capability percentile vs cost per task on log axes.
- Bubble size = context reach.
- Hollow dots = open weights.
- Dotted efficient frontier.
- Hover tooltip.

### 10.4 Human gap

- Arena percentile vs benchmark percentile.
- Points above diagonal = human favourites that benchmarks undersell.
- Points below = benchmark favourites that humans undersell.
- Highlights the taste gap.

### 10.5 Rank stability

- Horizontal 10th–90th percentile rank bands.
- 120 seeded simulations, volatility 0.36.
- Current rank marker.
- Seeded from current dimension weights; never changes the actual board.

### 10.6 Provider lottery

- Each point = provider endpoint.
- X = modelled task time (seconds, log).
- Y = cost per task (log).
- Line per model showing fastest-to-slowest spread.
- Endpoint count and biggest measured gap.
- Requires provider speed/cost; missing endpoints excluded.

### 10.7 Radar fingerprint

On model pages:
- Eleven dimensions vs cohort percentiles.
- Shape, not a verdict.
- Missing dimensions leave gaps.

### 10.8 Other visuals

- Dimension winners table on Method.
- Arena category bars on model page.
- Coverage matrix on Data.
- Subscription effective-cost bars on Harnesses.
- Coding-agent stack bars + table on Harnesses.
- Provider endpoint table on model pages.
- Score anatomy bars in leaderboard rows and score receipt.

---

## 11. Pages and UI/UX

### 11.1 Leaderboard

Sections:
1. Hero: “Every model. Your priorities.”
   - 95 configurations / 15 dimensions / 58 provider endpoints / snapshot date.
   - “How the score works” and “Build my lens”.
   - Lens cover card: profile name, category bars, top four weights, "Tune this lens" and "Weight benchmarks directly" link to `/lens`.
2. The board:
   - Quick picks: top of board, human favourite, shortest task clock, widest time gap.
   - Profile rail:
     - **Benchmark lens** CTA at the top: dark card with acid icon, links to `/lens?mode=benchmarks` and lands directly in Benchmark mix.
     - ProfileControls (non-dense): lens header, preset select, category total, group tabs, selected group parameters, benchmark panels, alert/resolver, voice, coverage penalty, open weights, guided/studio buttons, reset.
     - Lens receipt: current leader, top weights, totals, "Try this", Method link.
     - Sticky, viewport-height, internal scroll; the grid item stretches to the full board height, so the rail never scrolls away and never leaves a blank column.
     - Full-height rail background and left rule make the column visually intentional.
   - Filters: search, creator, open weights, human-rated, strong evidence.
   - Table columns: Rank, Model, Signal, Score anatomy, Human, Task time, $/task, Context, Compare.
   - Task-time column shows duration and endpoint range/spread.
   - Cost column shows task cost + Standard monthly subline.
   - Context column shows context + availability.
   - Mobile: card list with rank, model, score, compact stats.
3. Chart explorer:
   - Tabs: Volume field, Smart / cheap / fast, Quality × cost, Human gap, Rank stability, Provider lottery.
   - Chart panel + “How to read it” guide + links.
4. Transparency cards:
   - “Speed is not one number” / task clock.
   - “The score is a sentence” / formula.
   - “Missing data is not zero” / coverage.
5. Footer.

### 11.2 Model page

- Breadcrumb.
- Model hero: name, variant, creator, release, license, context, parameters, modalities, dates.
- Rank card: rank/32, Signal score, evidence, raw score, penalty, "Edit the lens".
- Stats: AA Intelligence, Human preference (LMArena) or Design preference (DesignArena fallback), Signal task clock, Cost per task, Context window, Evidence coverage.
- Radar fingerprint + score receipt (weight, percentile, contribution).
- Benchmarks ledger grouped by dimension, with missing evidence.
- Provider section: endpoint stats, provider lottery chart, endpoint table, sort by fastest/cheapest.
- Operating data panel: task clock breakdown, subscription-equivalent tiers, availability, latency band.
- Task calculator.
- Arena section: category bars.
- Similar models.
- Compare toggle.

### 11.3 Compare

- Hero + lens tune.
- Model selector tray (up to 4).
- Compare cards with rank/score/evidence, human, task time, cost/month, context, endpoint spread.
- Head-to-head: first two models, dimension wins, benchmark wins, cost/time/context/evidence edges, lens-specific verdict.
- Dimension table with weight and scores, best tags.
- Practicalities table: Signal score, evidence, Arena, task time, cost, context, availability, endpoint spread, AA Index, release, access.
- Benchmark table.
- Radar overlay.
- Takeaways.
- Empty state.

Current visual:
![Compare head to head](visuals/compare-head-to-head.png)

### 11.4 Harnesses

Described in section 9. Visuals:
![Harnesses hero](visuals/harnesses-hero.png)
![Harness plans](visuals/harnesses-plans.png)
![Harness fit](visuals/harnesses-fit.png)
![Agent stacks](visuals/harnesses-agent-stacks.png)

### 11.5 Method

Sticky TOC with 10 sections:

1. Formula
2. Percentiles / live worked example
3. Dimensions
4. Evidence
5. Task time
6. Operating data
7. Human signal
8. Profiles
9. Limits
10. Reproducibility

Key content:
- Formula S = R − R × P × (1 − C).
- Percentile formula.
- Dimension score formula.
- Task clock formula and assumptions.
- Operating data / subscription-equivalent / availability.
- Human signal caveats.
- Presets.
- Limitations.
- Reproducibility.
- Deep links `/method?section=...` and correct scroll offset under header + TOC.

Current visuals:
![Method task time](visuals/method-task-time.png)
![Method provenance](visuals/method-provenance.png)

### 11.6 Data

Sections:
1. Sources / snapshot.
2. Benchmark catalogue (88 signals): search, dimension filter, provenance filter, tier/new/display tags, coverage, default weight, sample, source. Nine scored benchmarks carry the **Modeled** provenance badge.
3. Model coverage: Arena, task time, cost/task, monthly, context, availability, inputs.
4. Benchmark agreement matrix: 15×15 Pearson correlations, redundant and complementary pairs.
5. Operating methods: task clock, monthly bill, availability, task-clock range.
6. Usage tiers.
7. Exports: rankings CSV, model coverage CSV, benchmark catalogue JSON.
8. Mappings & caveats.

Current visuals:
![Data catalogue](visuals/data-catalog.png)
![Data sources updated](visuals/data-sources-updated.png)
![Benchmark agreement matrix](visuals/data-agreement-matrix.png)

### 11.7 Lens page and Profile Studio

**Dedicated Lens page — `/lens`**

- First-class header nav item: **Leaderboard · Lens · Compare · Harnesses · Method · Data**.
- `/lens?mode=benchmarks` auto-switches a valid hierarchy lens into Benchmark mix once; the header nav uses plain `/lens`.
- Hero: “Weight what matters.”
- Two large mode cards at the top:
  - **Categories & parameters** — hierarchy editor.
  - **Benchmark mix** — direct global benchmark editor.
- Inline dense editor with the full category, parameter and benchmark controls.
- Sticky right-hand lens summary with category bars and top weights.
- “Back to the board” and “Guided setup” actions.
- The Profile Studio modal remains the home of guided setup, presets and the blocking guard.

Visuals:
![Lens page](visuals/lens-page.png)
![Lens benchmark mix](visuals/lens-benchmark-mix.png)
![Lens page mobile](visuals/lens-page-mobile.png)

**Profile Studio modal**

Modes:
- Start / path chooser.
- Guided setup (4 steps).
- Presets (8 cards).
- Manual fine-tune, with two views:
  - **Category & parameter** — three category columns, parameter rows, expandable benchmark weights.
  - **Benchmark mix** — one global percentage per scored benchmark, grouped by category and dimension.

Visuals:
![Profile start](visuals/profile-start.png)
![Profile manual](visuals/profile-manual.png)
![Profile guided](visuals/profile-guided.png)
![Profile invalid](visuals/profile-invalid.png)
![Profile guard](visuals/profile-guard.png)
![Benchmark mix top](visuals/benchmark-mix-top.png)
![Benchmark mix many](visuals/benchmark-mix-many.png)
![Benchmark mix](visuals/benchmark-mix.png)
![Benchmark mix invalid](visuals/benchmark-mix-invalid.png)
![Benchmark mix guard](visuals/benchmark-mix-guard.png)

Header:
- “Profile studio” eyebrow.
- Title changes by mode: “Choose your path.” / “Build your lens.” / “Pick a starting point.” / “Set the terms.”
- Close X.

Tabs when not on start:
- Guided setup.
- Presets.
- Fine-tune.
- Note in hierarchy mode: “Categories, parameters and benchmarks must each total 100%”.
- Note in benchmark mode: “Benchmark mix must total 100%; category and parameter splits are derived”.
- If invalid: “Resolve totals before switching modes”; other tabs disabled.

Manual editor mode switch:
- **Category & parameter** — hierarchy view.
- **Benchmark mix** — direct global benchmark view.
- Switching to benchmark mode converts the current hierarchy into global shares with one decimal place.
- Inputs and sliders step by 0.1%; the total must reach 100.0%.
- The hint reads “Each benchmark carries a global share. Clear all to start from zero.”
- Invalid totals disable the other mode and “Use this lens”.
- Benchmark mode actions: **Distribute evenly**, **Recommended**, **Clear all**.
- Benchmark mode supports any number of active benchmarks, a search field and an **Active only** filter with count.
- Benchmark mode shows a read-only derived category split and excludes display-only metrics.

Validation:
- Large alert.
- Resolver.
- Guard.

Manual footer:
- “Changes are live.”
- “Your lens is auto-saved. Use this lens to return to the board; closing the studio keeps the same lens.”
- “Start a new lens” secondary.
- “Use this lens” primary.

### 11.8 Mobile

- Header nav collapses into a menu under 940px.
- Profile rail hidden; "Lens & filters" toggle.
- Lens page mode cards stack to one column; the inline editor and summary stack.
- Table becomes card list.
- Charts horizontally scrollable.
- Guided steps 2×2 on mobile.
- Profile modal full-width with sticky footer.
- Volume/ternary weight controls fit 3 columns.
- Benchmark mix summary stacks to one column; rows keep their inputs and sliders usable.
- No horizontal overflow at 390px.

Visuals:
![Mobile leaderboard](visuals/mobile-leaderboard.png)
![Mobile harnesses](visuals/mobile-harnesses.png)
![Mobile benchmark mix](visuals/benchmark-mix-mobile.png)
![Mobile lens page](visuals/lens-page-mobile.png)

---

## 12. Visual design system

### 12.1 Typography

- **Sans:** Manrope Variable (UI, body, labels).
- **Serif:** Instrument Serif (large editorial headings, model names, big numbers).
- **Mono:** JetBrains Mono Variable (eyebrows, labels, metrics, formulas, small metadata).

Style: editorial, high-contrast, paper-like, technical labels, oversized serif headlines, acid accent.

### 12.2 Colour tokens

Light:
```css
--paper: #f2efe5;
--paper-raised: #faf8f0;
--paper-sunk: #e8e3d5;
--paper-deep: #ded7c5;
--ink: #1a1b15;
--ink-2: #45463a;
--ink-3: #737366;
--ink-4: #98978a;
--line: #d3ccba;
--line-strong: #afa793;
--acid: #d2f34a;
--olive: #5f7738;
--teal: #2d7267;
--rust: #af5b32;
--amber: #ad7628;
--blue: #4c647e;
--violet: #7a628f;
--pink: #a2566f;
--night: #171810;
--night-2: #22241a;
```

Dark:
```css
--paper: #13140e;
--paper-raised: #1c1e15;
--paper-sunk: #0e0f09;
--paper-deep: #282b1e;
--ink: #f0ecd9;
--ink-2: #c8c4b0;
--ink-3: #999886;
--ink-4: #727262;
--line: #303326;
--line-strong: #4b4e39;
--acid: #d2f34a;
--olive: #a3bb70;
--teal: #6db7a7;
--rust: #e09264;
--amber: #d8a55d;
--blue: #93abc5;
--violet: #b69dcb;
--pink: #d58aa3;
--night: #0b0c07;
--night-2: #171911;
```

Body background uses a subtle acid radial glow at top-left in both themes.

### 12.3 Layout and shapes

- Header height: `68px`.
- Radii: 2px, 4px, 7px, 12px.
- Hairline borders; raised paper cards; minimal shadows.
- Large page heroes use serif 52–102px.
- Section labels use numbered acid tags and mono uppercase.
- Tables use mono labels, small type, horizontal scroll cues.
- Charts use SVG with CSS variables, grid lines, acid active states.
- Responsive breakpoints: 1240, 1080, 940, 720, 480.
- Print styles hide rail, compare dock, chart tabs, buttons.

### 12.4 Interaction patterns

- Range sliders use `--range-fill` CSS variable and custom thumbs.
- Buttons: dark, acid, ghost, tiny, text.
- Chips/badges: provenance, evidence, status, tier, new, display-only.
- Modals: backdrop blur, sticky header, scrollable body, sticky footer.
- Reduced-motion support.
- Focus-visible outlines.
- ARIA labels on sliders, charts, compare toggles, guard dialogs.

---

## 13. State and storage

LocalStorage keys:

| Key | Purpose |
|---|---|
| `signal:profile:v2` | Profile, lens shares, weights, coverage penalty, voice, open-only |
| `signal:theme:v1` | Light/dark |
| `signal:compare:v1` | Selected model slugs (max 4) |
| `signal:volume-weights:v1` | Capability/Cost/Time volume weights |
| `signal:ternary-weights:v1` | Smart/Cheap/Fast triangle weights |

Profile validation and migration:
- `isProfile` in App checks version, name, penalty, openOnly, voice, weights, shares groups/dimensions, and optional `weightMode` / `benchmarkMix`.
- `normalizeLensShares` fills missing dimensions from current weights, preserves saved benchmark values, and sets newly added benchmarks to 0 when a dimension already has saved values.
- In benchmark mode, `normalizeLensShares` rebuilds the hierarchy from `benchmarkMix` and preserves `lastValidBenchmarkMix`; newly added benchmarks start at 0.
- App recomputes `weights` from a valid benchmark mix via `sharesToWeights`.
- `normalizeWeights` converts dimension weights to shares for display.
- Compare list validated against model slugs, max 4.

---

## 14. File map

```
src/
  App.tsx                  app shell, route pages, profile/theme/compare state, compare dock
  main.tsx                 React entry
  index.css                full visual system, responsive, dark, print
  components/
    Brand.tsx              Signal wordmark / mark
    Header.tsx             nav, snapshot, theme, lens button, mobile menu
    Footer.tsx             footer links/sources/snapshot
    ProfileStudio.tsx      onboarding, guided, presets, manual lens, validation, info dialogs
    charts.tsx             volume, ternary, quality-cost, human gap, stability, provider lottery,
                           radar, dimension winners, arena bars, coverage matrix
    ui.tsx                 glyphs, provenance, evidence, score bars, section labels, info tips
  pages/
    Leaderboard.tsx        hero, compact lens bar, full-width board, table, charts, transparency
    ModelPage.tsx          model detail, receipt, provider, operations, calculator, arena
    Compare.tsx            model comparison
    Harnesses.tsx          subscription plans, fit notes, agent stacks
    Method.tsx             methodology and limitations
    Data.tsx               sources, catalogue, coverage, operating methods, exports
  lib/
    benchmarks.ts          dimensions, metrics, provenance, tiers, derive functions
    profiles.ts            presets, shares, validation, resolver, guided blending
    scoring.ts             percentiles, dimensions, overall score, coverage, stability
    operations.ts          task clock, monthly cost, availability, latency
    harnesses.ts           plans, subscription math, fit notes, coding-agent stacks
    models.ts              model/snapshot exports
    format.ts              duration/score/percent/date/currency formatting
    hooks.ts               hash routing, persistence, escape, body lock, copy
    types.ts               Model, scores, providers, snapshot types
  data/
    models.json            95-configuration snapshot
    snapshot.json          source list, date, coverage counts
scripts/
  build-data.cjs           merge raw AA/Arena captures into models.json/snapshot.json
docs/
  current-visuals/         screenshots of current UI
PROJECT_CONTEXT.md         this file
README.md                  short project README
```

---

## 15. Data pipeline

`scripts/build-data.cjs` reads raw captures from `%TEMP%`:

- `aa_models.json`
- `aa_all_models.json`
- `aa_cyber_models.json`
- `aa_initial_5.json`
- `arena_text_latest.json`
- provider JSON files:
  - `aa_providers_deepseek.json`
  - `aa_providers_glm.json`
  - `aa_providers_qwen.json`
  - `aa_providers_mistral.json`

It merges:
- model metadata, creator, release, context, modalities, reasoning flag,
- AA Intelligence Index and expanded benchmark scores,
- Cyber Index and cyber sub-scores,
- Arena overall/category rows,
- cost/tokens/published time,
- speed/TTFT percentiles,
- provider rows and provider cost ranges,
- GDPx scores from a hardcoded mapping (12 models),
- new fields: FrontierCode v1/v2, Terminal-Bench Science, HealthBench, HealthBench Professional, Tau3 Banking, MLCR, LCR, Harvey LAB, Analyst Agent.

Nine modeled benchmarks are **not stored in `models.json`**. They are derived at runtime in `src/lib/benchmarks.ts` from existing snapshot fields, so the formula is auditable and a data rebuild cannot silently replace it. If the raw captures later include official values, replace the `derive` function with a path and change the provenance from `modeled` to the appropriate source class.

Outputs:
- `src/data/models.json`
- `src/data/snapshot.json`

Snapshot:
- `builtAt: 2026-11-10T12:00:00.000Z`
- sources list of 12
- coverage counts.

If rerunning the pipeline, ensure the temp raw captures still exist. GDPx scores are a manual mapping from the SemiAnalysis leaderboard; update them only from the official site.

---

## 16. Known limitations and caveats

- **Prototype data:** This is a frozen future snapshot, not live data. It can go stale.
- **Modeled benchmarks:** ARC-AGI-2, SWE-bench Verified, LiveCodeBench, OSWorld, BFCL v3, SimpleQA, AIME 2026, FACTS Grounding and IFEval are directional proxies derived from other snapshot scores, not official runs. They are labelled Modeled in the catalogue and every brief.
- **New-model rows:** Claude Fable 5.2, Claude Mythos 5.2, Muse Ember and Inkling 2 Small combine vendor launch figures, independent AA results and a few modeled cost/speed estimates. Treat them as a first reading, not a full audit.
- **Migration:** New benchmarks start at 0% in existing saved hierarchy lenses so old benchmark totals are not silently redistributed. New profiles get the Balanced defaults.
- **Task time:** High-effort models can show very long standard-task clocks because TTFT is applied to the initial turn and each tool/command resume. The Method page explains this.
- **TTFT semantics:** TTFT is used as published. If a source’s first-token time includes hidden reasoning, the working-token term can overlap it.
- **GDPx:** 14/32 coverage. Safety classifiers can depress cyber/bio/alignment scores; finance/legal tasks are near-zero. Not directly comparable to GDPval or GDP.pdf.
- **HealthBench Pro:** 10/32 coverage; not clinical validation.
- **Harvey LAB:** 15/32; legal-specific.
- **Tau3 Banking:** 8/32; domain-specific.
- **APEX Agents:** 2/32; very sparse.
- **EnterpriseOps-Gym:** 5/32.
- **GPQA:** 12/32 in this cohort.
- **MMLU-Pro:** 0/32; display only, not scored.
- **K2 Horizon:** zero prices treated as missing, not free.
- **Muse Wonder Full:** null speed/TTFT/cost/published clock; no task clock or monthly cost.
- **Ling 3.1 Flash 1019:** null speed/TTFT; no task clock.
- **Arena:** 10 models unrated; no borrowed scores.
- **DesignArena:** 5 models have no board at all; 27 have at least one. Missing boards stay unrated. The Overall board overlaps the category boards by design.
- **Provider tables:** only 4 models, 58 endpoints; a missing provider table is not one fast endpoint.
- **Harness quotas:** modeled at 5× by default; not vendor promises. Published credits are separate. Kiro credits have no dollar equivalent and are marked not comparable.
- **Coding-agent stacks:** Terminal-Bench 4.0, 330 trials, snapshot 2026-10-06; not the AA Coding Agent Index and not model-only scores.
- **Subscription prices:** list prices checked 3 Nov 2026; taxes, annual discounts, overages, rate limits and fair-use rules are not modeled.
- **GDPx:** only headline scores used, not domain breakdowns.
- **No automated test suite:** build/lint and Playwright browser QA are the current checks.

---

## 17. Current QA evidence

- `npm run build` passes.
- `npm run lint` passes with one pre-existing `Header.tsx` warning.
- No console/page errors in Playwright checks.
- No horizontal overflow at 1440px or 390px.
- Verified:
  - Custom lens validation, resolver, guard and discard.
  - Category/parameter/benchmark gap actions, including partial negative absorption.
  - Guided multi-use-case weights and blocking until 100%.
  - Custom lens reopens in Fine-tune.
  - “Use this lens” closes; “Start a new lens” opens path chooser.
  - Volume weights change ranking; persisted.
  - Ternary weights change position; persisted.
  - Volume chart axes exactly Capability/Cost/Time.
  - Ternary chart renders 25 points, labels, creator lines, hollow open-weight rings.
  - Harnesses page 19 plans, 13 coding-agent stacks, fit notes.
  - Data catalogue 88 signals, 22 sources; 81 scored metrics and 7 display-only.
  - Mobile guided steps 2×2; mobile harness page fits.
  - Direct benchmark mix 30/30/20/20 (FrontierCode/GDPx/AA 3D/Analyst) produces dimension weights Code 30, Agents 50, Spatial 20, all others 0.
  - The resulting model receipt shows Agents 50%, Code 30%, Spatial 20% and the matching contributions.
  - Converting the default Balanced lens to Benchmark mix preserves the 56/25/19 category split and the 3.2% style weight; one-decimal precision keeps small dimensions alive.
  - Changing assistant voice in benchmark mode redistributes style benchmarks without breaking the 100% total.
  - A 12-benchmark blend across 10 dimensions totals 100%, shows 12 active rows under the Active only filter, and produces the expected 10/25/20/18/5/5/7/5/5 dimension weights and receipt.
  - Clear all, Distribute evenly, Recommended, per-row gap action and search work.
  - Invalid mix blocks mode switching and “Use this lens”; guard reports the mix total; discard restores the exact last valid mix.
  - Switching to Category & parameter preserves dimension weights and within-dimension ratios; switching back restores 30/30/20/20.
  - Resolver scales a 95% mix to 100%; mix persists across reload.
  - Benchmark mix mobile layout fits at 390px with no horizontal overflow.
  - The blocking guard is portaled above the modal, stays centered when the long mix editor is scrolled, and focuses “Fix totals now”.
  - Disabled primary buttons are visibly faded; the invalid “Use this lens” state is clear.
  - Data catalogue reports 88 signals: 81 scored + 7 display-only.
  - Cohort is 95 configurations across 35 model families and 22 sources; every published thinking level is a separate row. GPT-6.2 Astra and GPT-6.2 Sol, LisanBench, RWE-bench, Vending-Bench 2, MCP Atlas, LiveBench 2.0, FrontierMemory v1.1, HealthBench, MLCR-AA, VIALS-AA, MKA, IFBench, Global-MMLU-Lite, GameFeel Benchmark v1.5, Gemini 4 Hydrogen, CrossSearch, Claude Fable 5.2, Claude Mythos 5.2, Muse Ember and Inkling 2 Small are added, Kimi K3.1 Pro is updated to open weights, and DesignArena is added as a human-preference source.
  - Coverage: 22 Arena, 26 DesignArena, 14 cyber, 62 spatial (any metric), 4 provider tables, 94 cost, 95 context.
  - Nine modeled benchmarks (ARC-AGI-2, SWE-bench Verified, LiveCodeBench, OSWorld, BFCL v3, SimpleQA, AIME 2026, FACTS Grounding, IFEval) render with Modeled provenance, stated formulas and 32/32 or 23/32 coverage.
  - Benchmark agreement matrix renders 15×15 Pearson correlations, top redundant pairs and top complementary pairs without overflow.
  - Compare head-to-head renders dimension wins, benchmark wins, cost/time/context/evidence edges and a lens-specific verdict.
  - Existing hierarchy profiles migrate safely: newly added benchmarks start at 0, so old benchmark totals stay at 100; hierarchy profiles saved before Design existed get a Design share carved proportionally from the human group, while benchmark-mode profiles keep Design at 0 so the saved mix stays at 100.
  - Method page reports 81 scored metrics from 88 catalogued signals and renders nine provenance cards including Independent and Modeled.
  - The default lens still totals 56/25/19; Design sits inside the human group at 16% of it (4% of the total score).
  - Header nav includes Lens; `/lens` renders two mode cards, the inline dense editor and the 62-row benchmark mix; no overflow at 1440px or 390px.
  - Leaderboard rail stays sticky at scrollY 1112: sticky panel top 86px, rail height 1865px; light and dark themes both show the Benchmark lens CTA and no blank column.
  - Lens cover includes the Weight benchmarks directly link; the rail includes the Benchmark lens CTA. Both land on `/lens?mode=benchmarks`, which auto-switches a valid hierarchy lens into Benchmark mix without a loop.

---

## 18. Future redesign checklist

A visual redesign must preserve:

### Functionality
- All seven routes and path formats (including `/lens`); legacy hash links still rewrite.
- Profile persistence/migration.
- Three-level lens and all totals.
- Direct benchmark mix mode, derived hierarchy and `lastValidBenchmarkMix` discard.
- Nine modeled benchmarks with visible provenance, formulas and caveats.
- Safe migration that adds new benchmarks at 0 to existing hierarchy profiles.
- Benchmark agreement matrix and Compare head-to-head.
- Gap actions, resolver, blocking guard, discard.
- Guided/preset/manual paths and multi-use-case weights.
- Voice, coverage penalty, open-weights filter.
- Compare tray (max 4), model links, chart tabs.
- Model calculator and provider selection.
- Data exports.
- Harness plan comparison and model fit notes.
- Coding-agent stack table.

### Methods and meaning
- Exact percentile, dimension, overall, coverage and penalty formulas.
- Benchmark weights and default shares.
- Direct benchmark mix → hierarchy derivation and `S_mix = Σ(g_m × p_m) ÷ Σ(g_m)`.
- The rule that a zero-weight group/parameter still has internal shares totaling 100 but contributes 0.
- Modeled benchmark formulas and the rule that they are directional proxies, never official runs.
- Agreement-matrix correlation is descriptive, not causal; head-to-head wins are lens-specific.
- Task-clock formula and assumptions.
- Monthly cost tiers and list-price caveat.
- Availability definition (coverage, not uptime).
- Subscription effective-cost and break-even formulas.
- GDPx and new-benchmark caveats.
- Missing data never zero.

### Charts
- Volume field: Capability/Cost/Time, weights, weighted geometric mean, measures, scale, light/shadow/texture.
- Ternary: Smart/Cheap/Fast, weights, dot size, hollow open weights, creator lines, labels, tooltip.
- Quality × cost, human gap, rank stability, provider lottery, radar, dimension winners, Arena bars, coverage matrix, subscription bars, agent stacks.

### UX
- First-class **Lens** route and header nav item.
- Dedicated Lens page with two large mode cards: Categories & parameters | Benchmark mix.
- **Benchmark lens** CTA at the top of the Leaderboard rail and **Weight benchmarks directly** link in the lens cover.
- Big validation alert, disabled progression, guard, explicit fix/discard.
- Sticky manual footer with "Use this lens" primary and "Start a new lens" secondary.
- Manual mode switch: Category & parameter | Benchmark mix.
- Sticky full-height Leaderboard rail with a visible rule/background; no blank column beneath the sidebar.
- Benchmark mix summary with Distribute evenly, Recommended and Clear all.
- Derived category split is read-only in benchmark mode.
- Modeled provenance badge and caveat on every modeled benchmark.
- Benchmark agreement matrix with redundant/complementary pair lists.
- Compare head-to-head with dimension/benchmark wins and practical edges.
- No blank sidebar column.
- Lens receipt / useful rail content; sidebar shows a direct benchmark mix card in benchmark mode.
- Mobile 2×2 guided steps, card table, horizontal chart scroll.
- Light/dark themes and editorial visual language.

### Visual language to preserve or deliberately replace
- Signal name and tagline.
- Serif editorial headlines, mono technical labels, acid accent, paper/ink palette.
- Numbered section labels, hairline borders, data-dense cards.
- Chart grid/axis styling and accessible focus/hover states.
- The current screenshots in `visuals/` are the visual baseline.

---

## 19. Cumulative user requirements / decisions

These are the user’s explicit asks across the project:

1. Transparent, tunable leaderboard with explicit formulas and provenance.
2. Category and sub-parameter percentages must total 100; no automatic redistribution.
3. Invalid totals must be prominent and block progression; resolve or discard explicitly.
4. Gap indicators and per-row gap actions so the user never has to calculate remainders.
5. Speed must be modelled as task time including TTFT, reasoning/decode, tools, commands, retries and provider variance.
6. Missing-data penalty must be explained clearly with formula and examples.
7. Custom manual lenses must not be ignored by guided onboarding.
8. “What do you use AI for?” must support multiple boxes with weights.
9. Sidebar must not leave a blank empty column.
10. Manual completion must be obvious: “Use this lens” primary, “Start a new lens” secondary.
11. 3D volume field must use only Capability, Cost and Time; no human/code/etc. axes.
12. Volume axes must have adjustable weights so time/cost can be de-emphasised.
13. 3D blocks must be larger, lit, shadowed, textured, shaded and have a 0–100 scale/ruler.
14. Add a Smart/Cheap/Fast ternary chart with weights, lens-based capability, nice graphics.
15. Add more high-quality benchmarks with descriptions and informed default weights, still customisable.
16. Add GDPx with careful, accurate headline data and caveats.
17. Add coding-agent data, not just models.
18. Add subscription-vs-API comparison across as many harnesses as possible.
19. Add harness fit notes for models, e.g. DeepSeek → DSH for budget, Claude Code/Codex for complex capability.
20. Future redesign must lock in all functionality, methods, descriptions, visuals and charts.
21. Allow every benchmark to be weighted directly as a global share, e.g. FrontierCode 2.0 30% · GDPx 30% · AA 3D 20% · Analyst Agent 20%, with totals, validation and gaps.
22. Keep adding more high-quality benchmarks and comparisons, without breaking existing lenses.
23. Any modeled benchmark must be explicitly labelled, with its derivation and caveat visible.
24. The benchmark lens must be easy to notice and navigate from the site, not buried inside a modal.
25. The Leaderboard sidebar must not leave a blank column beneath its content; the rail must stay useful and visible while the board scrolls.
26. Keep the cohort current when new models ship: update model rows, sources, coverage counts, snapshot date and docs together.

---

## 20. Current screenshots

These are the visual baseline at the time of writing. They live in `visuals/`.

### Leaderboard
![Leaderboard hero](visuals/leaderboard-hero.png)
![Leaderboard board](visuals/leaderboard-board.png)
![Leaderboard new models](visuals/leaderboard-new-models.png)
![Leaderboard DesignArena models](visuals/leaderboard-designarena-models.png)
![Leaderboard sidebar fixed](visuals/leaderboard-sidebar-fixed.png)
![Leaderboard direct benchmark mix](visuals/leaderboard-direct-mix.png)

### Lens page
![Lens page](visuals/lens-page.png)
![Lens benchmark mix](visuals/lens-benchmark-mix.png)
![Lens Design dimension](visuals/lens-design-dimension.png)
![Lens page mobile](visuals/lens-page-mobile.png)

### Model page
![Model DesignArena radar](visuals/model-designarena-radar.png)

### Charts
![Volume field](visuals/chart-volume.png)
![Ternary map](visuals/chart-ternary.png)

### Profile studio
![Profile start](visuals/profile-start.png)
![Profile manual](visuals/profile-manual.png)
![Profile guided](visuals/profile-guided.png)
![Profile invalid](visuals/profile-invalid.png)
![Profile guard](visuals/profile-guard.png)
![Benchmark mix top](visuals/benchmark-mix-top.png)
![Benchmark mix many](visuals/benchmark-mix-many.png)
![Benchmark mix](visuals/benchmark-mix.png)
![Benchmark mix invalid](visuals/benchmark-mix-invalid.png)
![Benchmark mix guard](visuals/benchmark-mix-guard.png)
![Benchmark mix mobile](visuals/benchmark-mix-mobile.png)

### Harnesses
![Harnesses hero](visuals/harnesses-hero.png)
![Harness plans](visuals/harnesses-plans.png)
![Harness fit](visuals/harnesses-fit.png)
![Agent stacks](visuals/harnesses-agent-stacks.png)

### Data, Method, Compare
![Data catalogue](visuals/data-catalog.png)
![Data sources updated](visuals/data-sources-updated.png)
![DesignArena source](visuals/data-designarena-source.png)
![Benchmark agreement matrix](visuals/data-agreement-matrix.png)
![Method task time](visuals/method-task-time.png)
![Method provenance](visuals/method-provenance.png)
![Compare practicalities](visuals/compare-practical.png)
![Compare head to head](visuals/compare-head-to-head.png)
![Compare radar with design](visuals/compare-radar-design.png)

### Dark and mobile
![Dark leaderboard](visuals/dark-leaderboard.png)
![Dark sidebar fixed](visuals/dark-sidebar-fixed.png)
![Mobile leaderboard](visuals/mobile-leaderboard.png)
![Mobile harnesses](visuals/mobile-harnesses.png)

---

## 21. Change log (high-level)

- Built the initial Signal leaderboard, charts, Method, Data, Compare and Model pages.
- Added explicit lens shares, 100% validation, resolver and close guard.
- Replaced output speed with modelled task time and provider ranges.
- Added subscription-equivalent monthly costs, availability and latency bands.
- Added guided onboarding, presets, manual editor, multi-use-case weights and custom-lens persistence.
- Added gap actions at category, parameter, benchmark and use-case levels.
- Added benchmark-level weights and benchmark briefs.
- Added FrontierCode 2.0, Terminal-Bench Science, LCR, HealthBench Pro, Analyst Agent, Harvey LAB, Tau3 Banking.
- Added GDPx with 12 cohort scores and caveats.
- Added Harnesses page with 19 plans, 13 harnesses, subscription math, fit notes and 13 Terminal-Bench 4.0 stack results.
- Rebuilt the volume field to Capability/Cost/Time with weights, measures, scale, gradients, shadows and texture.
- Added the Smart/Cheap/Fast ternary map with weights, creator lines, dot sizing and open-weight rings.
- Added the “Use this lens” / “Start a new lens” completion footer.
- Added the direct benchmark mix editor: global shares for all 62 scored benchmarks, any subset active, one-decimal precision, Active only filter, derived hierarchy, Clear all / Distribute evenly / Recommended, mix validation, guard text and exact discard restoration.
- Added the sidebar direct-mix card and top-benchmark lens cover in benchmark mode.
- Portaled the blocking guard above the modal and added a visible disabled-button state, so long editors cannot hide the guard or make a blocked action look active.
- Added nine modeled high-quality benchmarks: ARC-AGI-2, SWE-bench Verified, LiveCodeBench, OSWorld, BFCL v3, SimpleQA, AIME 2026, FACTS Grounding and IFEval, with Modeled provenance, formulas and caveats.
- Added the benchmark agreement matrix to Data and the head-to-head matchup to Compare.
- Added safe migration so new benchmarks start at 0 in existing saved hierarchy lenses and do not break their 100% totals.
- Added a first-class **Lens** route and header nav item with a dedicated Lens page, two large mode cards and the inline dense editor.
- Added a **Benchmark lens** CTA at the top of the Leaderboard rail and a **Weight benchmarks directly** link in the lens cover.
- Fixed the Leaderboard sidebar gap: the grid rail now stretches to the full board height, the sticky panel stays in view, and the column has a full-height rule/background.
- Added Claude Fable 5.2, Claude Mythos 5.2, Muse Ember and Inkling 2 Small; updated Kimi K3.1 Pro to open weights; refreshed the snapshot to 10 Nov 2026 with 32 models and 12 sources.
- Added the Design dimension and six DesignArena human-preference boards (Overall, Website, Web Apps, Full-Stack, Game Dev, 3D Design) with scores for 27 models; added a 13th source, migration for pre-Design profiles and a Design coverage tile.
- Fixed the sidebar blank column, mobile guided-step clipping, footer snapshot date and several copy/units issues.

---

**End of context.**
