# DESIGN.md — Signal, the Calibration Desk (pastel / royal pass)

Supersedes the neutral paper/spruce professional pass. Product truth (data, scoring, routes, chart
measures, caveats) is unchanged except for the explicit Carbon availability update. This file
documents the current visual system.

## Thesis

Signal is a calm analytical instrument with a warmer, more distinctive palette: soft pastel paper,
deep royal structure and bright pastel accents. It should feel like a well-made research product,
not a poster, a trading terminal or a generic black-and-white dashboard. The leaderboard is one
ranking among several; the interface must make that pluralism obvious.

## Color

Light theme:

- ground `#F7F3FF` · raised `#FDFBFF` · sunk `#ECE5FA` · deep `#DDD1F3`
- ink `#1E163D` · ink-2 `#3B2E63` · ink-3 `#5E4F86` · ink-4 `#6F5F94`
- line `#E4DBF5` · strong `#CBBDE7`
- signal / accent `#5B21B6` (royal violet) · soft `#EDE4FF`
- deep royal structure `#1B1238` / `#261A4A`
- pastel support: lilac `#C4B5FD`, peach `#FDBA74`, mint `#86EFAC`, sky `#93C5FD`, butter `#FDE68A`,
  rose `#F9A8D4`
- rust `#B45309` is retired from the editorial heading; the emphasis phrase uses the royal accent.

Dark theme:

- ground `#141026` · raised `#1E1838` · sunk `#0D0A1A` · deep `#2A2350`
- ink `#F4EFFF` · ink-2 `#D8CCF5` · ink-3 `#B3A3D6` · ink-4 `#9A8ABF`
- line `#2C2450` · strong `#443A6B`
- signal / accent `#C4B5FD` (pastel lavender) · soft `#2A1E52`
- deep royal structure `#0D0A1A` / `#1A1333`
- pastel support: peach `#FDBA74`, mint `#86EFAC`, sky `#93C5FD`, butter `#FDE68A`, rose `#F9A8D4`

Rules:

- Royal violet is the action, live, selected and link colour. Pastel lavender is its dark-theme
  counterpart.
- Deep royal surfaces are reserved for: masthead, footer, score receipt, formula card, one quick-pick
  callout, and the closing transparency highlight. Everything else is pastel paper.
- Chart cubes use a pastel lavender ramp (`--chart-cube-top/front/side`) with a royal signal outline
  on the leader. Scatter charts keep creator colours as data marks; dark-theme dots get a light
  outline so they stay visible.
- Summary bars (rail, ledger, compare anatomy) use one muted royal accent; the dimension dot carries
  the identity. No rainbow bars in tables.
- The Carbon `PUBLIC` badge and `Publicly available` status use the teal support colour; teal means
  availability, not open weights.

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
floating compare tray. The page grid is 80px at 2.8% royal ink — a faint calibration texture, not
graph paper. No decorative glows, gloss, texture overlays or gradient spectacle.

## Layout

- Shell `min(1440px, 100% − 48px)` at desktop; compact gutters on mobile.
- 64px deep-royal masthead in both themes: brand, nav, snapshot date, theme toggle, Lens Studio button.
  At ≤1100px the date and lens profile name hide; at ≤720px the lens label hides.
- Leaderboard: hero copy + pastel lens summary; board heading states that this is the all-round board;
  quick-pick strip; filter deck; pastel table with raised head and 2px ink rule; sticky paper rail on
  desktop; rail becomes a toggle panel at ≤1080px.
- **Alternate leaderboards:** six mini-boards after the main table — All-round, Best value, Fastest,
  Cheapest, Human-rated, Open weights. Same 32-model cohort, same evidence, different question.
- Lens: hero + two mode cards (active = pale lavender with royal inset); editor sheet; paper summary
  rail; one primary action.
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

## Motion

140ms ease on background/color/border/transform for chips, buttons, tabs and cards. Nothing animates
on data change. Hover lifts are 1px at most. `prefers-reduced-motion` removes transitions and lifts.
No parallax, no scroll-jacking, no shimmer.

## Accessibility

- WCAG 2.2 AA text pairs; `--ink-3` is the floor for small secondary text, never `--ink-4`.
- `:focus-visible` = 2px outline with 2px offset everywhere; on ink surfaces the ring switches to the
  pastel lavender night accent so it stays visible in both themes.
- Tap targets ≥ 44px on mobile; table rows ≥ 44px; horizontal table/ledger scroll is contained.
- 56/56 route × viewport × theme checks: 0 console errors, 0 horizontal overflow.
- Missing stays missing; LMArena and DesignArena stay separate; Modeled is Modeled.

## Components

Masthead · snapshot tag · lens button · filter chips (active royal; dark theme pastel) · pastel table
head + zebra · paper rail instrument · paper lens summary · paper model rank card · deep-royal score
receipt · light compare tray · chart console · six mini leaderboards · Carbon public badge · source
cards · evidence strips · method anchor strip · mobile drawer.

## Waivers from anti-slop detectors

- 80px calibration grid at 2.8% royal ink: functional measurement metaphor, not decorative graph paper.
- One inverted transparency card per theme (deep royal on light, pastel on dark): deliberate emphasis
  of the "weights are visible" claim, not a random surface.
- Arrow glyphs on source/CTA links: consistent external-link/action affordance.
- No other waivers; the pass removed the black/white palette, the neutral grey world, the rainbow
  table bars and the glossy chart treatment.
