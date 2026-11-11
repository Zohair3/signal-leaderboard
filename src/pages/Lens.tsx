import { useEffect, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LayoutGrid,
  SlidersHorizontal,
  WandSparkles,
} from 'lucide-react'
import { ProfileControls, ProfileSummary } from '../components/ProfileStudio'
import { SectionLabel } from '../components/ui'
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
        <SectionLabel index="01">Lens &amp; benchmarks</SectionLabel>
        <h1>
          Weight what
          <br />
          <em>matters.</em>
        </h1>
        <p className="page-hero__deck">
          This is the benchmark lens. Set the category and parameter hierarchy, or switch to
          Benchmark mix and give any number of scored benchmarks a direct share of the total score.
          Every level must reach 100%; the board updates as soon as it does.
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
            <LayoutGrid size={20} strokeWidth={1.7} />
            <span>
              <b>Categories &amp; parameters</b>
              <small>
                Set the group and parameter split, then tune the benchmarks inside each parameter.
              </small>
            </span>
            <ArrowRight size={15} />
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'benchmarks'}
            className={`lens-mode-card${mode === 'benchmarks' ? ' is-active' : ''}`}
            onClick={() => changeMode('benchmarks')}
            disabled={blocked && mode !== 'benchmarks'}
          >
            <SlidersHorizontal size={20} strokeWidth={1.7} />
            <span>
              <b>Benchmark mix</b>
              <small>
                Give any number of scored benchmarks a global share. The hierarchy is derived.
              </small>
            </span>
            <ArrowRight size={15} />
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
            <Check size={12} />
            Changes are live and auto-saved. Every category, parameter and benchmark total must
            reach 100% before scores update.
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
              <ArrowLeft size={13} />
              Back to the board
            </a>
            <button
              type="button"
              className="button button--ghost button--wide"
              onClick={() => onOpenStudio('guided')}
            >
              <WandSparkles size={13} />
              Guided setup
            </button>
          </div>
          <p className="lens-page__aside-note">
            The guided setup and presets open in the studio. The inline editor keeps the full
            category, parameter and benchmark controls on this page.
          </p>
        </aside>
      </div>
    </div>
  )
}
