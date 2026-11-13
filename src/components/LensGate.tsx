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
} from 'lucide-react'
import {
  DIMENSIONS,
  GROUP_META,
  METRICS,
} from '../lib/benchmarks'
import { formatDate } from '../lib/format'
import { useEscape, useLockBody } from '../lib/hooks'
import { MODELS, SNAPSHOT } from '../lib/models'
import {
  DEFAULT_PROFILE,
  GROUP_DIMENSIONS,
  GROUP_ORDER,
  applyPreset,
  getPreset,
  scoringWeights,
  type PresetId,
} from '../lib/profiles'
import { trackEvent } from '../lib/analytics'
import { HeroAtmosphere } from './Atmosphere'
import { BrandMark } from './Brand'
import { LensInstrument } from './LensInstrument'
import { SectionLabel } from './ui'

type GateStep = 'manifesto' | 'method' | 'lens'

interface GateLens {
  preset: PresetId
  job: string
  note: string
  icon: ComponentType<{ size?: number; strokeWidth?: number }>
}

const STEPS: Array<{ id: GateStep; label: string }> = [
  { id: 'manifesto', label: 'Manifesto' },
  { id: 'method', label: 'Method' },
  { id: 'lens', label: 'Lens' },
]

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

function lensGroups(preset: PresetId) {
  const profile = applyPreset(preset)
  const weights = scoringWeights(profile)
  return GROUP_ORDER.map((id) => ({
    id,
    color: GROUP_META[id].color,
    value: GROUP_DIMENSIONS[id].reduce(
      (sum, dimensionId) => sum + weights[dimensionId],
      0,
    ),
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
  const backdropRef = useRef<HTMLDivElement>(null)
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
  const dimensionCount = DIMENSIONS.length
  const signalCount = Object.keys(METRICS).length
  const sourceCount = SNAPSHOT.sources.length
  const snapshotDate = formatDate(SNAPSHOT.builtAt.slice(0, 10))
  const stepIndex = STEPS.findIndex((item) => item.id === step)

  const goToStep = (next: GateStep) => {
    setStep(next)
    trackEvent('lens_gate_step', { step: next })
  }

  const goBack = () => {
    const next: GateStep = step === 'lens' ? 'method' : 'manifesto'
    goToStep(next)
  }

  useLockBody(true)
  useEscape(() => {
    if (step === 'manifesto') onSkip()
    else goBack()
  }, true)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    return () => previous?.focus()
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => headingRef.current?.focus(), 80)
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
    <div className="lens-gate" ref={backdropRef}>
      <HeroAtmosphere targetRef={backdropRef} />
      <div
        className="lens-gate__panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Signal introduction"
        tabIndex={-1}
        onKeyDown={trapFocus}
      >
        <header className="lens-gate__top">
          <BrandMark compact />
          <div className="lens-gate__progress" aria-label={`Step ${stepIndex + 1} of 3`}>
            {STEPS.map((item, index) => (
              <span
                key={item.id}
                className={step === item.id ? 'is-active' : ''}
                aria-current={step === item.id ? 'step' : undefined}
              >
                <b>{String(index + 1).padStart(2, '0')}</b>
                {item.label}
              </span>
            ))}
          </div>
          <button
            type="button"
            className="lens-gate__skip"
            onClick={onSkip}
            aria-label={`Skip to the board with the ${currentLens} lens`}
            title={`Keep the ${currentLens} lens`}
          >
            Skip <span className="lens-gate__skip-extra">to board</span>
            <ArrowRight size={13} />
          </button>
        </header>

        {step === 'manifesto' && (
          <div className="lens-gate__body lens-gate__body--intro" key="manifesto">
            <div className="lens-gate__copy">
              <SectionLabel>Signal · model intelligence</SectionLabel>
              <h1 ref={headingRef} tabIndex={-1} id="lens-gate-title">
                There is no best model.
                <br />
                <em>
                  Only the best model
                  <br />
                  for your work.
                </em>
              </h1>
              <p className="lens-gate__deck">
                Signal is not another benchmark. It is a lens over {modelCount} frontier models and{' '}
                {signalCount} evidence signals, built to show its work.
              </p>
              <p className="lens-gate__aside">No universal score. No hidden default.</p>
              <div className="lens-gate__actions">
                <button
                  type="button"
                  className="button button--dark"
                  onClick={() => goToStep('method')}
                >
                  See how it works
                  <ArrowRight size={15} />
                </button>
              </div>
              <div className="lens-gate__sources" aria-label="Evidence sources">
                <span>Built on</span>
                <span>Artificial Analysis</span>
                <span>LMArena</span>
                <span>DesignArena</span>
                <span>GDPx</span>
                <span>AfterQuery</span>
              </div>
            </div>
            <div className="lens-gate__visual">
              <LensInstrument
                profile={{ ...DEFAULT_PROFILE, name: 'Your lens' }}
                results={[]}
                showTop={false}
                label="A lens, not a ranking"
                subline="The question comes first."
                note="The lens decides what counts. The board never exists without one."
                facts={`${modelCount} models · ${dimensionCount} dimensions · ${sourceCount} sources`}
                size="lg"
              />
            </div>
          </div>
        )}

        {step === 'method' && (
          <div className="lens-gate__body lens-gate__body--method" key="method">
            <div className="lens-gate__copy">
              <SectionLabel>How Signal works</SectionLabel>
              <h2 ref={headingRef} tabIndex={-1} id="lens-gate-method-title">
                A score is a claim.
                <br />
                <em>We show the claim.</em>
              </h2>
              <p className="lens-gate__deck">
                Signal does not add another leaderboard. It gives you a lens over evidence that
                already exists — and shows every step from source to score.
              </p>
              <div className="lens-gate__proofs">
                <div>
                  <span className="lens-gate__proof-mark" aria-hidden="true" />
                  <h3>Your lens</h3>
                  <p>Capability, human preference and practicality. Set the mix; the board re-ranks.</p>
                </div>
                <div>
                  <span className="lens-gate__proof-mark" aria-hidden="true" />
                  <h3>Every claim</h3>
                  <p>Open the formula, source, sample and date behind any score.</p>
                </div>
                <div>
                  <span className="lens-gate__proof-mark" aria-hidden="true" />
                  <h3>The gaps</h3>
                  <p>Missing evidence stays missing, with a penalty you can inspect.</p>
                </div>
              </div>
              <div className="lens-gate__actions">
                <button
                  type="button"
                  className="button button--dark"
                  onClick={() => goToStep('lens')}
                >
                  Choose your lens
                  <ArrowRight size={15} />
                </button>
                <button type="button" className="text-button" onClick={() => goToStep('manifesto')}>
                  <ArrowLeft size={12} />
                  Back
                </button>
              </div>
            </div>
            <div className="lens-gate__anatomy">
              <div className="gate-anatomy">
                <div className="gate-anatomy__head">
                  <span className="eyebrow">The score, opened</span>
                  <span>Example anatomy</span>
                </div>
                <div className="gate-anatomy__flow">
                  <div className="gate-anatomy__node">
                    <span className="gate-anatomy__kicker">01 · Evidence</span>
                    <b>{signalCount} signals</b>
                    <small>AA · LMArena · DesignArena · GDPx · AfterQuery</small>
                  </div>
                  <span className="gate-anatomy__connector" aria-hidden="true">↓</span>
                  <div className="gate-anatomy__node">
                    <span className="gate-anatomy__kicker">02 · Your lens</span>
                    <b>Capability · Human · Practical</b>
                    <div className="gate-anatomy__weights" aria-hidden="true">
                      <i style={{ width: '43%', background: GROUP_META.capability.color }} />
                      <i style={{ width: '25%', background: GROUP_META.human.color }} />
                      <i style={{ width: '32%', background: GROUP_META.operations.color }} />
                    </div>
                    <small>Every weight is editable.</small>
                  </div>
                  <span className="gate-anatomy__connector" aria-hidden="true">↓</span>
                  <div className="gate-anatomy__node">
                    <span className="gate-anatomy__kicker">03 · Weighted percentile</span>
                    <b>Scored against the {modelCount}-model cohort</b>
                  </div>
                  <span className="gate-anatomy__connector" aria-hidden="true">↓</span>
                  <div className="gate-anatomy__node gate-anatomy__node--penalty">
                    <span className="gate-anatomy__kicker">04 · Coverage adjustment</span>
                    <b>Missing data is shown, not zeroed</b>
                  </div>
                </div>
                <div className="gate-anatomy__result">
                  <span>Signal score</span>
                  <b>+ receipt</b>
                </div>
                <p className="gate-anatomy__foot">Every input opens to its source, sample and date.</p>
              </div>
            </div>
          </div>
        )}

        {step === 'lens' && (
          <div className="lens-gate__body lens-gate__body--lens" key="lens">
            <div className="lens-gate__copy lens-gate__copy--wide">
              <SectionLabel>Set the question</SectionLabel>
              <h2 ref={headingRef} tabIndex={-1} id="lens-gate-lens-title">
                What kind of work do you do?
              </h2>
              <p className="lens-gate__deck">
                Pick a starting lens. Every weight is editable later; the board will re-rank around
                it.
              </p>
              <div className="lens-gate__legend">
                <span>
                  <i style={{ background: GROUP_META.capability.color }} aria-hidden="true" />
                  Capability
                </span>
                <span>
                  <i style={{ background: GROUP_META.human.color }} aria-hidden="true" />
                  Human
                </span>
                <span>
                  <i style={{ background: GROUP_META.operations.color }} aria-hidden="true" />
                  Practical
                </span>
              </div>
            </div>
            <div className="lens-gate__grid">
              {cards.map((card) => {
                const Icon = card.icon
                return (
                  <button
                    type="button"
                    key={card.preset}
                    className="lens-choice"
                    onClick={() => onChoose(card.preset)}
                    aria-label={`Choose the ${card.meta.name} lens: ${card.job}`}
                  >
                    <span className="lens-choice__head">
                      <span className="lens-choice__icon" aria-hidden="true">
                        <Icon size={15} />
                      </span>
                      <span className="lens-choice__kicker">{card.meta.kicker}</span>
                    </span>
                    <b>{card.job}</b>
                    <small>{card.note}</small>
                    <span className="lens-choice__weights" aria-hidden="true">
                      {card.groups.map((group) => (
                        <i
                          key={group.id}
                          style={{ width: `${group.value}%`, background: group.color }}
                        />
                      ))}
                    </span>
                    <span className="lens-choice__action">
                      Set lens
                      <ArrowRight size={11} />
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="lens-gate__foot">
              <button type="button" className="lens-gate__custom" onClick={onCustom}>
                <Sparkles size={13} />
                Build a custom lens
                <ArrowRight size={12} />
              </button>
              <button type="button" className="text-button" onClick={() => goToStep('method')}>
                <ArrowLeft size={12} />
                Back
              </button>
            </div>
          </div>
        )}

        <footer className="lens-gate__meta-foot">
          <span>
            {modelCount} models · {signalCount} signals · {sourceCount} sources · Snapshot{' '}
            {snapshotDate}
          </span>
          <span>No universal score. Every rank is conditional.</span>
        </footer>
      </div>
    </div>
  )
}
