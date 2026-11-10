# DESIGN.md

> This file documents the **incumbent** visual system for the redesign. It is evidence and an
> anti-reference, not the target. The redesign may replace it.

## World

Warm editorial almanac: cream paper, near-black ink, acid-lime accent, serif display, sans body, mono
metadata, thin rules, small caps eyebrows, dense tables, chart-as-argument.

## Tokens

- Paper `#f2efe5`, raised `#faf8f0`, sunk `#e8e3d5`, deep `#ded7c5`.
- Ink `#1a1b15`, ink-2 `#45463a`, ink-3 `#737366`, ink-4 `#98978a`.
- Line `#d3ccba`.
- Acid `#d2f34a`, olive `#5f7738`, teal `#2d7267`, rust `#af5b32`, amber `#ad7628`.
- Dark: paper `#13140e`, raised `#1c1e15`, ink `#f0ecd9`, acid `#d2f34a`.

## Type

- Display: Instrument Serif 400.
- Body/UI: Manrope Variable.
- Metadata: JetBrains Mono Variable.
- Many small sizes, wide tracking on labels, serif display with italic emphasis.

## Layout

- Page shell `min(1440px, 100% - 72px)`.
- Leaderboard hero 1.48fr / 0.52fr.
- Board with a sticky right rail.
- Lens page 1fr / 320px.
- 4-column source cards.
- Dense tables with hairline rules.
- Mobile breakpoints at 1180, 900, 640, 520.

## Components

- Buttons: dark/acid/ghost, small mono labels, 2px radii.
- Chips: outlined, mono, small caps.
- Tables: hairline rows, hover tint, right-aligned numerics.
- Cards: paper-raised, thin border, little shadow.
- Inputs: thin border, paper surface, small mono labels.
- Modal: full-height lens studio with sticky header/footer.
- Charts: SVG, thin strokes, acid/olive/teal/rust/amber, mono labels, editorial captions.

## Motion

- Quiet, 140-220ms transitions.
- Hover lifts, underline draws, chart reveals.
- Reduced-motion support exists.
- No large orchestrated page-load sequence.

## What to preserve

- The receipt and provenance story.
- The lens as a first-class instrument.
- The density of the board.
- The chart-as-argument intent.
- Light and dark mode.
- The calm, editorial tone.

## What to replace

- The specific cream/serif/terracotta/acid-lime formula if it no longer serves the brief.
- The hierarchy and page rhythm.
- The component language and type scale.
- The mobile information architecture.
- The chart styling and labeling.
- The motion language.

## Redesign rule

The incumbent is not a template. The redesign must be a new world, not a reskin.
