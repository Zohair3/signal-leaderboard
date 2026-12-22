# Data, sources and scoring

Signal's current snapshot is dated **18 December 2026**. The canonical files are `src/data/models.json` and `src/data/snapshot.json`; metric definitions and caveats live in `src/lib/benchmarks.ts`. The Data page (`/data`) renders the snapshot metadata, sources and downloads.

## Snapshot summary

| Field | Value |
|---|---:|
| Built at | `2026-12-18T12:00:00.000Z` |
| Model configurations | 134 |
| Creators | 26 |
| Open-weight configurations | 38 |
| Scoring dimensions | 15 |
| Catalogued signals | 92 (85 scored, 7 display-only) |
| Modeled proxies | 9 |
| Sources | 26 |
| LMArena matches | 36 |
| DesignArena configurations | 51 |
| Cyber Index rows | 22 |
| Spatial metric rows | 31 |
| Cost rows | 126 |
| Context rows | 134 |
| Provider configurations | 4 (58 endpoints) |
| Fresh AA Intelligence Index v5.1 rows | 82 |

## What changed on 18 December 2026

### Artificial Analysis

- Moved to **Intelligence Index v5.1**. v5.1 adds FrontierPhysics, upgrades AutomationBench-AA to 1.5 and GDP.pdf to v1.1, and moves Terminal-Bench to 4.1. Scores average about three points lower than v5.0.2 because FrontierPhysics replaces CritPt v2 Hard.
- AA no longer publishes v5.1 index values for earlier or retired models. Those cohort rows remain, with `intelligenceIndex: null`, and stay unrated on the index rather than carrying a v5.0 value forward.
- Added **FrontierPhysics** (BenchFlow / Artificial Analysis; 54 of 56 tasks across nine domains, three runs each), **ATLAS-Finance-AA** (Handshake AI / Artificial Analysis; 100 tasks, three attempts) and **AA-CalendarBench v0.1** (13 scenarios, five runs, Pass^5).
- Added **Terminal-Bench 4.1** as the terminal-bench signal and refreshed AutomationBench-AA and GDP.pdf descriptions and samples.

### Models added

- GPT-6.3 Astra: Max, Xhigh, High, Medium, Low
- Muse Ember 1.1: Max
- DeepSeek V4.1 Flash 1214: Max, High
- Mistral 5 Flash: Max
- Mistral 5 Nano: Max
- Solar Mini 4.5
- Nex N3-Flash-Preview: Max

Excluded releases were law-, health- or voice-specific, non-LLM, experimental or preview-limited, or had no usable published benchmark data.

### External sources

- **LMArena:** snapshot 15 December 2026; 36 matched configurations. Gemini 4 Neon now uses its Xhigh row; new rows added for GPT-6.3 Astra, GPT-6.2 Astra/Sol, Claude Fable 5.2, Gemini 4 Hydrogen, MiniMax-M4, Kimi K3.1 Pro and Muse Ember. DeepSeek V4.1 Flash 1017 keeps its older October row.
- **DesignArena:** 51 configurations across Overall, Website, Web Apps, Full-Stack, Game Dev and 3D Design.
- **LiveBench 2.0:** release 20261216; 42 models covered. Overall uses LiveBench weights: long agentic 2x, coding and design 1.5x, others 1x.
- **FrontierMemory v1.1:** 25 exact matches from Letta Dream rows.
- **Xplore RWE-bench:** results dated 12 December 2026; 20 models; GPT-6.3 Astra Max leads at 76%.
- **GDPx (SemiAnalysis):** only the 11 models on the public headline list are scored; all other models stay null. GPT-6.3 Astra leads at 29.3.
- **Vending-Bench 2:** retired by Andon Labs in December 2026 after GPT-6.2 Astra and GPT-6.3 Astra found a simulation loophole. Removed from scores, metrics, dimension lists, source cards, `snapshot.json` and the bundle.

## Scoring method in brief

- Each published metric value is converted to a 0-100 midrank percentile within the visible cohort. Lower-is-better metrics are oriented before ranking.
- Each dimension averages its available metric percentiles by metric weight.
- Dimension scores combine using the active lens weights. Missing dimensions drop out and remaining weights redistribute.
- Coverage is available dimension weight divided by total active dimension weight. The score applies an explicit missing-data penalty: `rawScore * (coveragePenalty / 100) * (1 - coverage)`.
- A model is rankable at 25% coverage or above. Confidence labels: Strong evidence (85%+), Good evidence (65%+), Thin evidence (45%+), Sparse evidence (below 45%).
- **Private benchmarks only** keeps controlled or independent held-out suites, provider telemetry and modeled proxies; public benchmarks, human votes, prices and specs stay visible but outside the score.

The full mechanics and module map are in [ARCHITECTURE.md](ARCHITECTURE.md). The Method page explains the same rules to readers.

## Current coverage and caveats

| Signal or group | Coverage | Caveat |
|---|---:|---|
| AA Intelligence Index v5.1 | 82 / 134 | AA retired earlier models from the index; null is not zero |
| Context window | 134 / 134 | Snapshot spec values |
| Cost | 126 / 134 | List prices and subscription notes; regional/provider differences exist |
| LMArena | 36 / 134 | One anchor effort per family; blind human preference is not correctness |
| DesignArena | 51 / 134 | One family-level effort where needed; preference boards are not correctness tests |
| LiveBench 2.0 overall | 42 / 134 | Highest-effort published configuration; exact matches only |
| FrontierMemory v1.1 | 25 / 134 | Letta Dream rows only; exact configurations |
| Xplore RWE-bench | 20 / 134 | Native harness at stated effort; deterministic verifiers |
| GDPx | 11 / 134 | Public headline list only; older readings cleared |
| FrontierPhysics | 91 / 134 | New in AA v5.1 at 10% index weight; low scores, private suite |
| ATLAS-Finance-AA | 17 / 134 | Strict pass rate on a narrow finance task |
| AA-CalendarBench | 45 / 134 | Pass^5 over 13 scenarios; new v0.1 suite |
| CrossSearch | 9 / 134 | Thin specialist pass^3 signal |
| Scale Labs MCP Atlas | 6 / 134 | Thin specialist tool-use signal |
| LisanBench | 29 / 134 | Incomplete Muse Wonder Full run is marked |
| GameFeel Benchmark v1.5 | 11 / 134 | Specialist game-development signal |

Nine benchmark names in the catalogue are **modeled proxies** for this frozen cohort: ARC-AGI-2, SWE-bench Verified, LiveCodeBench, OSWorld, BFCL v3, SimpleQA, AIME 2026, FACTS Grounding and IFEval. Their values are derived from snapshot scores with formulas stated in `src/lib/benchmarks.ts`; they are not official runs of those benchmarks. IFBench and Global-MMLU-Lite are display-only because AA publishes no rows for this cohort.

## Sources

Snapshot metadata, URLs and license notes are stored in `src/data/snapshot.json`. Source dates reflect the source snapshot used, not the repository build date.

| # | Source | Snapshot | License or terms |
|---:|---|---|---|
| 1 | PromptArmor FrontierBreach | 2026-11-18 | PromptArmor public data |
| 2 | Ramp Labs SWE-Bench v2 | 2026-11-18 | Ramp Labs public data |
| 3 | Artificial Analysis Intelligence Index v5.1 | 2026-12-18 | Artificial Analysis data terms |
| 4 | Artificial Analysis expanded benchmark suite | 2026-12-18 | Artificial Analysis data terms |
| 5 | BenchFlow FrontierPhysics | 2026-12-18 | BenchFlow / Artificial Analysis terms |
| 6 | Handshake AI ATLAS-Finance-AA | 2026-12-18 | Handshake AI / Artificial Analysis terms |
| 7 | AA-CalendarBench v0.1 | 2026-12-18 | Artificial Analysis data terms |
| 8 | Artificial Analysis model pages (gap fill) | 2026-12-18 | Artificial Analysis data terms |
| 9 | GDPx (SemiAnalysis) | 2026-12-18 | SemiAnalysis GDPx terms |
| 10 | Artificial Analysis Cyber Index v1 | 2026-12-18 | Artificial Analysis data terms |
| 11 | Artificial Analysis provider benchmarks | 2026-11-03 | Artificial Analysis data terms |
| 12 | Terminal-Bench Science | 2026-12-18 | Terminal-Bench public benchmark terms |
| 13 | OpenAI HealthBench Professional | 2026-10-31 | OpenAI HealthBench terms |
| 14 | Arena text leaderboard (style-controlled) | 2026-12-15 | CC BY 4.0 |
| 15 | Anthropic Claude Fable 5.2 and Mythos 5.2 | 2026-11-09 | Anthropic terms |
| 16 | Meta Muse Ember | 2026-11-09 | Meta terms |
| 17 | Thinking Machines Inkling 2 Small | 2026-11-05 | Thinking Machines terms |
| 18 | Moonshot Kimi K3.1 Pro weights | 2026-11-05 | Moonshot open-weights licence |
| 19 | DesignArena (Intelligence.ai) | 2026-12-18 | DesignArena terms |
| 20 | AfterQuery CrossSearch | 2026-11-28 | AfterQuery terms |
| 21 | GameFeel Benchmark v1.5 | 2026-11-13 | GameFeel public data |
| 22 | LiveBench 2.0 | 2026-12-16 | LiveBench public data |
| 23 | FrontierMemory v1.1 | 2026-12-18 | FrontierMemory public data |
| 24 | Xplore RWE-bench | 2026-12-12 | Xplore RWE-bench public data |
| 25 | Scale Labs MCP Atlas | 2026-11-28 | Scale Labs public data |
| 26 | LisanBench | 2026-11-17 | LisanBench public data |

URLs for each source are in `src/data/snapshot.json` and on the Data page.

## Data rules

1. **Exact effort matching.** Base-name rows or a different effort cannot fill another configuration.
2. **No invented values.** Do not estimate or borrow a score, and do not carry a value across a changed benchmark version.
3. **Missing is not zero.** Use `null`; keep measured zeroes as `0`.
4. **One composite version at a time.** Do not mix Intelligence Index versions.
5. **Publish caveats with the data.** Coverage, sample size and source notes belong in `benchmarks.ts`, `Data.tsx` and `snapshot.json`.
6. **Retire cleanly.** When a benchmark is retired, remove its metric, dimension reference, score field, source entry and source card.
7. **Record provenance dates.** Update `snapshot.json` when a source is read or refreshed.

## Refresh checklist

1. Collect the new source rows and record source URL, date and license.
2. Update `src/data/models.json` and `src/data/snapshot.json`.
3. Update metric fields and definitions in `src/lib/types.ts` and `src/lib/benchmarks.ts` when the schema changes.
4. Update source cards and notes in `src/pages/Data.tsx`.
5. Run `npm run validate`, `npm run lint` and `npm run build`.
6. Inspect the built leaderboard ranking, new model pages and `/data`.
7. Add a changelog entry and open a `data/...` pull request.

`scripts/build-data.cjs` is a legacy reference builder that expects local raw capture files not included in this repository. It does not reproduce the current snapshot; edit the committed snapshot files or use a separate data preparation tool.
