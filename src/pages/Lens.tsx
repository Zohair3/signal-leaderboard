import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Link2,
  Lock,
  RotateCcw,
  SlidersHorizontal,
  TriangleAlert,
  WandSparkles,
  X,
} from 'lucide-react'
import { ProfileControls } from '../components/ProfileStudio'
import { CreatorGlyph } from '../components/ui'
import { DIMENSION_BY_ID, GROUP_META, METRICS, type DimensionId } from '../lib/benchmarks'
import { formatPct, formatScore } from '../lib/format'
import {
  DEFAULT_PROFILE,
  GROUP_DIMENSIONS,
  GROUP_ORDER,
  PROFILE_PRESETS,
  VOICE_OPTIONS,
  applyPreset,
  lensIssues,
  lensIsValid,
  lensTotals,
  resetBenchmarkShares,
  resolveLensIssue,
  setBenchmarkShare,
  setDimensionShare,
  setGroupShare,
  setVoice,
  switchWeightMode,
  type Profile,
  type VoiceId,
  type WeightMode,
} from '../lib/profiles'
import type { ScoreSet } from '../lib/scoring'
import { buildShareableLensUrl, type SavedLens } from '../lib/storage'
import { useToast } from '../lib/toast'

export function Lens({
  profile,
  scoreSet,
  savedLenses,
  onChange,
  onSaveLens,
  onDeleteLens,
  onOpenStudio,
  initialMode,
}: {
  profile: Profile
  scoreSet: ScoreSet
  savedLenses: SavedLens[]
  onChange: (profile: Profile) => void
  onSaveLens: (name: string, snapshot: Profile) => void
  onDeleteLens: (id: string) => void
  onOpenStudio: (start?: 'auto' | 'guided') => void
  initialMode?: 'benchmarks'
}) {
  const mode = profile.shares.weightMode ?? 'hierarchy'
  const issues = lensIssues(profile.shares)
  const blocked = !lensIsValid(profile.shares)
  const totals = lensTotals(profile.shares)
  const [expandedDim, setExpandedDim] = useState<DimensionId | null>(null)
  const [saveOpen, setSaveOpen] = useState(false)
  const [saveName, setSaveName] = useState('')
  const { toast } = useToast()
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

  const handleShare = async () => {
    const url = buildShareableLensUrl(profile)
    try {
      await navigator.clipboard.writeText(url)
      toast({
        title: 'Lens link copied',
        description: 'Anyone opening this link loads your exact weights and saves them locally.',
      })
    } catch {
      toast({
        title: 'Shareable URL ready',
        description: url,
      })
    }
  }

  const handleSaveSubmit = () => {
    const label = saveName.trim() || `${profile.name} copy`
    onSaveLens(label, profile)
    setSaveName('')
    setSaveOpen(false)
  }

  const topFive = scoreSet.results.filter((item) => item.rankable).slice(0, 5)
  const groupGap = 100 - totals.groups

  return (
    <div className="lens-page page-shell">
      <header className="lens-wb-head">
        <div className="lens-wb-head__title">
          <div className="lens-wb-head__row">
            <h1>Lens workbench</h1>
            <span className={`lens-status-pill${blocked ? ' is-warn' : ' is-ok'}`}>
              {blocked ? (
                <>
                  <TriangleAlert size={12} aria-hidden="true" />
                  {issues.length} total{issues.length === 1 ? '' : 's'} off 100%
                </>
              ) : (
                <>
                  <Check size={12} aria-hidden="true" />
                  Saved locally · 100%
                </>
              )}
            </span>
          </div>
          <p className="lens-wb-head__sub">
            Tune every category, dimension, and benchmark in one compact view. All changes cache
            automatically for future visits.
          </p>
        </div>

        <div className="lens-wb-head__actions">
          <div className="lens-seg" role="tablist" aria-label="Weighting mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'hierarchy'}
              className={`lens-seg__btn${mode === 'hierarchy' ? ' is-active' : ''}`}
              onClick={() => changeMode('hierarchy')}
              disabled={blocked && mode !== 'hierarchy'}
            >
              <LayoutGrid size={13} aria-hidden="true" />
              Hierarchy
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'benchmarks'}
              className={`lens-seg__btn${mode === 'benchmarks' ? ' is-active' : ''}`}
              onClick={() => changeMode('benchmarks')}
              disabled={blocked && mode !== 'benchmarks'}
            >
              <SlidersHorizontal size={13} aria-hidden="true" />
              Benchmark mix
            </button>
          </div>

          <button
            type="button"
            className={`button button--ghost lens-private-btn${profile.privateOnly ? ' is-on' : ''}`}
            onClick={() => onChange({ ...profile, privateOnly: !profile.privateOnly })}
            aria-pressed={profile.privateOnly}
          >
            <Lock size={13} aria-hidden="true" />
            Private only
          </button>

          <button type="button" className="button button--ghost" onClick={handleShare}>
            <Link2 size={13} aria-hidden="true" />
            Share
          </button>

          <button
            type="button"
            className="button button--ghost"
            onClick={() => onOpenStudio('guided')}
          >
            <WandSparkles size={13} aria-hidden="true" />
            Guided
          </button>

          <a href="/" className="button button--dark">
            <ArrowLeft size={13} aria-hidden="true" />
            Board
          </a>
        </div>
      </header>

      <section className="lens-preset-strip" aria-label="Presets and saved lenses">
        <div className="lens-preset-strip__group">
          <span className="lens-preset-strip__label">Presets</span>
          {PROFILE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`lens-pill${profile.preset === preset.id ? ' is-active' : ''}`}
              onClick={() =>
                onChange({
                  ...applyPreset(preset.id),
                  openOnly: profile.openOnly,
                  privateOnly: profile.privateOnly,
                })
              }
            >
              {preset.name}
            </button>
          ))}
        </div>

        <div className="lens-preset-strip__saved">
          {savedLenses.map((item) => (
            <span className="lens-saved-chip" key={item.id}>
              <button
                type="button"
                className={`lens-pill${profile.name === item.name && profile.preset === 'custom' ? ' is-active' : ''}`}
                onClick={() => onChange(item.profile)}
              >
                <Bookmark size={11} aria-hidden="true" />
                {item.name}
              </button>
              <button
                type="button"
                className="lens-saved-chip__del"
                onClick={() => onDeleteLens(item.id)}
                aria-label={`Delete saved lens ${item.name}`}
              >
                <X size={11} aria-hidden="true" />
              </button>
            </span>
          ))}

          {saveOpen ? (
            <span className="lens-save-inline">
              <input
                type="text"
                className="input lens-save-inline__input"
                placeholder="Name this lens..."
                value={saveName}
                maxLength={28}
                autoFocus
                onChange={(event) => setSaveName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') handleSaveSubmit()
                  if (event.key === 'Escape') setSaveOpen(false)
                }}
              />
              <button type="button" className="button button--dark button--tiny" onClick={handleSaveSubmit}>
                Save
              </button>
              <button type="button" className="icon-button" onClick={() => setSaveOpen(false)} aria-label="Cancel">
                <X size={12} aria-hidden="true" />
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="lens-pill lens-pill--save"
              onClick={() => setSaveOpen(true)}
            >
              <Bookmark size={11} aria-hidden="true" />
              Save lens
            </button>
          )}
        </div>
      </section>

      <section className="lens-live-strip" aria-label="Live top five preview">
        <div className="lens-live-strip__label">
          <span className="live-dot" />
          <strong>Live Top 5</strong>
          <small>{profile.name}</small>
        </div>
        <div className="lens-live-strip__cards">
          {topFive.map((item, idx) => (
            <a
              key={item.model.slug}
              href={`/model/${item.model.slug}`}
              className={`lens-live-card${idx === 0 ? ' is-first' : ''}`}
            >
              <span className="lens-live-card__rank">0{idx + 1}</span>
              <CreatorGlyph creator={item.model.creator} size="sm" />
              <span className="lens-live-card__meta">
                <b>{item.model.name}</b>
                <small>{formatPct(item.coverage * 100)} ev.</small>
              </span>
              <span className="lens-live-card__score">{formatScore(item.score)}</span>
            </a>
          ))}
        </div>
      </section>

      {blocked && (
        <div className="lens-fix-bar" role="alert">
          <div className="lens-fix-bar__copy">
            <TriangleAlert size={15} aria-hidden="true" />
            <span>
              <b>Totals paused:</b>{' '}
              {issues.map((issue) => `${issue.label} (${Math.round(issue.total)}%)`).join(' · ')}
            </span>
          </div>
          <div className="lens-fix-bar__actions">
            {issues.map((issue) => (
              <button
                key={`${issue.scope}-${issue.group ?? 'all'}`}
                type="button"
                className="button button--ghost button--tiny"
                onClick={() =>
                  onChange(resolveLensIssue(profile, issue, issue.delta > 0 ? 'even' : 'scale'))
                }
              >
                Auto-balance {issue.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'hierarchy' ? (
        <div className="lens-wb-body">
          <div className="lens-wb-toprow">
            <section className="lens-wb-panel lens-pillars-panel" aria-label="Category split">
              <div className="lens-wb-panel__head">
                <div>
                  <h2>1. Category split</h2>
                  <small>Three pillars must total 100%</small>
                </div>
                <span className={`lens-total-badge${Math.abs(groupGap) > 0.01 ? ' is-bad' : ''}`}>
                  {Math.round(totals.groups)}%
                </span>
              </div>
              <div className="lens-pillars-grid">
                {GROUP_ORDER.map((group) => {
                  const meta = GROUP_META[group]
                  const val = Math.round(profile.shares.groups[group] ?? 0)
                  return (
                    <div className="lens-pillar-item" key={group}>
                      <div className="lens-pillar-item__head">
                        <span className="lens-pillar-item__name">
                          <i style={{ background: meta.color }} />
                          {meta.label}
                        </span>
                        <span className="lens-num-box">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step={1}
                            value={val}
                            aria-label={`${meta.label} category percentage`}
                            onChange={(event) =>
                              onChange(
                                setGroupShare(
                                  profile,
                                  group,
                                  event.target.value === '' ? 0 : Number(event.target.value),
                                ),
                              )
                            }
                          />
                          <span>%</span>
                        </span>
                      </div>
                      <input
                        type="range"
                        className="range-input"
                        min={0}
                        max={100}
                        step={1}
                        value={Math.min(100, val)}
                        style={{ '--range-fill': `${Math.min(100, val)}%` } as CSSProperties}
                        aria-label={`${meta.label} slider`}
                        onChange={(event) =>
                          onChange(setGroupShare(profile, group, Number(event.target.value)))
                        }
                      />
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="lens-wb-panel lens-mods-panel" aria-label="Modifiers">
              <div className="lens-wb-panel__head">
                <div>
                  <h2>2. Rules &amp; voice</h2>
                  <small>Penalty, voice, and filter</small>
                </div>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => onChange(DEFAULT_PROFILE)}
                >
                  <RotateCcw size={11} aria-hidden="true" />
                  Reset
                </button>
              </div>
              <div className="lens-mods-grid">
                <label className="lens-mod-item">
                  <span className="lens-mod-item__head">
                    <span>Missing-data penalty</span>
                    <b>{Math.round(profile.coveragePenalty)}%</b>
                  </span>
                  <input
                    type="range"
                    className="range-input"
                    min={0}
                    max={30}
                    step={1}
                    value={profile.coveragePenalty}
                    style={{ '--range-fill': `${(profile.coveragePenalty / 30) * 100}%` } as CSSProperties}
                    onChange={(event) =>
                      onChange({ ...profile, coveragePenalty: Number(event.target.value), preset: 'custom' })
                    }
                  />
                </label>

                <label className="lens-mod-item">
                  <span className="lens-mod-item__head">
                    <span>Assistant voice</span>
                  </span>
                  <select
                    className="select lens-select-compact"
                    value={profile.voice}
                    onChange={(event) => onChange(setVoice(profile, event.target.value as VoiceId))}
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="lens-mod-toggle">
                  <span>Open weights only</span>
                  <input
                    type="checkbox"
                    checked={profile.openOnly}
                    onChange={(event) => onChange({ ...profile, openOnly: event.target.checked })}
                  />
                </label>
              </div>
            </section>
          </div>

          <section className="lens-dims-grid" aria-label="Dimension weights by category">
            {GROUP_ORDER.map((group) => {
              const meta = GROUP_META[group]
              const dims = GROUP_DIMENSIONS[group]
              const dimTotal = totals.dimensions[group]
              const dimBad = Math.abs(dimTotal - 100) > 0.01
              const groupShare = Math.round(profile.shares.groups[group] ?? 0)
              return (
                <div className="lens-wb-panel lens-dim-col" key={group}>
                  <div className="lens-wb-panel__head">
                    <div className="lens-dim-col__title">
                      <span className="lens-dim-col__dot" style={{ background: meta.color }} />
                      <div>
                        <h2>{meta.label}</h2>
                        <small>{groupShare}% of board · {dims.length} dimensions</small>
                      </div>
                    </div>
                    <span className={`lens-total-badge${dimBad ? ' is-bad' : ''}`}>
                      {Math.round(dimTotal)}%
                    </span>
                  </div>

                  <div className="lens-dim-list">
                    {dims.map((dimId) => {
                      const dim = DIMENSION_BY_ID[dimId]
                      const val = Math.round(profile.shares.dimensions[dimId] ?? 0)
                      const isExpanded = expandedDim === dimId
                      const benchTotal = totals.benchmarks[dimId]
                      const benchBad = Math.abs(benchTotal - 100) > 0.01
                      return (
                        <div className={`lens-dim-row${isExpanded ? ' is-open' : ''}`} key={dimId}>
                          <div className="lens-dim-row__main">
                            <button
                              type="button"
                              className="lens-dim-row__toggle"
                              onClick={() => setExpandedDim(isExpanded ? null : dimId)}
                              aria-expanded={isExpanded}
                              title={`Expand ${dim.label} benchmarks (${dim.metrics.length})`}
                            >
                              {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                              <i style={{ background: dim.color }} />
                              <span>{dim.label}</span>
                              {benchBad && <span className="lens-dot-warn" aria-label="Benchmark total off 100%" />}
                            </button>

                            <input
                              type="range"
                              className="range-input lens-dim-row__slider"
                              min={0}
                              max={100}
                              step={1}
                              value={Math.min(100, val)}
                              style={{ '--range-fill': `${Math.min(100, val)}%` } as CSSProperties}
                              aria-label={`${dim.label} weight`}
                              onChange={(event) =>
                                onChange(setDimensionShare(profile, dimId, Number(event.target.value)))
                              }
                            />

                            <span className="lens-num-box">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                step={1}
                                value={val}
                                aria-label={`${dim.label} percentage`}
                                onChange={(event) =>
                                  onChange(
                                    setDimensionShare(
                                      profile,
                                      dimId,
                                      event.target.value === '' ? 0 : Number(event.target.value),
                                    ),
                                  )
                                }
                              />
                              <span>%</span>
                            </span>
                          </div>

                          {isExpanded && (
                            <div className="lens-dim-bench">
                              <div className="lens-dim-bench__head">
                                <small>{dim.metrics.length} benchmarks inside {dim.label}</small>
                                <div>
                                  <span className={`lens-total-badge${benchBad ? ' is-bad' : ''}`}>
                                    {Math.round(benchTotal)}%
                                  </span>
                                  {dim.metrics.length > 1 && (
                                    <button
                                      type="button"
                                      className="text-button"
                                      onClick={() => onChange(resetBenchmarkShares(profile, dimId))}
                                    >
                                      Default
                                    </button>
                                  )}
                                </div>
                              </div>
                              {dim.metrics.map((metricId) => {
                                const metric = METRICS[metricId]
                                if (!metric) return null
                                const mVal = Math.round(profile.shares.benchmarks[metricId] ?? 0)
                                return (
                                  <div className="lens-bench-mini" key={metricId}>
                                    <span title={metric.description}>{metric.shortLabel}</span>
                                    <input
                                      type="range"
                                      className="range-input"
                                      min={0}
                                      max={100}
                                      step={1}
                                      value={Math.min(100, mVal)}
                                      style={{ '--range-fill': `${Math.min(100, mVal)}%` } as CSSProperties}
                                      onChange={(event) =>
                                        onChange(setBenchmarkShare(profile, metricId, Number(event.target.value)))
                                      }
                                    />
                                    <span className="lens-num-box">
                                      <input
                                        type="number"
                                        min={0}
                                        max={100}
                                        step={1}
                                        value={mVal}
                                        onChange={(event) =>
                                          onChange(
                                            setBenchmarkShare(
                                              profile,
                                              metricId,
                                              event.target.value === '' ? 0 : Number(event.target.value),
                                            ),
                                          )
                                        }
                                      />
                                      <span>%</span>
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </section>
        </div>
      ) : (
        <section className="lens-mix-full" aria-label="Direct benchmark mix editor">
          <ProfileControls
            profile={profile}
            onChange={onChange}
            onOpenAssistant={() => onOpenStudio('guided')}
            dense
            showPresets={false}
            showModeSwitch={false}
          />
        </section>
      )}
    </div>
  )
}
