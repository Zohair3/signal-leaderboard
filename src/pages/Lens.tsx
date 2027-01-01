import { useEffect, useRef } from 'react'
import {
  ArrowLeft,
  Check,
  LayoutGrid,
  SlidersHorizontal,
  WandSparkles,
} from 'lucide-react'
import { ProfileControls, ProfileSummary } from '../components/ProfileStudio'
import {
  lensIsValid,
  switchWeightMode,
  type Profile,
  type WeightMode,
} from '../lib/profiles'

export function Lens({
  profile,
  onChange,
  onOpenStudio,
  initialMode,
}: {
  profile: Profile
  onChange: (profile: Profile) => void
  onOpenStudio: (start?: 'auto' | 'guided') => void
  initialMode?: 'benchmarks'
}) {
  const mode = profile.shares.weightMode ?? 'hierarchy'
  const blocked = !lensIsValid(profile.shares)
  const switchedRef = useRef(false)

  useEffect(() => {
    if (switchedRef.current) return
    switchedRef.current = true
    if (
      initialMode === 'benchmarks' &&
      !blocked &&
      profile.shares.weightMode !== 'benchmarks'
    ) {
      onChange(switchWeightMode(profile, 'benchmarks'))
    }
  }, [blocked, initialMode, onChange, profile])

  const changeMode = (next: WeightMode) => {
    if (next === mode || blocked) return
    onChange(switchWeightMode(profile, next))
  }

  return (
    <div className="lens-page page-shell">
      <header className="page-hero lens-hero">
        <h1>Lens &amp; benchmark weights</h1>
        <p className="page-hero__deck">
          Tune the category and parameter hierarchy, or switch to Benchmark mix to assign direct
          shares across scored metrics. Every level must total 100% before scores update.
        </p>

        <div className="lens-mode-cards" role="tablist" aria-label="Lens editing mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'hierarchy'}
            className={`lens-mode-card${mode === 'hierarchy' ? ' is-active' : ''}`}
            onClick={() => changeMode('hierarchy')}
            disabled={blocked && mode !== 'hierarchy'}
          >
            <LayoutGrid size={18} strokeWidth={1.7} aria-hidden="true" />
            <span>
              <b>Categories &amp; parameters</b>
              <small>Set group and dimension splits, then tune metrics inside each.</small>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'benchmarks'}
            className={`lens-mode-card${mode === 'benchmarks' ? ' is-active' : ''}`}
            onClick={() => changeMode('benchmarks')}
            disabled={blocked && mode !== 'benchmarks'}
          >
            <SlidersHorizontal size={18} strokeWidth={1.7} aria-hidden="true" />
            <span>
              <b>Benchmark mix</b>
              <small>Give any scored benchmarks a direct share of the total score.</small>
            </span>
          </button>
        </div>
      </header>

      <div className="lens-page__layout">
        <section className="lens-page__editor" aria-label="Lens editor">
          <h2 className="sr-only">Lens editor</h2>
          <ProfileControls
            profile={profile}
            onChange={onChange}
            onOpenAssistant={() => onOpenStudio('guided')}
            dense
            showPresets={false}
            showModeSwitch={false}
          />
          <p className="lens-page__note">
            <Check size={12} aria-hidden="true" />
            Changes save automatically. Every category, parameter, and benchmark total must reach
            100% before rankings recalculate.
          </p>
        </section>

        <aside className="lens-page__summary">
          <ProfileSummary
            profile={profile}
            onOpen={() => onOpenStudio('auto')}
            onTogglePrivate={(privateOnly) => onChange({ ...profile, privateOnly })}
            showBenchmarkLink={false}
            buttonLabel="Open studio"
          />
          <div className="lens-page__links">
            <a href="/" className="button button--dark button--wide">
              <ArrowLeft size={13} aria-hidden="true" />
              Back to leaderboard
            </a>
            <button
              type="button"
              className="button button--ghost button--wide"
              onClick={() => onOpenStudio('guided')}
            >
              <WandSparkles size={13} aria-hidden="true" />
              Guided setup
            </button>
          </div>
          <p className="lens-page__aside-note">
            Presets and guided setup open in the studio drawer while inline controls remain editable here.
          </p>
        </aside>
      </div>
    </div>
  )
}
