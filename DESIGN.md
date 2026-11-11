# DESIGN.md — Signal, the Calibration Desk (pastel blue / yellow / metallic purple)

Supersedes the neutral paper/spruce professional pass. Product truth (data, scoring, routes, chart
measures, caveats) is unchanged except for the explicit Carbon availability update. This file
documents the current visual system.

## Thesis

Signal is a calm analytical instrument with a distinct palette: pastel blue and pastel yellow on a
dark metallic purple structure. Dark is the default; light is a deliberate alternate. It should feel
like a well-made research product, not a poster, a trading terminal or a generic black-and-white
dashboard. The leaderboard is one ranking among several; the interface must make that pluralism
obvious.

## Color

Light theme:

- ground `#F4F8FF` · raised `#FCFDFF` · sunk `#E7EFFF` · deep `#D6E3FF`
- ink `#241A38` · ink-2 `#44355E` · ink-3 `#66547F` · ink-4 `#7A6A96`
- line `#DCE7FA` · strong `#C2D3F0`
- signal / accent `#4F6BED` (pastel blue, darkened for light-surface contrast) · soft `#E6EEFF`
- deep metallic purple structure `#241A38` / `#33254A`
- pastel support: blue `#9FC2FF`, yellow `#FFE08A`, sky `#8FD8FF`, violet `#C4A7FF`, rose `#F9A8D4`

Dark theme (default):

- ground `#171120` · raised `#221A33` · sunk `#0F0B17` · deep `#2E2342`
- ink `#F4F0FF` · ink-2 `#D8CCF5` · ink-3 `#B7A9D6` · ink-4 `#9A8ABF`
- line `#322747` · strong `#4A3A63`
- signal / accent `#9FC2FF` (pastel blue) · soft `#2A2440`
- deep metallic purple structure `#0F0B17` / `#1A1329`
- pastel support: yellow `#FFE08A`, sky `#8FD8FF`, violet `#C4A7FF`, rose `#F9A8D4`

Rules:

- Pastel blue is the action, live, selected and link colour. Pastel yellow is the highlight and
  leader accent. Dark metallic purple carries structure.
- Deep metallic purple surfaces are reserved for: masthead, footer, score receipt, formula card, one
  quick-pick callout, the closing transparency highlight and the founder card. Everything else is
  pastel paper.
- Chart cubes use a pastel blue ramp (`--chart-cube-top/front/side`) with a pastel yellow leader
  outline. Scatter charts keep creator colours as data marks; dark-theme dots get a light outline so
  they stay visible.
- Summary bars (rail, ledger, compare anatomy) use one muted blue accent; the dimension dot carries
  the identity. No rainbow bars in tables.
- The Carbon `PUBLIC` badge and `Publicly available` status use the teal support colour; teal means
  availability, not open weights.
- Default theme is dark. The inline boot script and the React default both resolve to dark before the
  app paints.

## Type

- Display/UI/body: **Archivo Variable** (400–800), sentence case.
- Data/metadata: **IBM Plex Mono** (400/500/600), tabular figures.
- Page h1: `clamp(34px, 4.2vw, 46px)`; tablet `clamp(38px, 6vw, 46px)`; phone `clamp(40px, 13.8vw, 54px)`.
- Model h1: `clamp(44px, 4.6vw, 64px)`.
- Section h2: 20–44px depending on role; no 90–100px billboards.
- Body 15px / 1.55. Secondary 12–13px.
- **Type floor: no text below 10px.** Mono eyebrows 11–11.5px; table heads 11.5px; metadata 10.5–11px.
- Uppercase mono labels use 0.04–0.14em tracking; never stack tiny caps for body copy.

## Form

Radius 2px chips/inputs · 3px sm · 4px cards/modules · 6px lg. Borders 1px line; 1.5–2px strong for
section rules. Shadows nearly absent: `--shadow-sm` on paper instruments, `--shadow-lg` only for the
floating compare tray. The page grid is 80px at 3% pastel blue ink — a faint calibration texture, not
graph paper. No decorative glows, gloss, texture overlays or gradient spectacle.

## Layout

- Default theme: dark. Light is available through the masthead toggle and is stored locally.
- Shell `min(1440px, 100% − 48px)` at desktop; compact gutters on mobile.
- 64px deep-metallic-purple masthead in both themes: brand, nav, snapshot date, theme toggle, Lens Studio button.
  At ≤1100px the date and lens profile name hide; at ≤720px the lens label hides.
- Leaderboard: hero copy + compact lens bar (name, three group chips, private-only switch, two
  links); full-width board heading; compact quick-pick strip; filter deck; pastel table with raised
  head and 2px ink rule. The full control rail was removed; the board is one full-width column and the
  fine-tune controls live on `/lens` and in the studio. The score-anatomy column is merged into the
  Signal cell as a small contribution bar.
- **Alternate leaderboards:** one switchable panel after the main table with six views — All-round,
  Best value, Fastest, Cheapest, Human-rated, Open weights. Same 32-model cohort, same evidence,
  different question. The panel shows one top-five board at a time, not six stacked cards.
- Lens: hero + two mode cards (active = pale lavender with royal inset); editor sheet; paper summary
  rail; one primary action. The editor and the board rail expose a persisted **Private benchmarks only**
  toggle. It scores only controlled held-out suites, provider telemetry and modeled proxies; public
  benchmarks, human votes, prices and specs stay visible but are excluded, and dimensions without
  private evidence drop out while the remaining weights are renormalised.
- Model: identity + paper rank card; mono stat strip; radar + deep-royal score receipt; ledger;
  provenance. Carbon carries a teal `Publicly available` badge and a `Public API` availability label.
- Compare: hero + four-slot builder; comparison cards fill the row (auto-fit at ≥1200px); head-to-head
  panel; anatomy and benchmark tables; deep-royal trade-off closing band.
- Data: evidence hero, ruled meta strip, source-card catalogue.
- Method: formula instrument (deep royal), anchor strip, five-step explanation, at-a-glance rail.
- Harnesses: formula card, control strip, plan comparison table.
- Charts: one bordered console; seven mono segmented tabs (Volume field, Smart/cheap/fast,
  Cost/performance, Time/performance, Human gap, Rank stability, Provider lottery); paper plot;
  readable SVG labels with paper halos; right-hand "How to read it" notes.
- Founders: a proper but compact section at the bottom of the leaderboard with a dark metallic purple
  founder strip, display name AI_Luffy, X handle `@KlockSmith009`, and a follow CTA. The footer
  repeats the X link on every page.

## Motion

140ms ease on background/color/border/transform for chips, buttons, tabs and cards. Nothing animates
on data change. Hover lifts are 1px at most. `prefers-reduced-motion` removes transitions and lifts.
No parallax, no scroll-jacking, no shimmer.

## Accessibility

- WCAG 2.2 AA text pairs; `--ink-3` is the floor for small secondary text, never `--ink-4`.
- `:focus-visible` = 2px outline with 2px offset everywhere; on ink surfaces the ring switches to the
  pastel lavender night accent so it stays visible in both themes.
- Tap targets ≥ 44px on mobile; table rows ≥ 44px; horizontal table/ledger scroll is contained.
- 64/64 route × viewport × theme checks: 0 console errors, 0 horizontal overflow.
- Lighthouse on the live site: SEO 100, Accessibility 100, Best Practices 100 on the root, lens and
  model pages.
- Missing stays missing; LMArena and DesignArena stay separate; Modeled is Modeled.

## SEO and measurement

- Real paths: `/`, `/lens`, `/compare`, `/harnesses`, `/method`, `/data` and `/model/:slug`. Legacy
  `#/...` links are rewritten to their path equivalent on load.
- Build-time route shells carry route-specific title, description, canonical, Open Graph and Twitter
  metadata plus a no-JavaScript summary. `scripts/postbuild-seo.mjs` emits one shell per static route
  and per model, plus a 38-URL sitemap.
- Canonical URL, Open Graph and Twitter `summary_large_image` metadata; 1200×630 social cover.
- `robots.txt`, `sitemap.xml`, web manifest, and `WebSite` / `Person` / `WebApplication` / `WebPage`
  JSON-LD.
- Vercel Web Analytics and Speed Insights are enabled. Custom events cover route views, scroll depth
  (25/50/75/100), chart tabs, filters, theme toggles, lens presets, private-only mode, compare actions,
  search and founder/footer X clicks.
- `vercel.json` rewrites the known paths to their static shells and falls back to `index.html` for
  unknown paths; assets keep their immutable cache path.

## Components

Masthead · snapshot tag · lens button · filter chips (active blue; dark theme pastel blue) · pastel
table head + zebra · paper rail instrument · paper lens summary · paper model rank card · deep
metallic purple score receipt · light compare tray · chart console · switchable alternate-board panel
· Carbon public badge · compact founder strip with X link · source cards · evidence strips · method
anchor strip · mobile drawer.

## Waivers from anti-slop detectors

- 80px calibration grid at 2.8% royal ink: functional measurement metaphor, not decorative graph paper.
- One inverted transparency card per theme (deep royal on light, pastel on dark): deliberate emphasis
  of the "weights are visible" claim, not a random surface.
- Arrow glyphs on source/CTA links: consistent external-link/action affordance.
- No other waivers; the pass removed the black/white palette, the neutral grey world, the rainbow
  table bars and the glossy chart treatment.
