# Changelog

All notable changes to Signal are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/). Snapshot dates and source dates are recorded separately from repository release dates.

## [2.0.1] - 2027-01-01

### Changed

- **Generous architectural margins:** tightened `--shell-max` to `1240px` with `clamp(20px, 4.2vw, 48px)` outer horizontal padding so content stays cleanly framed away from viewport edges.
- **Atmospheric Dark Opening Stage:** layered sapphire-cobalt/emerald ambient mesh, subtle radial-masked precision dot matrix, luminous gradient display typography, elevated dark-glass Podium card with cobalt halo, pillar-tinted Feature Guidance cards with `38×38` gradient-framed icon containers, and tactile gradient primary CTA depth.
- **Authentic Lab Emblems:** upgraded `CreatorGlyph` with iconic geometric SVG brand marks (Anthropic double-slant `A\`, OpenAI 6-lobe knot, Google Gemini 4-point star, DeepSeek whale/wave, Meta infinity, Mistral stepped M, xAI slash, Alibaba/Qwen faceted prism, Kimi crescent+star, MiniMax waveform, NVIDIA eye-arc, Z AI bolt, AWS cube, Thinking Machines rings) paired with curated signature brand hues per lab.

### Fixed

- **Complete `/compare` visual overhaul:** compact `ModelCombobox` button width, aligned empty slots (`03 + Add a model`), non-wrapping inline `↗` arrows across cards/matchup/radar legend, framed `HeadToHead` fighter cards, 3-column `head-to-head__edges` summary cards, equal-height radar section, separated swatch dots, 2-line stacked dimension headers, aligned single-row score bar + trophy cells, and emerald `BEST` pills with subtle highlight wash.

## [2.0.0] - 2027-01-01

### Added

- **Complete Signal v2 visual and UX redesign (Swiss Precision Index):** replaced ~20k lines of legacy stacked CSS with a modular 8-file architecture under `src/styles/` (`tokens.css`, `base.css`, `shell.css`, `components.css`, `pages.css`, `charts.css`, `polish.css`, `coverage.css`).
- **Flagship Opening Stage (`SignalStage`):** 2-column entry stage pairing product thesis, primary CTAs, and snapshot KPIs with a live interactive **Podium Card** (Gold `#1` SVG radial `ScoreDial`, Silver `#2`, Bronze `#3`, live pillar breakdown, `Private only` toggle, and instant preset switcher).
- **Feature Guidance Strip (`FeatureGuideStrip`):** 4-card interactive strip highlighting **Custom Lens Studio**, **Direct Benchmark Mix**, **Private Benchmarks Only**, and **Compare & Harnesses** directly above the full cohort table.
- **Bespoke lab emblems and precision SVG gauge:** minimalist geometric SVG marks in `CreatorGlyph` for major model creators (Anthropic, OpenAI, Google, DeepSeek, Meta, Mistral, SpaceXAI, Alibaba, Kimi, MiniMax, NVIDIA, Z AI, Amazon, Thinking Machines) with 2-letter monograms for remaining labs, plus a precision SVG radial `ScoreDial` and framed `BrandMark`.
- **Two calibrated themes:** Obsidian Precision (dark default) and Swiss Paper & Cobalt (light alternate) with Manrope Variable and JetBrains Mono Variable (`tabular-nums`).

### Changed

- Updated `Footer` to display `v2.0.0`, GitHub repository link, and direct link to latest release notes.
- Rebuilt `/method` navigation into a sleek horizontal single-row sticky bar with corrected wide-left/narrow-right layout (`1fr 300px`).
- Balanced `/model/:slug` operating stat strip to a crisp `3×2` grid with zero orphan cells.
- Updated `docs/assets/leaderboard.png`, `README.md`, and `docs/DESIGN.md` for Signal v2.0.0.
- Motion tokens follow GPU-only easing (`--ease-out`, `--ease-drawer`) with full `prefers-reduced-motion` support and zero animation on `CommandPalette`.

### Fixed

- Fixed pre-existing `oxlint` `set-state-in-effect` warning in `Header.tsx` (now 0 warnings, 0 errors).
- Fixed desktop mobile-menu visibility, Lens Studio drawer header/padding, `/lens` `Private benchmarks only` switch spacing, `/compare` card stat grid and centered `VS` order, `Benchmark mix` search input border overlap, `ProfileStudio` guided card layout, Ledger group header alignment, chart tooltip styling, `/data` Coverage Heatmap styling, and sticky header bleed-through.
- Cleaned all pre-existing literal `?` encoding placeholders in `src/pages/Data.tsx` and `src/lib/benchmarks.ts`.
- Added `.vercel` and `.env*` to `.gitignore`.

## [1.1.0] - 2026-12-22

### Added

- 20 model configurations: Claude Opus 5.6 (Max, Xhigh, High, Medium, Low), Claude Sonnet 5.6 (Max, Xhigh, High, Medium, Low), Gemini Helium (Xhigh, High, Medium, Low, Minimal), Kimi K3.2 Flash, Muse Glimmer 1.5 Xhigh, SubQ Savant 1.5 and Muse Ember 1.1 Xhigh/High.
- Fresh AA model-page and evaluation-page rows for existing and new models, including HealthBench, MKA, GDPval, FrontierPhysics, ATLAS-Finance-AA, MMMU-Pro, Cyber and VIALS values.
- LMArena snapshot 20 December 2026 with 39 matched configurations: Gemini Helium (xHigh), Mistral 5 Flash (max), Mistral 5 Nano (max) and the Muse Ember 1.0 (Max) rename.
- DesignArena coverage expanded to 55 configurations with Gemini Helium, Muse Glimmer 1.5, Claude Opus 5.6 (Game Dev) and Claude Sonnet 5.6 (Game Dev).
- LiveBench 20261216 table refresh with Claude Opus 5.6, Claude Sonnet 5.6 and Gemini Helium, bringing coverage to 45 models.
- GDPx public headline rows for Claude Opus 5.6 (33.7), Claude Sonnet 5.6 (22.1) and DeepSeek V4.1 Flash 1214 (6.5).

### Changed

- Ling 3.2 Flash now carries its published AA Intelligence Index v5.1 value (29.5).
- AA refresh updated metadata and scores for the existing cohort; 103 of 154 rows now carry a fresh index.
- GDPx public list grew to 14 rows; DeepSeek V4.1 Flash 1017 left the public list and its older value was cleared.
- Refreshed DesignArena ratings and filled Mistral 5 Flash/Nano Overall, Website, Game Dev and 3D boards.
- Updated snapshot metadata, source dates, caveats, documentation and package version to 1.1.0.

### Excluded

- GPT-6.3 Astra (Max, Default System Prompt) special prompt variant.
- GPT-Ada (OpenAI Voyager invite-only preview), Seed 2.2 Turbo and INTELLECT-4 (no supported AA, LMArena text or DesignArena rows yet).
- GPT-Live-1.2 (realtime voice/video) and GPT-6.2 Cyber (security-specific).

## [1.0.0] - 2026-12-22

### Added

- Public GitHub repository with full application source, data snapshot, scripts and docs.
- Project documentation: `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `docs/ARCHITECTURE.md`, `docs/DATA.md`, `docs/DESIGN.md`, `docs/PRODUCT.md` and archived design handoff.
- GitHub Actions CI workflow for lint, data validation and production build.
- `scripts/validate-data.mjs` checks model and snapshot counts, unique slugs, score field types, source metadata, retired Vending-Bench fields and `vercel.json` model rewrite coverage.
- Issue templates for bugs, feature requests and data corrections, pull request template and Dependabot configuration.
- Current live screenshot and merged `.gitignore`, `.editorconfig`, `.gitattributes` and `.nvmrc` settings.
- Package metadata, repository links and `validate` script in `package.json`.

### Changed

- Root `vercel.json` is regenerated by `scripts/postbuild-seo.mjs` on every build; CI fails if the committed file drifts from the model cohort.
- Documentation moved into `docs/`; old design handoff and visuals archived under `docs/archive/`.
- Repository settings now target a PR-based workflow on `main` with required CI checks.

### Included snapshot

- Live snapshot dated 18 December 2026: 134 configurations, 26 creators, 38 open-weight configurations, 92 signals, 26 sources, 15 dimensions and 9 modeled proxies.

## [0.9.0] - 2026-12-18

### Added

- Artificial Analysis Intelligence Index v5.1 support and refreshed model pages.
- FrontierPhysics, ATLAS-Finance-AA, AA-CalendarBench and Terminal-Bench 4.1 metrics.
- GPT-6.3 Astra (Max, Xhigh, High, Medium, Low), Muse Ember 1.1 Max, DeepSeek V4.1 Flash 1214 (Max, High), Mistral 5 Flash and Nano Max, Solar Mini 4.5 and Nex N3-Flash-Preview Max.
- LMArena snapshot for 15 December 2026, DesignArena coverage for 51 configurations, LiveBench 2.0 release 20261216, FrontierMemory Letta Dream rows, RWE-bench results dated 12 December 2026 and GDPx public top 11 rows.
- New source cards and data-page notes for FrontierPhysics, ATLAS-Finance-AA, AA-CalendarBench and GDPx.

### Changed

- AutomationBench-AA upgraded to 1.5 and GDP.pdf to v1.1 descriptions and samples.
- AA-retired models keep their cohort rows but carry no Intelligence Index v5.1 value instead of a mixed v5.0 index.
- Root rewrite configuration verified against all sitemap routes.

### Removed

- Vending-Bench 2 metric, values, source card and bundle field after Andon Labs retired the benchmark in December 2026.
- Stale `vendingBench2` field from every model record.

### Fixed

- Root `vercel.json` now stays in sync with all 134 model routes; 35 model URLs previously fell back to the generic shell.
- Removed the retired Vending-Bench 2 field from the live bundle.
- DesignArena and FrontierMemory name matching gaps corrected in the external merge pass.

## [0.8.0] - 2026-12-07

### Added

- December model and score refresh, Ling 3.2 Flash, cyber, GPQA and Tau3 gap fills.
- Immersive design polish across the board, header, model page ground, hero trace, lens control, mobile table and sticky desktop table header.

### Fixed

- Unsupported sticky header experiment removed before the final sticky implementation.
- Mobile score visibility and lens label wrapping tightened.

## [0.7.0] - 2026-11-28

### Added

- November model releases, including remaining effort variants.
- Sanzo Wada combination 133 palette.
- Expanded Inkling and Tencent Hy4 Flash coverage.

### Changed

- Pruned special-case rows and unranked sparse records.

## [0.6.0] - 2026-11-19

### Added

- GPT-6.2 Astra and GPT-6.2 Sol at every published effort.
- Gemini 4 Neon, Ramp SWE-Bench v2 and PromptArmor FrontierBreach.
- Date-stamped cyber snapshot and expanded new-release coverage.

### Fixed

- SPA route rewrites exposed at the project root for production.

## [0.5.0] - 2026-11-17

### Added

- LisanBench word-chain benchmark.
- Every published thinking level as a separate catalogue row.
- Latest release coverage refresh through November 17.

## [0.4.0] - 2026-11-15

### Added

- Lens-first entry with three-step visitor introduction, signal trace and replay action.
- Gemini 4 Hydrogen, AfterQuery CrossSearch, GameFeel Benchmark v1.5, FrontierMemory v1.1, LiveBench 2.0 and remaining AA evaluations.
- Xplore RWE-bench, Vending-Bench 2 (later retired) and Scale Labs MCP Atlas.
- Groups, comparison controls and accessibility refinements for narrow screens.

## [0.3.0] - 2026-11-12

### Added

- Path-based routes with build-time route shells, metadata, sitemap and JSON-LD.
- Private-benchmark lens mode.
- Command palette, toast system, sortable leaderboard columns, persisted density, searchable compare combobox, motion and atmosphere.
- Branded social cover and Open Graph/Twitter metadata.
- Vercel Analytics and Speed Insights.

### Changed

- Replaced the earlier Calibration Desk pass with the Mineral Instrument visual system and Instrument Serif display type.
- Simplified the leaderboard to a full-width board with a compact lens bar.

## [0.1.0] - 2026-11-10

### Added

- Initial Signal baseline and Inkling redesign foundation.
- Leaderboard, model pages, compare, method, data, harnesses, profile studio and chart suite.
- Initial data snapshot, scoring model, presets, lenses and provenance model.
