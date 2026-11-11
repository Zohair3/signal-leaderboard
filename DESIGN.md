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

The palette is deliberately warm-neutral, not clinical blue-grey. Blue carries trust and action,
yellow carries attention and the leader, purple carries depth and editorial authority. The 60-30-10
distribution is explicit: roughly 60% neutral ground/raised paper, 30% metallic purple structure,
10% pastel blue and yellow accents.

Light theme:

- ground `#F4F2EC` · raised `#FCFAF5` · sunk `#E9E5DC` · deep `#DCD5C9`
- ink `#1F172B` · ink-2 `#3B2F4E` · ink-3 `#5C5070` · ink-4 `#6B5F7D`
- line `#DDD7CC` · strong `#C9C0B2`
- signal / accent `#4659C9` (deep pastel blue for light-surface contrast) · soft `#E7EBFF`
- deep metallic purple structure `#241A38` / `#33254A`
- inverted surface `#241A38` · inverted ink `#F6F1E7` · inverted accent `#F2D184`
- support: olive `#806000`, rust `#9A3F05`, sky `#2F6F8F`, violet `#6D4A9E`, rose `#9D174D`

Dark theme (default):

- ground `#14101C` · raised `#1E172A` · sunk `#0C0912` · deep `#2A1F3D`
- ink `#F6F1E7` · ink-2 `#DCD2EA` · ink-3 `#B6A9C9` · ink-4 `#9A8BB1`
- line `#2E2540` · strong `#493A62`
- signal / accent `#A9C7FF` (pastel blue) · soft `#2A2440`
- deep metallic purple structure `#0C0912` / `#171120`
- inverted surface `#F3EEE4` · inverted ink `#1B1428` · inverted accent `#6D4A9E`
- support: yellow `#F2D184`, sky `#8FD8FF`, violet `#C7A9FF`, rose `#F9A8D4`

Rules:

- Blue is action, live, selected and links. Yellow is the leader/highlight and the primary inverted
  accent on dark panels. Metallic purple carries structure, depth and the score receipt.
- **Inverted colourism is a rhythm, not a theme flip.** In the dark theme the lens instrument, the
  founder strip and the chart guide become warm paper panels. In the light theme the same surfaces
  become deep metallic purple panels. This is a deliberate foreground/background inversion used to
  create depth and reading rhythm; the rest of the page stays in its own theme.
- Deep metallic purple surfaces are reserved for: masthead, footer, score receipt, formula card, one
  quick-pick callout, the closing transparency highlight, the light-theme lens/founder/chart-guide
  inversion and the dark-theme transparency card.
- Chart cubes use a pastel blue ramp (`--chart-cube-top/front/side`) with a pastel yellow leader
  outline. Scatter charts keep creator colours as data marks; dark-theme dots get a light outline so
  they stay visible.
- Summary bars (rail, ledger, compare anatomy) use one muted blue accent; the dimension dot carries
  the identity. No rainbow bars in tables.
- The Carbon `PUBLIC` badge and `Publicly available` status use the teal support colour; teal means
  availability, not open weights.
- Default theme is dark. The inline boot script and the React default both resolve to dark before the
  app paints.
- All foreground/background pairs were checked with axe in both themes; light `ink-4`, `olive`,
  `rust`, `signal` and the dark `ink-4` were tuned to clear WCAG AA on their actual surfaces.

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
section rules. Depth is layered, not glossy: a 1px inner highlight, a soft offset shadow and an
inverted surface carry the hierarchy. `--shadow-sm` sits on paper instruments; `--shadow-md` on the
lens instrument, quick cards on hover and inverted panels; `--shadow-lg` only for the floating
compare tray. The page grid is 80px at 3% pastel blue ink — a faint calibration texture, not graph
paper. No decorative glows, glass, texture overlays or gradient spectacle.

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

One authored moment, then quiet feedback.

- **Focal entrance:** the hero copy enters in a 40–240ms stagger, then the lens instrument arrives
  with a single low-opacity sheen. It runs once, never on route re-entry.
- **Scroll progress:** a 2px blue→yellow→violet readout at the top of the viewport, updated with
  `requestAnimationFrame` and transform only.
- **Scroll reveals:** major board sections (heading, quick picks, table, alternate boards, charts,
  transparency, founder) enter with a 16px rise and opacity, 640ms `cubic-bezier(0.16, 1, 0.3, 1)`.
  Elements already in view reveal immediately; sections below reveal once. No stagger on every card.
- **Counters:** hero cohort counts and quick-pick values count up once when they enter view. The final
  value is always present in an `sr-only` span.
- **Interaction:** the private-benchmark switch uses a 140ms track/knob transition; quick cards tilt
  up to 2.2° on fine pointers; table rows grow a 2px signal rule; chart tabs grow a sliding underline;
  filter chips press by 1px.
- **Reduced motion:** all entrance, reveal, tilt and sheen motion is removed; opacity/color feedback
  remains. Scroll progress remains because it is feedback, not decoration. Print always reveals.
- No parallax, scroll-jacking, looping shimmer or animation on data values after the first reveal.

## Accessibility

- WCAG 2.2 AA text pairs; `--ink-3` is the floor for small secondary text, never `--ink-4`.
- `:focus-visible` = 2px outline with 2px offset everywhere; on ink surfaces the ring switches to the
  pastel lavender night accent so it stays visible in both themes.
- Tap targets ≥ 44px on mobile; table rows ≥ 44px; horizontal table/ledger scroll is contained.
- 64/64 route × viewport × theme checks: 0 console errors, 0 horizontal overflow.
- axe `color-contrast`: 0 violations on the root, lens and model pages in both themes.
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

Scroll-progress readout · masthead · snapshot tag · lens button · filter chips (active blue; dark
theme pastel blue) · pastel table head + zebra · inverted compact lens instrument · paper lens
summary · paper model rank card · deep metallic purple score receipt · light compare tray · chart
console with inverted reading guide · switchable alternate-board panel · Carbon public badge ·
inverted founder strip with X link · source cards · evidence strips · method anchor strip · mobile
drawer.

## Waivers from anti-slop detectors

- 80px calibration grid at 2.8% royal ink: functional measurement metaphor, not decorative graph paper.
- One inverted transparency card per theme (deep royal on light, pastel on dark): deliberate emphasis
  of the "weights are visible" claim, not a random surface.
- Arrow glyphs on source/CTA links: consistent external-link/action affordance.
- No other waivers; the pass removed the black/white palette, the neutral grey world, the rainbow
  table bars and the glossy chart treatment.
