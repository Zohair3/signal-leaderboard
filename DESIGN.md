# DESIGN.md — Signal, the Calibration Desk

Supersedes the warm-editorial-almanac incumbent. Product truth (data, scoring, routes, charts'
measures, caveats) is unchanged; this file documents the replacement visual world.

## Thesis

Signal is a measured instrument on a calibration bench. Cool graphite slate, one safety-yellow
signal accent reserved for decisive action and live state, grotesk display type, mono data, a
graph-paper ground. Distinctive through discipline, not decoration.

## Color

Light: ground `#ECEEE8` (56px graph-paper grid at 8% ink) · raised `#F7F8F4` · sunk `#E1E4DC` ·
deep `#D2D6CB` · ink `#131820` · ink-2 `#39404C` · ink-3 `#5F6773` · ink-4 `#969DA7` ·
line `#D8DBD0` · strong `#B4B8AC`.
Dark: ground `#10151C` · raised `#171E27` · sunk `#0B1016` · deep `#232C38` · ink `#E9ECF1` ·
line `#272F3B` · strong `#3A4554`.
Signal: `#F2C230` — fills, state, focus (dark), never small text on light paper. Text accent on
paper is ink; rust `#C14A21` marks the single emphasised phrase in a page hero.
Data hues: petrol `#1F6F5C` (capability) · ochre `#C07A12` (human) · steel `#3E5C82` (practical) ·
rust/amber/violet/pink for chart series; `--acid` aliases to `--signal` for continuity.

## Type

- Display/UI/body: **Archivo Variable** (wght 400–800). Sentence case. h1 `clamp(52px, 6.5vw, 96px)`,
  line-height 0.95, tracking −0.035em, weight 730. `h1 em` = non-italic with a signal-yellow underline
  band (60% vertical). No serif anywhere — the editorial serif is retired.
- Data/metadata: **IBM Plex Mono** (400/500/600), tabular figures; mono eyebrow labels at 10px /
  0.14em tracking, sentence case preferred over stacked small caps.
- Scale floor: body 15px; mono metadata never below 10px; table headers 10px mono uppercase on ink.

## Form

Radius 2px (chips/inputs) · 3px (sm) · 4px (cards/modules) · 6px (lg). Borders 1px line, 1.5px strong
for emphasis. Shadows nearly absent; one `--shadow-md` for the raised lens module. Surfaces: page →
raised cards → ink modules (masthead, lens module, board table head, verdict blocks). Texture is the
graph-paper ground only; no gradients-as-glow except the lens module's signal-tinted radial.

## Layout

Shell `min(1440px, 100% − 72px)`. 64px ink masthead in both themes (brand, primary nav, snapshot
tag `10 NOV 2026`, theme toggle, Lens Studio signal-yellow button). Leaderboard first screen = two
equal instruments: h1 + deck + actions (left) and the Balanced lens module (right, ink). Board table:
ink header row, mono uppercase heads, zebra `ink-a04`, hover `ink-a08`, score in bold mono. Rail
restyled as spec card. Charts framed as readout panels.

## Motion

140ms ease background/color/border/transform on interactive chips and buttons; 1px active nudge.
Nothing animates on data change. `prefers-reduced-motion` collapses all transitions.

## Accessibility

WCAG 2.2 AA text pairs (signal never used as small text color); ink masthead nav uses `#C9CDD4` on
`#131820` (≥ 7:1). `:focus-visible` = 2px outline (ink on light, signal on dark) with 2px offset on
every interactive element. 56px-friendly tap targets; rows ≥ 44px on mobile. No horizontal overflow at
1440/1024/768/390. Missing stays missing; LMArena and DesignArena stay separate; Modeled is Modeled.

## Components

Masthead · snapshot tag · lens button · filter chips (active = ink fill; dark theme = signal fill) ·
table panel/ink thead/zebra · lens module/ink panel · signal-underline hero emphasis · evidence
strips (source · date · coverage) · chart readout frames · compare tray · mobile nav drawer.

## Waivers from anti-slop detectors

- Graph-paper ground: functional "measurement grid" metaphor at 8% ink, not decorative chrome.
- Left accent borders in ledger/provenance rows (11 warnings): semantic color coding of evidence
  classes; removing them would damage scanability of the receipt.
- Arrow glyphs on source/CTA links: consistent external-link affordance, not ornament.
