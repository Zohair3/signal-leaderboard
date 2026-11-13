import type { CSSProperties } from 'react'
import { GROUP_META } from '../lib/benchmarks'
import { formatPct, formatScore } from '../lib/format'
import {
  GROUP_DIMENSIONS,
  GROUP_ORDER,
  scoringWeights,
  type Profile,
} from '../lib/profiles'
import type { ScoredModel } from '../lib/scoring'

function groupValues(profile: Profile) {
  const weights = scoringWeights(profile)
  return GROUP_ORDER.map((id) => ({
    id,
    ...GROUP_META[id],
    value: GROUP_DIMENSIONS[id].reduce(
      (sum, dimensionId) => sum + weights[dimensionId],
      0,
    ),
  }))
}

export function LensGroupChips({
  profile,
  className,
}: {
  profile: Profile
  className?: string
}) {
  const groups = groupValues(profile)

  return (
    <div className={`lens-group-chips${className ? ` ${className}` : ''}`}>
      {groups.map((group) => (
        <span className="lens-group-chip" key={group.id}>
          <i style={{ background: group.color }} aria-hidden="true" />
          {group.short}
          <b>{formatPct(group.value, 0)}</b>
        </span>
      ))}
    </div>
  )
}

export function LensInstrument({
  profile,
  results,
  label = 'Your lens',
  note,
  facts,
  subline,
  showTop = true,
  size = 'md',
}: {
  profile: Profile
  results: ScoredModel[]
  label?: string
  note?: string
  facts?: string
  subline?: string
  showTop?: boolean
  size?: 'lg' | 'md'
}) {
  const groups = groupValues(profile)
  const capability = groups[0].value
  const human = groups[1].value
  const ring = `conic-gradient(from -90deg, ${GROUP_META.capability.color} 0 ${capability}%, ${GROUP_META.human.color} ${capability}% ${capability + human}%, ${GROUP_META.operations.color} ${capability + human}% 100%)`
  const top = results.slice(0, 3)

  return (
    <div
      className={`lens-instrument lens-instrument--${size}`}
      style={{ '--lens-ring': ring } as CSSProperties}
      role="group"
      aria-label={`${label}: ${profile.name}`}
    >
      <div className="lens-instrument__stage">
        <span className="lens-instrument__crosshair lens-instrument__crosshair--x" aria-hidden="true" />
        <span className="lens-instrument__crosshair lens-instrument__crosshair--y" aria-hidden="true" />
        <span className="lens-instrument__orbit lens-instrument__orbit--outer" aria-hidden="true" />
        <span className="lens-instrument__orbit lens-instrument__orbit--ticks" aria-hidden="true" />
        <span className="lens-instrument__orbit lens-instrument__orbit--inner" aria-hidden="true" />
        <span className="lens-instrument__weights" aria-hidden="true" />
        <span className="lens-instrument__pointer" aria-hidden="true" />
        <div className="lens-instrument__core">
          <span className="lens-instrument__label">{label}</span>
          <strong className="lens-instrument__name">{profile.name}</strong>
          <span className="lens-instrument__rule" aria-hidden="true" />
          {showTop ? (
            <ol
              className="lens-instrument__top"
              aria-label={`Top three models under the ${profile.name} lens`}
            >
              {top.map((result) => (
                <li key={result.model.slug}>
                  <span className="lens-instrument__rank">
                    {String(result.rank).padStart(2, '0')}
                  </span>
                  <i
                    className="lens-instrument__dot"
                    style={{ background: result.model.creator.color }}
                    aria-hidden="true"
                  />
                  <span className="lens-instrument__model">{result.model.name}</span>
                  <b>{formatScore(result.score)}</b>
                </li>
              ))}
              {!top.length && <li className="lens-instrument__empty">No models in this view.</li>}
            </ol>
          ) : (
            <p className="lens-instrument__subline">{subline}</p>
          )}
        </div>
      </div>
      <div className="lens-instrument__caption">
        {note && <span>{note}</span>}
        {facts && <span className="lens-instrument__facts">{facts}</span>}
      </div>
      <LensGroupChips profile={profile} />
    </div>
  )
}
