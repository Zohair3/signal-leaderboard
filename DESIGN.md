# DESIGN.md — Signal, the Calibration Desk (professional pass)

Supersedes the safety-yellow Calibration Desk. Product truth (data, scoring, routes, chart
measures, caveats) is unchanged. This file documents the current visual system.

## Thesis

Signal is a calm analytical instrument, not a poster and not a trading terminal. The page should
read like a well-made research product: neutral paper, one controlled accent, readable type,
predictable rhythm, and evidence always visible. Distinctive through discipline and detail, not
through spectacle.

## Color

Light theme:

- ground `#F4F4F2` · raised `#FFFFFF` · sunk `#EAEAE7` · deep `#DDDCD7`
- ink `#1A1D23` · ink-2 `#3D4148` · ink-3 `#5F636B` · ink-4 `#8F929A`
- line `#E2E1DC` · strong `#C6C5BF`
- signal / accent `#0F5E57` (deep spruce) · soft `#E2ECE9`
- rust `#B0492F` for the single editorial emphasis phrase, never for status alone

Dark theme:

- ground `#121417` · raised `#1A1D21` · sunk `#0D0F12` · deep `#23262D`
- ink `#E8E7E3` · ink-2 `#C7C6C1` · ink-3 `#98978F` · ink-4 `#63645F`
- line `#26282E` · strong `#393C44`
- signal / accent `#4EA596` · soft `#16302C`

Rules:

- Accent is for action, live state, selected state, links and one emphasis phrase. It is not a
  background wash across whole sections.
- Dark ink surfaces are reserved for: masthead, footer, score receipt, formula card, one quick-pick
  callout, and the closing transparency highlight. Everything else is paper.
- Chart cubes use a single sage/spruce ramp (`--chart-cube-top/front/side`) with a signal outline on
  the leader. Categorical colour is kept for small semantic dots and scatter series only.
- Summary bars (rail, ledger, compare anatomy) use one muted spruce; the dimension dot carries the
  identity. No rainbow bars in tables.

## Type

- Display/UI/body: **Archivo Variable** (400–800), sentence case.
- Data/metadata: **IBM Plex Mono** (400/500/600), tabular figures.
- Page h1: `clamp(34px, 4.2vw, 46px)`; tablet `clamp(38px, 6vw, 46px)`; phone `clamp(40px, 13.8vw, 54px)`.
- Model h1: `clamp(44px, 4.6vw, 64px)`.
- Section h2: 20–44px depending on role; no 90–100px billboards.
- Body 15px / 1.55. Secondary 12–13px.
- **Type floor: no text below 10px.** Mono eyebrows 11–11.5px; table heads 11.5px; metadata 10.5–11px.
  The old 6.5–9px instrument micro-print is retired.
- Uppercase mono labels use 0.04–0.14em tracking; never stack tiny caps for body copy.

## Form

Radius 2px chips/inputs · 3px sm · 4px cards/modules · 6px lg. Borders 1px line; 1.5–2px strong for
section rules. Shadows nearly absent: `--shadow-sm` on paper instruments, `--shadow-lg` only for the
floating compare tray. The page grid is 80px at 1.8% ink — a faint calibration texture, not graph
paper. No decorative glows, gloss, texture overlays or gradient spectacle.

## Layout

- Shell `min(1440px, 100% − 48px)` at desktop; compact gutters on mobile.
- 64px ink masthead in both themes: brand, nav, snapshot date, theme toggle, Lens Studio button.
  At ≤1100px the date and lens profile name hide; at ≤720px the lens label hides.
- Leaderboard: hero copy + paper lens summary; board heading; quick-pick strip; filter deck; paper
  table with raised head and 2px ink rule; sticky paper rail on desktop; rail becomes a toggle panel
  at ≤1080px.
- Lens: hero + two mode cards (active = pale spruce with signal inset); editor sheet; paper summary
  rail; one primary action.
- Model: identity + paper rank card; mono stat strip; radar + dark score receipt; ledger; provenance.
- Compare: hero + four-slot builder; comparison cards fill the row (auto-fit at ≥1200px); head-to-head
  panel; anatomy and benchmark tables; dark trade-off closing band.
- Data: evidence hero, ruled meta strip, source-card catalogue.
- Method: formula instrument (dark), anchor strip, five-step explanation, at-a-glance rail.
- Harnesses: formula card, control strip, plan comparison table.
- Charts: one bordered console; mono segmented tabs; paper plot; readable SVG labels with paper
  halos; right-hand "How to read it" notes.

## Motion

140ms ease on background/color/border/transform for chips, buttons, tabs and cards. Nothing animates
on data change. Hover lifts are 1px at most. `prefers-reduced-motion` removes transitions and lifts.
No parallax, no scroll-jacking, no shimmer.

## Accessibility

- WCAG 2.2 AA text pairs; `--ink-3` is the floor for small secondary text, never `--ink-4`.
- `:focus-visible` = 2px outline with 2px offset everywhere; on ink surfaces the ring switches to
  `#8FD0C2` so it stays visible in light theme.
- Tap targets ≥ 44px on mobile; table rows ≥ 44px; horizontal table/ledger scroll is contained.
- 56/56 route × viewport × theme checks: 0 console errors, 0 horizontal overflow.
- Missing stays missing; LMArena and DesignArena stay separate; Modeled is Modeled.

## Components

Masthead · snapshot tag · lens button · filter chips (active ink; dark theme signal) · paper table
head + zebra · paper rail instrument · paper lens summary · paper model rank card · dark score
receipt · light compare tray · chart console · source cards · evidence strips · method anchor strip ·
mobile drawer.

## Waivers from anti-slop detectors

- 80px calibration grid at 1.8% ink: functional measurement metaphor, not decorative graph paper.
- One inverted transparency card per theme (dark on light, light on dark): deliberate emphasis of the
  "weights are visible" claim, not a random surface.
- Arrow glyphs on source/CTA links: consistent external-link/action affordance.
- No other waivers; the professional pass removed the yellow, the oversized display type, the
  full-height ink rail, the glossy 3D cubes and the rainbow table bars.
