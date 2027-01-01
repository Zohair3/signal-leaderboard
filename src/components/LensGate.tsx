import { useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentType, KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  Code2,
  PenLine,
  Scale,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { GROUP_META, METRICS } from '../lib/benchmarks'
import { formatDate } from '../lib/format'
import { useEscape, useLockBody } from '../lib/hooks'
import { MODELS, SNAPSHOT } from '../lib/models'
import {
  GROUP_DIMENSIONS,
  GROUP_ORDER,
  applyPreset,
  getPreset,
  scoringWeights,
  type PresetId,
} from '../lib/profiles'
import { trackEvent } from '../lib/analytics'
import { BrandMark } from './Brand'

type GateStep = 'manifesto' | 'method' | 'lens'

interface GateLens {
  preset: PresetId
  job: string
  note: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
}

const STEPS: GateStep[] = ['manifesto', 'method', 'lens']

const GATE_LENSES: GateLens[] = [
  { preset: 'ship-code', job: 'Build software', note: 'Code, agents and trust.', icon: Code2 },
  { preset: 'research', job: 'Research & analyse', note: 'Reasoning, knowledge, science.', icon: BookOpen },
  { preset: 'security', job: 'Defend systems', note: 'Cyber, reliability, honesty.', icon: ShieldCheck },
  { preset: 'spatial', job: 'Make visual things', note: 'Design, 3D, creative taste.', icon: Box },
  { preset: 'chat', job: 'Write & think', note: 'Taste, voice, human preference.', icon: PenLine },
  { preset: 'balanced', job: 'See the whole field', note: 'Capability, human signal, practicality.', icon: Scale },
]

function lensGroups(preset: PresetId) {
  const profile = applyPreset(preset)
  const weights = scoringWeights(profile)
  return GROUP_ORDER.map((id) => ({
    id,
    color: GROUP_META[id].color,
    value: GROUP_DIMENSIONS[id].reduce((sum, dimensionId) => sum + weights[dimensionId], 0),
  }))
}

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
  const [step, setStep] = useState<GateStep>('manifesto')
  const panelRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const cards = useMemo(
    () =>
      GATE_LENSES.map((lens) => ({
        ...lens,
        meta: getPreset(lens.preset),
        groups: lensGroups(lens.preset),
      })),
    [],
  )

  const modelCount = MODELS.length
  const signalCount = Object.keys(METRICS).length
  const sourceCount = SNAPSHOT.sources.length
  const snapshotDate = formatDate(SNAPSHOT.builtAt.slice(0, 10))
  const stepIndex = STEPS.indexOf(step)

  const goToStep = (next: GateStep) => {
    setStep(next)
    trackEvent('lens_gate_step', { step: next })
  }

  useLockBody(true)
  useEscape(() => {
    if (step === 'manifesto') onSkip()
    else goToStep(step === 'lens' ? 'method' : 'manifesto')
  }, true)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    return () => previous?.focus()
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => headingRef.current?.focus(), 60)
    return () => window.clearTimeout(timer)
  }, [step])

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
    <div className="lens-gate" role="presentation">
      <div
        className="lens-gate__panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="How Signal works"
        tabIndex={-1}
        onKeyDown={trapFocus}
      >
        <header className="lens-gate__top">
          <BrandMark compact />
          <div className="lens-gate__progress" aria-label={`Step ${stepIndex + 1} of 3`}>
            {STEPS.map((item) => (
              <span
                key={item}
                className={`lens-gate__dot${stepIndex >= STEPS.indexOf(item) ? ' is-active' : ''}`}
              />
            ))}
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onSkip}
            aria-label={`Close guide and keep ${currentLens} lens`}
          >
            <X size={16} />
          </button>
        </header>

        <div className="lens-gate__stage">
          {step === 'manifesto' && (
            <div className="lens-gate__intro">
              <h2 ref={headingRef} tabIndex={-1}>
                There is no single best model.
              </h2>
              <p className="lens-gate__deck">
                Signal is an independent lens over {modelCount} model configurations and{' '}
                {signalCount} evidence signals. Change the priorities and every rank recomputes
                from source percentiles in your browser.
              </p>
              <div className="lens-gate__facts">
                <div className="lens-gate__fact">
                  <strong>{modelCount}</strong>
                  <span>Model configurations</span>
                </div>
                <div className="lens-gate__fact">
                  <strong>{signalCount}</strong>
                  <span>Catalogued signals</span>
                </div>
                <div className="lens-gate__fact">
                  <strong>{sourceCount}</strong>
                  <span>Sources ({snapshotDate})</span>
                </div>
              </div>
            </div>
          )}

          {step === 'method' && (
            <div className="lens-gate__method">
              <h2 ref={headingRef} tabIndex={-1}>
                Every score opens to a receipt.
              </h2>
              <p className="lens-gate__deck">
                Each model is scored step by step without hiding missing benchmarks or mixing
                human preference votes with controlled tests.
              </p>
              <div className="lens-gate__anatomy">
                <div className="lens-gate__anatomy-row">
                  <b>Evidence</b>
                  <span>{signalCount} signals from Artificial Analysis, LMArena, DesignArena, GDPx, and independent suites.</span>
                </div>
                <div className="lens-gate__anatomy-row">
                  <b>Your lens</b>
                  <span>Weight Capability, Human signal, and Practicality, or set a direct benchmark mix totaling 100%.</span>
                </div>
                <div className="lens-gate__anatomy-row">
                  <b>Cohort percentile</b>
                  <span>Midrank percentiles (0 to 100) computed across all {modelCount} configurations.</span>
                </div>
                <div className="lens-gate__anatomy-row">
                  <b>Missingness penalty</b>
                  <span>Unreported values stay unrated, never zero. Missing coverage lowers the score transparently.</span>
                </div>
              </div>
            </div>
          )}

          {step === 'lens' && (
            <div className="lens-gate__lenses">
              <h2 ref={headingRef} tabIndex={-1}>
                Pick a starting lens
              </h2>
              <p className="lens-gate__deck">
                Choose what matches your workload. You can switch presets or tune individual
                dimensions at any time.
              </p>
              <div className="lens-gate__grid">
                {cards.map((card) => {
                  const Icon = card.icon
                  return (
                    <button
                      type="button"
                      key={card.preset}
                      className="lens-gate__card"
                      onClick={() => onChoose(card.preset)}
                    >
                      <span className="lens-gate__card-top">
                        <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
                        <span className="tiny-tag">{card.meta.name}</span>
                      </span>
                      <strong>{card.job}</strong>
                      <p>{card.note}</p>
                      <span className="lens-gate__bars" aria-hidden="true">
                        {card.groups.map((group) => (
                          <i
                            key={group.id}
                            style={{ width: `${group.value}%`, background: group.color }}
                          />
                        ))}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <footer className="lens-gate__foot">
          <button
            type="button"
            className="lens-gate__skip"
            onClick={step === 'lens' ? onCustom : onSkip}
          >
            {step === 'lens' ? (
              <>
                <Sparkles size={13} aria-hidden="true" /> Build custom lens
              </>
            ) : (
              'Close guide'
            )}
          </button>
          <div className="lens-gate__foot-actions">
            {step !== 'manifesto' && (
              <button
                type="button"
                className="button button--ghost"
                onClick={() => goToStep(step === 'lens' ? 'method' : 'manifesto')}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                Back
              </button>
            )}
            {step !== 'lens' && (
              <button
                type="button"
                className="button button--dark"
                onClick={() => goToStep(step === 'manifesto' ? 'method' : 'lens')}
              >
                {step === 'manifesto' ? 'How scoring works' : 'Choose a lens'}
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  )
}
