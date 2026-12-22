# Data, sources and scoring

Signal's current snapshot is dated **22 December 2026**. The canonical files are `src/data/models.json` and `src/data/snapshot.json`; metric definitions and caveats live in `src/lib/benchmarks.ts`. The Data page (`/data`) renders the snapshot metadata, sources and downloads.

## Snapshot summary

| Field | Value |
|---|---:|
| Built at | `2026-12-22T12:00:00.000Z` |
| Model configurations | 154 |
| Creators | 27 |
| Open-weight configurations | 39 |
| Scoring dimensions | 15 |
| Catalogued signals | 92 (85 scored, 7 display-only) |
| Modeled proxies | 9 |
| Sources | 26 |
| LMArena matches | 39 |
| DesignArena configurations | 55 |
| Cyber Index rows | 23 |
| Spatial metric rows | 31 |
| Cost rows | 146 |
| Context rows | 154 |
| Provider configurations | 4 (58 endpoints) |
| Fresh AA Intelligence Index v5.1 rows | 103 |

## What changed on 22 December 2026

### Models added

Twenty configurations were added across six new releases plus two additional Muse Ember 1.1 efforts:

- Claude Opus 5.6: Max, Xhigh, High, Medium, Low (released 21 December)
- Claude Sonnet 5.6: Max, Xhigh, High, Medium, Low (released 21 December)
- Gemini Helium: Xhigh, High, Medium, Low, Minimal (released 18 December)
- Kimi K3.2 Flash (released 21 December)
- Muse Glimmer 1.5: Xhigh (released 18 December; Apache 2.0 open weights)
- SubQ Savant 1.5 (released 21 December; new creator Subquadratic)
- Muse Ember 1.1: Xhigh, High (joining the existing Max row)

### Artificial Analysis refresh

- Re-fetched the current cohort model pages and evaluation pages for 22 December 2026.
- Ling 3.2 Flash now has a published AA Intelligence Index v5.1 value of 29.47 instead of a null index.
- Filled refreshed AA fields across existing and new rows: HealthBench and HealthBench Professional (45/154), MKA (39/154), MLCR-AA (110/154), GDPval (97/154), FrontierPhysics (112/154), ATLAS-Finance-AA (27/154), MMMU-Pro (69/154), Cyber Index (23/154) and VIALS-AA (25/154), plus refreshed base scores such as HLE Diamond, FrontierCode 2.0, Terminal-Bench 4.1, Terminal-Bench Science and AutomationBench-AA.
- 103 of 154 rows carry a fresh AA v5.1 index. The remaining 51 rows either predate the index or were retired from it by AA and stay null on this metric.
- AA marks Claude Opus 5.5, Claude Sonnet 5.5 and several earlier families as deprecated. Their model pages still publish v5.1 index values, so the existing rows keep those published values.

### External sources

- **LMArena:** snapshot 20 December 2026; 39 matched configurations. New anchors were added for Gemini Helium (xHigh), Mistral 5 Flash (max) and Mistral 5 Nano (max). Muse Ember now appears as Muse Ember 1.0 (Max). DeepSeek V4.1 Flash 1017 keeps its older October row because LMArena no longer lists that name. Claude Opus 5.6, Claude Sonnet 5.6, Kimi K3.2 Flash, Muse Glimmer 1.5 and SubQ Savant 1.5 are not yet on the text board.
- **DesignArena:** read 22 December 2026; 55 configurations across six boards. Gemini Helium (Overall 1424, Website 1298, Game Dev 1360, 3D 1463) and Muse Glimmer 1.5 (Overall 1359, Game Dev 1259, 3D 1293) were added. Claude Opus 5.6 (Game Dev 1537) and Claude Sonnet 5.6 (Game Dev 1437) appear on Game Dev only. Mistral 5 Flash and Nano gained Overall, Website, Game Dev and 3D entries. Existing ratings were refreshed.
- **LiveBench 2.0:** release 20261216 table refreshed on 22 December 2026 with Claude Opus 5.6, Claude Sonnet 5.6 and Gemini Helium. Coverage is 45 models; existing rows were unchanged.
- **GDPx (SemiAnalysis):** the public headline list now has 14 rows and 13 are in the cohort. Claude Opus 5.6 leads at 33.7, followed by GPT-6.3 Astra at 29.3 and Claude Sonnet 5.6 at 22.1. DeepSeek V4.1 Flash 1214 enters at 6.5. DeepSeek V4.1 Flash 1017 left the public list and its older value is cleared. GPT-Ada (33.6) appears on the public list but is excluded from the Signal cohort as an invite-only preview.
- **Unchanged on recheck:** FrontierMemory v1.1 (25 rows), Xplore RWE-bench (20 rows, resultsDate 12 December 2026), Scale Labs MCP Atlas, AfterQuery CrossSearch, LisanBench, GameFeel Benchmark v1.5, PromptArmor FrontierBreach and Ramp Labs SWE-Bench v2 retain their prior snapshots.

### Excluded from this cohort

- GPT-6.3 Astra (Max, Default System Prompt): a special prompt variant with no index value, like the earlier Persistent mode.
- GPT-Ada: OpenAI Voyager invite-only preview with no AA model page or public pricing.
- Seed 2.2 Turbo and INTELLECT-4: no AA, LMArena text or DesignArena rows in the supported sources yet.
- GPT-Live-1.2: realtime voice/video model.
- GPT-6.2 Cyber: security-specific release.


## Previous refresh: 18 December 2026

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
| AA Intelligence Index v5.1 | 103 / 154 | 51 rows have no v5.1 index; AA retired earlier models and null is not zero |
| Context window | 154 / 154 | Snapshot spec values |
| Cost | 146 / 154 | List prices and subscription notes; regional/provider differences exist |
| LMArena | 39 / 154 | One anchor effort per family; blind human preference is not correctness |
| DesignArena | 55 / 154 | One family-level entry attached to the highest effort row; preference boards are not correctness tests |
| LiveBench 2.0 overall | 45 / 154 | Highest-effort published configuration; exact matches only |
| FrontierMemory v1.1 | 25 / 154 | Letta Dream rows only; exact configurations |
| Xplore RWE-bench | 20 / 154 | Native harness at stated effort; deterministic verifiers |
| GDPx | 13 / 154 | Public headline list only; GPT-Ada on that list is excluded from the cohort |
| FrontierPhysics | 112 / 154 | New in AA v5.1 at 10% index weight; low scores, private suite |
| ATLAS-Finance-AA | 27 / 154 | Strict pass rate; Claude Opus 5.6 Max leads at 30.7% |
| AA-CalendarBench | 45 / 154 | Pass^5 over 13 scenarios; v0.1 suite |
| CrossSearch | 9 / 154 | Thin specialist pass^3 signal |
| Scale Labs MCP Atlas | 6 / 154 | Thin specialist tool-use signal |
| LisanBench | 29 / 154 | Incomplete Muse Wonder Full run is marked |
| GameFeel Benchmark v1.5 | 11 / 154 | Specialist game-development signal |

## Sources

Snapshot metadata, URLs and license notes are stored in `src/data/snapshot.json`. Source dates reflect the source snapshot used, not the repository build date.

| # | Source | Snapshot | License or terms |
|---:|---|---|---|
| 1 | PromptArmor FrontierBreach | 2026-11-18 | PromptArmor public data |
| 2 | Ramp Labs SWE-Bench v2 | 2026-11-18 | Ramp Labs public data |
| 3 | Artificial Analysis Intelligence Index v5.1 | 2026-12-22 | Artificial Analysis data terms |
| 4 | Artificial Analysis expanded benchmark suite | 2026-12-22 | Artificial Analysis data terms |
| 5 | BenchFlow FrontierPhysics | 2026-12-22 | BenchFlow / Artificial Analysis terms |
| 6 | Handshake AI ATLAS-Finance-AA | 2026-12-22 | Handshake AI / Artificial Analysis terms |
| 7 | AA-CalendarBench v0.1 | 2026-12-22 | Artificial Analysis data terms |
| 8 | Artificial Analysis model pages (gap fill) | 2026-12-22 | Artificial Analysis data terms |
| 9 | GDPx (SemiAnalysis) | 2026-12-22 | SemiAnalysis GDPx terms |
| 10 | Artificial Analysis Cyber Index v1 | 2026-12-22 | Artificial Analysis data terms |
| 11 | Artificial Analysis provider benchmarks | 2026-11-03 | Artificial Analysis data terms |
| 12 | Terminal-Bench Science | 2026-12-22 | Terminal-Bench public benchmark terms |
| 13 | OpenAI HealthBench Professional | 2026-10-31 | OpenAI HealthBench terms |
| 14 | Arena text leaderboard (style-controlled) | 2026-12-20 | CC BY 4.0 |
| 15 | Anthropic Claude Fable 5.2 and Mythos 5.2 | 2026-11-09 | Anthropic terms |
| 16 | Meta Muse Ember | 2026-11-09 | Meta terms |
| 17 | Thinking Machines Inkling 2 Small | 2026-11-05 | Thinking Machines terms |
| 18 | Moonshot Kimi K3.1 Pro weights | 2026-11-05 | Moonshot open-weights licence |
| 19 | DesignArena (Intelligence.ai) | 2026-12-22 | DesignArena terms |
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
