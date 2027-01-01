# Design System — Signal v2 (Swiss Precision Index)

Signal v2 replaces the legacy 367 KB stacked CSS system with a modular, high-density analytical design system built around two calibrated themes: **Swiss Paper & Cobalt** (light default) and **Obsidian Precision** (dark alternate).

Product truth is unchanged: same 154-configuration cohort, 15 dimensions, 92 signals, 26 sources, scoring engine, routes, deep links, caveats, and SEO shells.

## Design principles

- **Guided opening stage (`SignalStage`):** `/` opens with a two-column stage pairing the product thesis, primary actions (`Build custom lens`, `Explore the board`, `Walkthrough`), and snapshot KPIs against a live interactive **Podium Card** (`#1` Gold `ScoreDial`, `#2` Silver, `#3` Bronze, contribution bars, `Private only` toggle, and quick preset switcher).
- **Feature guidance strip:** directly below the opening stage, a 4-card interactive strip directs visitors into **Custom Lens Studio**, **Direct Benchmark Mix**, **Private Benchmarks Only**, and **Compare & Harnesses** before the full cohort table.
- **Anti-slop discipline:** no serif italic accent headlines, no numbered `01/02` eyebrow badges, no decorative cursor spotlights/wave/marquee/tilt/CountUp loops, and no `transition: all`.
- **Tabular precision:** all scores, ranks, deltas, costs, times, and percentages use `font-variant-numeric: tabular-nums` in JetBrains Mono Variable.
- **Hairline structure:** 1px crisp borders and stepped surface luminance define hierarchy instead of stacked drop shadows or nested cards.

## Palette

### Light theme — Swiss Paper & Cobalt (default)
- Surfaces: `--bg: #f7f8fa`, `--surface: #ffffff`, `--surface-2: #f1f4f8`, `--surface-3: #e6ebf2`
- Borders: `--border: #e2e7ef`, `--border-strong: #c4cdd9`
- Text: `--ink: #0d131f`, `--ink-2: #334055`, `--ink-3: #556277`
- Primary accent: Cobalt (`--accent: #1d4ed8`)
- Leader gold: `--gold: #9a5d06`
- Lens pillars: Capability `#1d4ed8`, Human `#c26b00`, Practical `#047857`

### Dark theme — Obsidian Precision
- Surfaces: `--bg: #0b0d11`, `--surface: #11141b`, `--surface-2: #161a23`, `--surface-3: #1e2430`
- Borders: `--border: #222834`, `--border-strong: #323b4d`
- Text: `--ink: #f3f5f8`, `--ink-2: #b8c2d1`, `--ink-3: #8c99ae`
- Primary accent: Cobalt (`--accent: #3b82f6`, `--accent-text: #60a5fa`)
- Leader gold: `--gold: #e5b54a`
- Lens pillars: Capability `#60a5fa`, Human `#f59e0b`, Practical `#10b981`

## Typography

- UI and headings: **Manrope Variable** (`--font-sans`), tight `-0.02em` to `-0.03em` tracking on headings, `text-wrap: balance`.
- Data, formulas, shortcuts: **JetBrains Mono Variable** (`--font-mono`), `tabular-nums`.
- Scale: `h1` `1.5rem–1.875rem`, `h2` `1.1875rem–1.375rem`, body `0.9375rem`, tables `0.8125rem–0.875rem`, floor `11px`.

## Architecture (`src/styles/`)

- `tokens.css` — dark/light tokens, typography, radii, shadows, easing curves, chart variable bridge.
- `base.css` — reset, browser surfaces (`::selection`, scrollbars, `:focus-visible`), layout shell, reduced-motion, print.
- `shell.css` — sticky 56px translucent header, mobile nav drawer, floating compare dock, architectural footer with wrapped source chips.
- `components.css` — buttons, form controls, switches, badges, command palette (instant open/close), toasts, combobox, Lens Studio drawer, on-demand guide modal.
- `pages.css` — Leaderboard (command header + inline lens preset strip + docked filter bar + sortable table), Lens, Model detail, Compare, Harnesses, Method, Data.
- `charts.css` — SVG/CSS theme integration for all 8 charts in `src/components/charts.tsx`.
- `polish.css` — inner component grid alignment, drawer header spacing, responsive specificity rules.
- `coverage.css` — complete coverage for `/method`, `/data` Coverage Heatmap, `/compare` takeaways, `/harnesses` value badges, `ModelCombobox`, chart hover tooltips, `ProfileStudio` Guided/Benchmark-mix modes, and subtle dark specular elevation highlights.

## Emblems & gauges (v2.0.0)

- **`BrandMark`:** framed `26×26` precision badge housing three balanced ascending bars in the pillar palette.
- **`CreatorGlyph`:** bespoke minimalist geometric SVG marks for major labs (Anthropic, OpenAI, Google, DeepSeek, Meta, Mistral, SpaceXAI, Alibaba, Kimi, MiniMax, NVIDIA, Z AI, Amazon, Thinking Machines) and 2-letter monograms for remaining creators.
- **`ScoreDial`:** precision SVG radial arc gauge (`viewBox="0 0 100 100"`, rounded stroke cap, animated `stroke-dashoffset`, tabular numeral centered).
- **`/method` navigation:** horizontal single-row sticky TOC bar (`~49px`) paired with a wide-left / sticky-right layout (`minmax(0, 1fr) 300px`).

## Motion & accessibility

- Interactive transitions use explicit properties (`background-color`, `border-color`, `color`, `transform`, `opacity`) at `130–200ms` with `cubic-bezier(0.23, 1, 0.32, 1)`.
- Command palette opens and closes instantaneously with zero animation.
- Buttons respond with subtle `:active { transform: scale(0.98) }`.
- Global `@media (prefers-reduced-motion: reduce)` collapses all transitions and animations.
- Full keyboard navigation, skip link, ARIA live announcements, `aria-sort`, focus-visible rings, and zero horizontal overflow tested from `1440px` down to `390px`.
