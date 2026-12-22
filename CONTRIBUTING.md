# Contributing to Signal

Thanks for helping improve Signal. This project values transparent data, visible reasoning and changes that can be reviewed from the patch alone.

By participating, you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Setup

Requirements:

- Node.js 22.12 or newer (see `.nvmrc`)
- npm
- Git

```bash
git clone https://github.com/Zohair3/signal-leaderboard.git
cd signal-leaderboard
npm ci
npm run dev
```

Before opening a pull request, run:

```bash
npm run lint
npm run validate
npm run build
```

`npm run build` regenerates `vercel.json` when the model cohort changes. Commit that file with your data change.

## Branch and PR workflow

`main` is protected. Every change goes through a pull request and CI must pass before merge.

1. Sync with `main` and create a focused branch:
   - `feat/...` for features
   - `fix/...` for bug fixes
   - `data/...` for snapshot and benchmark updates
   - `docs/...` for documentation
   - `chore/...` for tooling and maintenance
2. Commit small, coherent changes. Use imperative messages such as `data: add model row` or `fix: sync production rewrites`.
3. Push the branch and open a pull request using the template.
4. Keep the PR description focused on what changed, why and how it was verified. Include screenshots for visual changes.
5. Merge after CI passes and review comments are resolved. Squash or merge commits are accepted; delete the branch after merge.

CI runs `npm run lint`, `npm run validate`, `npm run build` and verifies that generated `vercel.json` matches the committed file.

## Data and benchmark contributions

Signal's credibility depends on exact provenance. Data changes get extra review.

### Required rules

1. **Exact effort matching.** A source row for a base model name or a different reasoning effort cannot fill another configuration. Leave the row unrated when no exact match exists.
2. **No invented values.** Do not estimate a score, borrow a score from another model or carry a value across a changed benchmark version.
3. **Missing is not zero.** Keep `null` for unpublished data. Measured zeroes stay `0`.
4. **No mixed index versions.** When a source moves to a new composite version, use the new version only. Models retired from that index carry `intelligenceIndex: null`.
5. **Record provenance.** Add or update the source entry in `src/data/snapshot.json` with URL, snapshot date and license or terms.
6. **Update caveats.** Coverage numbers, sample sizes and source notes live in `src/lib/benchmarks.ts` and `src/pages/Data.tsx`. Keep them consistent with the data.
7. **Retired benchmarks are removed completely.** Remove the metric definition, dimension reference, model field, source card and source entry. Vending-Bench 2 is the current example.
8. **Keep the snapshot metadata in sync.** `snapshot.modelCount`, `withArena`, `withProviders`, `openWeights` and coverage counts must match `models.json`; `npm run validate` enforces this.

### How to update a snapshot

1. Update `src/data/models.json` and `src/data/snapshot.json`.
2. If metric fields change, update `src/lib/types.ts`, `src/lib/benchmarks.ts`, dimensions and derived-proxy inputs, plus data-page source notes in `src/pages/Data.tsx`.
3. Run `npm run validate` to check data invariants, then `npm run build` to regenerate route shells, the sitemap and `vercel.json`.
4. Run `npm run lint` and review the computed leaderboard rankings on `/` or through `computeScores`.
5. Add a changelog entry and open a `data/...` pull request with source links and dates.

`scripts/build-data.cjs` is a historical reference builder that expects local raw captures. It does not rebuild the current snapshot. The committed files in `src/data/` are canonical.

## Code guidelines

- Use TypeScript and existing components/helpers before adding new abstractions.
- Keep the product rules in `docs/PRODUCT.md` and scoring rules in `docs/ARCHITECTURE.md` and `docs/DATA.md`.
- Do not change scoring semantics, caveats or data labels as a side effect of a visual change.
- Preserve keyboard access, focus behaviour, reduced-motion support and mobile layouts.
- Avoid adding dependencies unless the project already needs the capability or the trade-off is clear in the PR.
- Update documentation when behaviour, routes, data shape or commands change.

## Visual changes

The design system is documented in `docs/DESIGN.md`. For UI changes:

- Check dark and light themes.
- Check desktop and narrow mobile widths.
- Verify keyboard and focus behaviour for dialogs, menus and the command palette.
- Include before/after screenshots in the PR when appearance changes.

## Releases

Maintainers update `CHANGELOG.md` and `package.json` version before tagging a release. Release notes should link the live site, snapshot date and any coverage caveats that changed.

## Questions

Open a GitHub issue for bugs, feature requests or data corrections. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
