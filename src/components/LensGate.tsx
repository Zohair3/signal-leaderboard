import { useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentType, KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  ArrowRight,
  BookOpen,
  Box,
  Code2,
  PenLine,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { DIMENSIONS } from '../lib/benchmarks'
import { formatDate } from '../lib/format'
import { useEscape, useLockBody } from '../lib/hooks'
import { MODELS, SNAPSHOT } from '../lib/models'
import {
  applyPreset,
  getPreset,
  type PresetId,
  type Profile,
} from '../lib/profiles'
import { computeScores, type ScoreSet } from '../lib/scoring'
import { HeroAtmosphere } from './Atmosphere'
import { BrandMark } from './Brand'
import { LensInstrument } from './LensInstrument'
import { SectionLabel } from './ui'

interface GateLens {
  preset: PresetId
  job: string
  note: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
}

type GatePresetId = GateLens['preset']

const GATE_LENSES: GateLens[] = [
  {
    preset: 'ship-code',
    job: 'Build software',
    note: 'Code, agents and trust.',
    icon: Code2,
  },
  {
    preset: 'research',
    job: 'Research & analyse',
    note: 'Reasoning, knowledge, science.',
    icon: BookOpen,
  },
  {
    preset: 'security',
    job: 'Defend systems',
    note: 'Cyber, reliability, honesty.',
    icon: ShieldCheck,
  },
  {
    preset: 'spatial',
    job: 'Make visual things',
    note: 'Design, 3D, creative taste.',
    icon: Box,
  },
  {
    preset: 'chat',
    job: 'Write & think',
    note: 'Taste, voice, human preference.',
    icon: PenLine,
  },
  {
    preset: 'balanced',
    job: 'See the whole field',
    note: 'Capability, human signal, practicality.',
    icon: Scale,
  },
]

export function LensGate({
  currentLens,
  onChoose,
  onSkip,
  onCustom,
}: {
  currentLens: string
  onChoose: (preset: PresetId) => void
  onSkip: () => void
  onCustom: () => void
}) {
  const [activePreset, setActivePreset] = useState<GatePresetId>('ship-code')
  const backdropRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const previews = useMemo(() => {
    const entries = GATE_LENSES.map((lens) => {
      const profile = applyPreset(lens.preset)
      return [
        lens.preset,
        { profile, scoreSet: computeScores(MODELS, profile) },
      ] as const
    })
    return Object.fromEntries(entries) as Record<
      GatePresetId,
      { profile: Profile; scoreSet: ScoreSet }
    >
  }, [])

  const active = previews[activePreset]

  useLockBody(true)
  useEscape(onSkip, true)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const timer = window.setTimeout(() => panelRef.current?.focus(), 80)
    return () => {
      window.clearTimeout(timer)
      previous?.focus()
    }
  }, [])

  const trapFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return
    const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    if (!focusable?.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="lens-gate" ref={backdropRef}>
      <HeroAtmosphere targetRef={backdropRef} />
      <div
        className="lens-gate__panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lens-gate-title"
        tabIndex={-1}
        onKeyDown={trapFocus}
      >
        <header className="lens-gate__top">
          <BrandMark compact />
          <span className="lens-gate__meta">
            Independent model index · Snapshot {formatDate(SNAPSHOT.builtAt.slice(0, 10))}
          </span>
          <button type="button" className="lens-gate__skip" onClick={onSkip}>
            Skip with {currentLens}
            <ArrowRight size={13} />
          </button>
        </header>

        <div className="lens-gate__body">
          <div className="lens-gate__copy">
            <SectionLabel index="00">Signal · model intelligence</SectionLabel>
            <h1 id="lens-gate-title">
              Every ranking is an answer.
              <br />
              <em>What was the question?</em>
            </h1>
            <p className="lens-gate__deck">
              Signal ranks {MODELS.length} frontier models against the work you actually do. Pick a
              lens — the board re-ranks itself around your priorities. No universal score. No hidden
              default.
            </p>
            <div className="lens-gate__steps">
              <span>
                <b>01</b> Pick a lens
              </span>
              <span>
                <b>02</b> Watch the board re-rank
              </span>
              <span>
                <b>03</b> Open every claim
              </span>
            </div>
          </div>

          <div className="lens-gate__visual">
            <div className="lens-gate__visual-head">
              <span className="eyebrow">Live preview</span>
              <span>Top three under this lens</span>
            </div>
            <LensInstrument
              profile={active.profile}
              results={active.scoreSet.results}
              label="Preview lens"
              note="Hover a lens to see the top three change. Choose it to set the board."
              facts={`${MODELS.length} models · ${DIMENSIONS.length} dimensions`}
              size="lg"
            />
          </div>
        </div>

        <div className="lens-gate__choices">
          <div className="lens-gate__choices-head">
            <span className="eyebrow">Choose what matters</span>
            <span>Six starting points. Tune every weight later.</span>
          </div>
          <div className="lens-gate__grid">
            {GATE_LENSES.map((lens) => {
              const Icon = lens.icon
              const preset = getPreset(lens.preset)
              const selected = activePreset === lens.preset
              return (
                <button
                  type="button"
                  key={lens.preset}
                  className={`lens-choice${selected ? ' is-active' : ''}`}
                  onMouseEnter={() => setActivePreset(lens.preset)}
                  onFocus={() => setActivePreset(lens.preset)}
                  onClick={() => onChoose(lens.preset)}
                  aria-label={`Choose the ${preset.name} lens: ${lens.job}`}
                >
                  <span className="lens-choice__head">
                    <span className="lens-choice__icon" aria-hidden="true">
                      <Icon size={15} />
                    </span>
                    <span className="lens-choice__kicker">{preset.kicker}</span>
                  </span>
                  <b>{lens.job}</b>
                  <small>{lens.note}</small>
                  <span className="lens-choice__action">
                    Set lens
                    <ArrowRight size={11} />
                  </span>
                </button>
              )
            })}
          </div>
          <div className="lens-gate__foot">
            <span>
              {MODELS.length} models · {DIMENSIONS.length} dimensions · 58 endpoints · Snapshot{' '}
              {formatDate(SNAPSHOT.builtAt.slice(0, 10))}
            </span>
            <button type="button" className="lens-gate__custom" onClick={onCustom}>
              <Sparkles size={13} />
              Build a custom lens
              <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
