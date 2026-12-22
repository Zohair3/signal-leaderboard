# Design system - Signal, the Mineral Instrument (bone / ink-green / aged brass / patina)

Supersedes the neutral paper/spruce professional pass. Product truth (data, scoring, routes, chart
measures, caveats) is unchanged except for the explicit availability updates: Carbon is marked
publicly available and Muse Wonder Full is subscription-only. This file documents the current visual
system. For current data and architecture, see [DATA.md](DATA.md) and [ARCHITECTURE.md](ARCHITECTURE.md).

## Thesis

Signal is a calm analytical instrument with a distinct palette: bone paper, patina green and aged
brass on a deep ink-green structure. Dark is the default; light is a deliberate alternate. It should feel
like a well-made research product, not a poster, a trading terminal or a generic black-and-white
dashboard. The leaderboard is one ranking among several; the interface must make that pluralism
obvious.

## Color

Light theme:

The palette is a mineral instrument: deep ink-green structure, bone paper, aged brass and patina
celadon. It borrows from laboratory brass, enamel dials and archival paper rather than the default
SaaS blue-grey. The 60-30-10 distribution is explicit: roughly 60% bone/ink-green neutrals, 30% deep
mineral structure, 10% brass and celadon accents.

Light theme — “Bone & Ink”:

- ground `#F2EBDD` · raised `#FAF6EC` · sunk `#E6DECD` · deep `#D9CFBC`
- ink `#101A16` · ink-2 `#2A3832` · ink-3 `#4E5D56` · ink-4 `#56615A`
- line `#DCD3C3` · strong `#C7BBA7`
- signal / action `#2F6F5E` (patina green) · soft `#E3EFE8`
- leader / highlight `#785A25` (dark brass)
- deep mineral structure `#101A16` / `#1A2823`
- inverted surface `#101A16` · inverted ink `#F2EBDD` · inverted accent `#D2AE6D`
- support: rust `#8F4528`, blue `#3C6E8F`, violet `#6D5A82`, rose `#8F4F5A`

Dark theme (default) — “Deep Mineral”:

- ground `#0E1513` · raised `#16201D` · sunk `#080D0B` · deep `#1E2C27`
- ink `#F2EBDD` · ink-2 `#D8D0BF` · ink-3 `#B3AA98` · ink-4 `#9A9284`
- line `#27332E` · strong `#3D4C45`
- signal / action `#A8C6B7` (celadon) · soft `#1C2A25`
- leader / highlight `#D2AE6D` (aged brass)
- deep mineral structure `#080D0B` / `#111A16`
- inverted surface `#F2EBDD` · inverted ink `#101A16` · inverted accent `#8A6A2F`
- support: rust `#D98B6A`, blue `#9DBFD4`, violet `#B9A7C9`, rose `#D4A3A8`

Rules:

- Patina green is action, live, selected and links. Aged brass is the leader/highlight and the primary
  inverted accent on dark panels. Deep ink-green carries structure, depth and the score receipt.
- **Inverted colourism is a rhythm, not a theme flip.** In the dark theme the lens instrument, the
  founder strip and the chart guide become bone panels. In the light theme the same surfaces become
  deep ink-green panels. This is a deliberate foreground/background inversion used to create depth
  and reading rhythm; the rest of the page stays in its own theme.
- Deep mineral surfaces are reserved for: masthead, footer, score receipt, formula card, one
  quick-pick callout, the closing transparency highlight, the light-theme lens/founder/chart-guide
  inversion and the dark-theme transparency card.
- Chart cubes use a celadon ramp (`--chart-cube-top/front/side`) with a brass leader outline.
  Scatter charts keep creator colours as data marks; dark-theme dots get a light outline so they stay
  visible.
- Summary bars (rail, ledger, compare anatomy) use one patina accent; the dimension dot carries the
  identity. No rainbow bars in tables.
- Availability is stated in the Context column and the model operating panel, not repeated as a
  row-level badge. `Public API` and `Subscription only` use the teal/patina support colour when shown
  as status; teal means availability, not open weights.
- Default theme is dark. The inline boot script and the React default both resolve to dark before the
  app paints.
- All foreground/background pairs were checked with axe in both themes; light `ink-4`, `olive`,
  `rust`, `signal` and the dark `ink-4` were tuned to clear WCAG AA on their actual surfaces.

## Type

- Display: **Instrument Serif** (400, regular + italic) for hero h1, page h1, model h1, major section
  h2, lens names, founder name and footer tagline. The italic cut carries the emphasized word.
- UI/body: **Archivo Variable** (400–800), sentence case.
- Data/metadata: **IBM Plex Mono** (400/500/600), tabular figures.
- Hero h1: `clamp(38px, 5vw, 58px)`; page h1: `clamp(32px, 4.2vw, 50px)`; model h1:
  `clamp(44px, 4.6vw, 64px)`; section h2: 20–44px depending on role.
- Body 15px / 1.55. Secondary 12–13px.
- **Type floor: no text below 10px.** Mono eyebrows 11–11.5px; table heads 11.5px; metadata 10.5–11px.
- Uppercase mono labels use 0.04–0.14em tracking; never stack tiny caps for body copy.

## Form

Radius 2px chips/inputs · 3px sm · 4px cards/modules · 6px lg. Borders 1px line; 1.5–2px strong for
section rules. Depth is layered, not glossy: a 1px inner highlight, a soft offset shadow and an
inverted surface carry the hierarchy. `--shadow-sm` sits on paper instruments; `--shadow-md` on the
lens instrument, quick cards on hover and inverted panels; `--shadow-lg` only for the floating
compare tray. The page grid is 80px at 3% patina ink - a faint calibration texture, not graph
paper. No decorative glows, glass, texture overlays or gradient spectacle.

## Layout

- Default theme: dark. Light is available through the masthead toggle and is stored locally.
- Shell `min(1440px, 100% − 48px)` at desktop; compact gutters on mobile.
- 64px deep-metallic-purple masthead in both themes: brand, nav, snapshot date, theme toggle, Lens Studio button.
  At ≤1100px the date and lens profile name hide; at ≤720px the lens label hides.
- Leaderboard: hero copy + compact lens bar (name, three group chips, private-only switch, two
  links); full-width board heading; compact quick-pick strip; filter deck; bone table with raised
  head and 2px ink rule. The full control rail was removed; the board is one full-width column and the
  fine-tune controls live on `/lens` and in the studio. The score-anatomy column is merged into the
  Signal cell as a small contribution bar.
- **Alternate leaderboards:** one switchable panel after the main table with six views — All-round,
  Best value, Fastest, Cheapest, Human-rated, Open weights. Same 154-configuration cohort, same evidence,
  different question. The panel shows one top-five board at a time, not six stacked cards.
- Lens: hero + two mode cards (active = pale lavender with royal inset); editor sheet; paper summary
  rail; one primary action. The editor and the board rail expose a persisted **Private benchmarks only**
  toggle. It scores only controlled or independent held-out suites, provider telemetry and modeled proxies; public
  benchmarks, human votes, prices and specs stay visible but are excluded, and dimensions without
  private evidence drop out while the remaining weights are renormalised.
- Model: identity + paper rank card; mono stat strip; radar + deep-royal score receipt; ledger;
  provenance. Carbon reads `Public API` in the availability panel; Muse Wonder Full reads
  `Subscription only` with `consumer subscription · no public API in snapshot`. Neither uses a
  redundant `PUBLIC` or `Publicly available` row badge.
- Compare: hero + four-slot builder; comparison cards fill the row (auto-fit at ≥1200px); head-to-head
  panel; anatomy and benchmark tables; deep-royal trade-off closing band.
- Data: evidence hero, ruled meta strip, source-card catalogue.
- Method: formula instrument (deep royal), anchor strip, five-step explanation, at-a-glance rail.
- Harnesses: formula card, control strip, plan comparison table.
- Charts: one bordered console; seven mono segmented tabs (Volume field, Smart/cheap/fast,
  Cost/performance, Time/performance, Human gap, Rank stability, Provider lottery); paper plot;
  readable SVG labels with paper halos; right-hand "How to read it" notes.
- Founders: a proper but compact section at the bottom of the leaderboard with an inverted founder
  strip (bone on dark, deep ink-green on light), display name AI_Luffy, X handle `@KlockSmith009`, and
  a follow CTA. The footer
  repeats the X link on every page.

## Motion

One authored moment, then quiet feedback.

- **Focal entrance:** the hero copy enters in a 40-240ms stagger while the signal trace and a single
  low-opacity sheen settle in. It runs once, never on route re-entry.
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
  bone/brass night accent so it stays visible in both themes.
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
theme patina green) · bone table head + zebra · inverted compact lens instrument · paper lens
summary · paper model rank card · deep ink-green score receipt · light compare tray · chart
console with inverted reading guide · switchable alternate-board panel · Carbon public badge ·
inverted founder strip with X link · source cards · evidence strips · method anchor strip · mobile
drawer.

## Component layer — Astryx / Origin / Aceternity / Magic UI

The product now carries a curated component layer inspired by four systems, rebuilt in Signal's
own CSS and tokens rather than pasted as incompatible Tailwind blocks:

- **Command palette** (Origin command / Astryx dialog): `Ctrl/Cmd+K`, grouped search across pages,
  models, benchmarks and actions, roving keyboard selection, focus trap, focus restoration, body lock
  and `aria-activedescendant`.
- **Toasts** (Origin/Astryx feedback): inverted-surface notifications for compare actions, theme
  changes, private-only mode and clipboard actions; `role="status"`, manual dismiss, 4.4s auto-dismiss.
- **Sortable leaderboard table** (Astryx data table): clickable headers for rank, Signal, human, task
  time, cost and context; `aria-sort`; actual model rank remains visible when sorting by another column.
- **Density control** (Astryx toggle-button group): comfortable/compact table rows, persisted locally.
- **Searchable model combobox** (Origin combobox): replaces the native Compare select; keyboard
  navigation, listbox semantics, creator glyphs, rank and score in the option rows.
- **Hero atmosphere** (Aceternity spotlight/beams + Magic grid): pointer-following spotlight, slow
  diagonal beam and masked grid behind the hero, disabled under reduced motion.
- **Bento evidence grid** (Aceternity/Magic bento): wide speed card, two medium evidence cards and a
  wide inverted weights card; pointer spotlight on hover.
- **Source marquee** (Magic marquee): a pause-on-hover/focus strip of evidence sources above the
  footer; reduced motion makes it a static scrollable row.
- **Pointer spotlight cards** (Magic card): quick cards and bento cards light up under the pointer
  without moving data.

## Lens-first entry (13 November 2026)

The home route no longer presents a default leaderboard as if it were the ranking. A first visit
opens a focused lens gate:

- **One statement.** “Every ranking is an answer. What was the question?” sets the product idea
  before any table appears.
- **Three steps, in order.** Manifesto → Method → Lens. The first screen explains the product over a
  full-width signal trace, with no model names, ranks or wheel. The second opens the score anatomy:
  evidence, lens, weighted percentile, coverage adjustment, score receipt. The third shows the six
  curated starting lenses (Build software, Research & analyse, Defend systems, Make visual things,
  Write & think, See the whole field) with capability/human/practical weight bars.
- **No preview leaderboard or preview wheel.** The gate never shows a model ranking or a lens ring.
  The first screen is a signal trace. The board is not shown as authoritative until a lens is chosen.
  The gate can be skipped explicitly with "Skip to board", which keeps the current lens.
- **The signal trace is the visual.** A slow pulse travels across a full-width waveform; it stops
  under reduced motion. The step-two receipt is the distinctive explanatory visual: a bone/ink panel
  that opens the formula instead of hiding it.
- **A persistent receipt.** After choosing, the board carries a lens receipt with the lens name,
  the three group weights, the private-only scoring toggle, Change lens and Benchmark mix. The board
  heading states “This is one lens. Not the ranking.”
- **Calmer hierarchy.** The home hero is now a single-column statement over a full-width signal
  trace, with the current lens in a receipt below. Quick picks move below the table as a board
  readout; the source marquee moves above the footer. The first screen is statement, current lens and
  one action, not a table, four cards, a filter deck or a wheel.
- **Keyboard and screen-reader safe.** The gate is a modal dialog with a focus trap, step-heading
  focus, Escape to go back or skip, body lock, `inert`/`aria-hidden` background and distinct focus
  styles. The board heading receives focus after selection without a visible box.
- **Small-screen safe.** The app no longer has a hard 320px minimum. The entry and board are checked
  at 300, 320, 360 and 390px; headings use `text-wrap: balance`, the hero no longer clips its own
  type, the gate respects safe-area insets, and the source names keep their brand casing.

The 13 November and 18 November data refreshes added GPT-6.2 Astra and GPT-6.2 Sol with all five
published efforts, Gemini 4 Hydrogen, AfterQuery CrossSearch, GameFeel Benchmark v1.5, LiveBench
2.0, FrontierMemory v1.1, the remaining AA evaluations (HealthBench, MLCR-AA, VIALS-AA and MKA,
with IFBench and Global-MMLU-Lite display-only), Xplore RWE-bench, Scale Labs MCP Atlas and
LisanBench, and every published thinking level as a separate catalog row. The 18 December 2026
refresh moved the index to Artificial Analysis Intelligence Index v5.1, added FrontierPhysics,
ATLAS-Finance-AA, AA-CalendarBench and Terminal-Bench 4.1, and retired Vending-Bench 2. Missing
values stay missing. The 22 December 2026 refresh added Claude Opus 5.6, Claude Sonnet 5.6, Gemini
Helium, Kimi K3.2 Flash, Muse Glimmer 1.5, SubQ Savant 1.5 and the remaining Muse Ember 1.1
efforts, and refreshed LMArena, DesignArena, LiveBench and GDPx rows. See [DATA.md](DATA.md) and [CHANGELOG.md](../CHANGELOG.md) for the current
snapshot and data rules.

## Waivers from anti-slop detectors

- 80px calibration grid at 2.8% royal ink: functional measurement metaphor, not decorative graph paper.
- One inverted transparency card per theme (deep ink-green on light, bone on dark): deliberate emphasis
  of the "weights are visible" claim, not a random surface.
- Arrow glyphs on source/CTA links: consistent external-link/action affordance.
- No other waivers; the pass removed the black/white palette, the neutral grey world, the rainbow
  table bars and the glossy chart treatment.
