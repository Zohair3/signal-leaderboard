import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { ProfileStudio } from './components/ProfileStudio'
import { CommandPalette } from './components/CommandPalette'
import { LensGate } from './components/LensGate'
import { ScrollProgress } from './components/motion'
import { useToast } from './lib/toast'
import { CreatorGlyph } from './components/ui'
import {
  DEFAULT_PROFILE,
  GROUP_ORDER,
  VOICE_OPTIONS,
  applyPreset,
  lensIsValid,
  normalizeLensShares,
  sharesToWeights,
  type PresetId,
  type Profile,
} from './lib/profiles'
import {
  navigate,
  useHashRoute,
  usePersistentState,
  useScrollReveal,
} from './lib/hooks'
import { applyRouteSeo } from './lib/seo'
import { trackEvent } from './lib/analytics'
import { DIMENSIONS } from './lib/benchmarks'
import { MODELS, MODEL_BY_SLUG } from './lib/models'
import { computeScores } from './lib/scoring'
import { Leaderboard } from './pages/Leaderboard'
import { Lens } from './pages/Lens'
import { ModelPage } from './pages/ModelPage'
import { Compare } from './pages/Compare'
import { Harnesses } from './pages/Harnesses'
import { Method } from './pages/Method'
import { Data } from './pages/Data'
import './index.css'

type Theme = 'light' | 'dark'
type StudioStart = 'auto' | 'guided'

function isTheme(value: unknown): value is Theme {
  return value === 'light' || value === 'dark'
}

function isProfile(value: unknown): value is Profile {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<Profile>
  if (candidate.version !== 1) return false
  if (typeof candidate.name !== 'string') return false
  if (typeof candidate.coveragePenalty !== 'number') return false
  if (typeof candidate.openOnly !== 'boolean') return false
  if (candidate.privateOnly != null && typeof candidate.privateOnly !== 'boolean') return false
  if (!VOICE_OPTIONS.some((voice) => voice.id === candidate.voice)) return false
  if (!candidate.weights || typeof candidate.weights !== 'object') return false
  if (!candidate.shares || typeof candidate.shares !== 'object') return false
  const shares = candidate.shares as unknown as Record<string, unknown>
  if (!shares.groups || typeof shares.groups !== 'object') return false
  if (!shares.dimensions || typeof shares.dimensions !== 'object') return false
  if (
    shares.weightMode != null &&
    shares.weightMode !== 'hierarchy' &&
    shares.weightMode !== 'benchmarks'
  ) {
    return false
  }
  if (shares.benchmarkMix != null && typeof shares.benchmarkMix !== 'object') return false
  const groups = shares.groups as Record<string, unknown>
  const dimensions = shares.dimensions as Record<string, unknown>
  if (
    !GROUP_ORDER.every(
      (group) => typeof groups[group] === 'number' && Number.isFinite(groups[group]),
    )
  ) {
    return false
  }
  // `design` was added after the first saved profiles. Missing values are
  // migrated by normalizeLensShares; every older dimension must still exist.
  const requiredDimensions = DIMENSIONS.filter((dimension) => dimension.id !== 'design')
  if (
    !requiredDimensions.every(
      (dimension) =>
        typeof dimensions[dimension.id] === 'number' &&
        Number.isFinite(dimensions[dimension.id]),
    )
  ) {
    return false
  }
  return requiredDimensions.every(
    (dimension) => typeof (candidate.weights as Record<string, unknown>)[dimension.id] === 'number',
  )
}

function isCompareList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 4 &&
    value.every(
      (slug) => typeof slug === 'string' && Object.prototype.hasOwnProperty.call(MODEL_BY_SLUG, slug),
    ) &&
    new Set(value).size === value.length
  )
}

function CompareDock({
  slugs,
  onClear,
}: {
  slugs: string[]
  onClear: () => void
}) {
  if (!slugs.length) return null
  const models = slugs.map((slug) => MODEL_BY_SLUG[slug]).filter(Boolean)
  return (
    <div className="compare-dock" role="region" aria-label="Comparison tray">
      <div className="compare-dock__inner">
        <button
          type="button"
          className="compare-dock__main"
          onClick={() => navigate({ name: 'compare', slugs })}
        >
          <span className="compare-dock__faces">
            {models.map((model) => (
              <CreatorGlyph key={model.slug} creator={model.creator} size="sm" />
            ))}
          </span>
          <span className="compare-dock__copy">
            <strong>Compare {models.length} model{models.length === 1 ? '' : 's'}</strong>
            <small>{models.map((model) => model.name).join(' · ')}</small>
          </span>
          <span className="compare-dock__cta">
            Open
            <ArrowRight size={13} />
          </span>
        </button>
        <button
          type="button"
          className="compare-dock__clear"
          onClick={onClear}
          aria-label="Clear comparison"
          title="Clear comparison"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}

function App() {
  const [route] = useHashRoute()
  useScrollReveal(route.name === 'model' ? `model:${route.slug}` : route.name)
  const [storedProfile, setStoredProfile] = usePersistentState<Profile>(
    'signal:profile:v2',
    DEFAULT_PROFILE,
    isProfile,
  )
  const [introSeen, setIntroSeen] = usePersistentState<boolean>(
    'signal:intro-seen:v3',
    false,
    (value): value is boolean => typeof value === 'boolean',
  )
  const [replayIntro, setReplayIntro] = useState(false)
  const [theme, setTheme] = usePersistentState<Theme>(
    'signal:theme:v1',
    'dark',
    isTheme,
  )
  const routeCompare =
    route.name === 'compare' && route.slugs.length
      ? route.slugs.filter((slug) => MODEL_BY_SLUG[slug]).slice(0, 4)
      : []
  const [compare, setCompare] = usePersistentState<string[]>(
    'signal:compare:v1',
    routeCompare.length ? routeCompare : [],
    isCompareList,
  )
  const [studioOpen, setStudioOpen] = useState(false)
  const [studioStartIn, setStudioStartIn] = useState<StudioStart>('auto')
  const [commandOpen, setCommandOpen] = useState(false)
  const { toast } = useToast()

  const profile = useMemo<Profile>(() => {
    const weights = {
      ...DEFAULT_PROFILE.weights,
      ...storedProfile.weights,
    }
    const voice = storedProfile.voice ?? DEFAULT_PROFILE.voice
    const shares = normalizeLensShares(storedProfile.shares, weights, voice)
    const normalizedWeights =
      shares.weightMode === 'benchmarks' && lensIsValid(shares)
        ? sharesToWeights(shares)
        : weights
    return {
      ...DEFAULT_PROFILE,
      ...storedProfile,
      weights: normalizedWeights,
      voice,
      shares,
      privateOnly: storedProfile.privateOnly ?? false,
    }
  }, [storedProfile])

  const scoreSet = useMemo(() => computeScores(MODELS, profile), [profile])
  const lastPreset = useRef(profile.preset)

  useEffect(() => {
    if (lastPreset.current === profile.preset) return
    lastPreset.current = profile.preset
    trackEvent('lens_preset', { preset: profile.preset ?? 'custom' })
  }, [profile.preset])

  useEffect(() => {
    trackEvent('route_view', {
      route: route.name,
      path: window.location.pathname + window.location.search,
    })
  }, [route])

  useEffect(() => {
    const fired = new Set<number>()
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const max = document.documentElement.scrollHeight - window.innerHeight
        if (max <= 0) return
        const percent = Math.min(100, Math.round((window.scrollY / max) * 100))
        for (const depth of [25, 50, 75, 100]) {
          if (percent >= depth && !fired.has(depth)) {
            fired.add(depth)
            trackEvent('scroll_depth', { depth, route: route.name })
          }
        }
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [route])

  const openStudio = (startIn: StudioStart = 'auto') => {
    setStudioStartIn(startIn)
    setStudioOpen(true)
  }

  const gateOpen = route.name === 'leaderboard' && (!introSeen || replayIntro)

  const chooseProfile = (next: Profile) => {
    setStoredProfile(next)
    if (!introSeen) setIntroSeen(true)
  }

  const scrollToBoard = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(() => {
      const target = document.getElementById('board-title')
      if (!target) return
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      window.setTimeout(
        () => target.focus({ preventScroll: true }),
        reduce ? 0 : 700,
      )
    }, 80)
  }

  const chooseLens = (preset: PresetId) => {
    const next = applyPreset(preset)
    chooseProfile(next)
    setIntroSeen(true)
    setReplayIntro(false)
    trackEvent('lens_gate_choice', { preset })
    toast({
      title: `${next.name} lens set`,
      description: 'The board is now ranked around your priorities.',
      tone: 'success',
    })
    scrollToBoard()
  }

  const skipLensGate = () => {
    setIntroSeen(true)
    setReplayIntro(false)
    trackEvent('lens_gate_skip', { lens: profile.name })
    toast({
      title: `${profile.name} lens kept`,
      description: 'The board is ready. Change the lens any time.',
      tone: 'success',
    })
    scrollToBoard()
  }

  const customLens = () => {
    setIntroSeen(true)
    setReplayIntro(false)
    trackEvent('lens_gate_custom', {})
    openStudio('guided')
  }

  const updateCompare = (slugs: string[]) => {
    const clean = Array.from(new Set(slugs))
      .filter((slug) => MODEL_BY_SLUG[slug] != null)
      .slice(0, 4)
    setCompare(clean)
    if (route.name === 'compare') {
      navigate({ name: 'compare', slugs: clean })
    }
  }

  const toggleCompare = (slug: string) => {
    const model = MODEL_BY_SLUG[slug]
    if (!model) return
    if (compare.includes(slug)) {
      updateCompare(compare.filter((candidate) => candidate !== slug))
      trackEvent('compare_toggle', { slug, action: 'remove' })
      toast({
        title: `${model.name} removed`,
        description: 'The comparison tray has been updated.',
      })
    } else if (compare.length < 4) {
      updateCompare([...compare, slug])
      trackEvent('compare_toggle', { slug, action: 'add' })
      toast({
        title: `${model.name} added`,
        description: `${compare.length + 1} of 4 comparison slots used.`,
        tone: 'success',
      })
    } else {
      toast({
        title: 'Compare is full',
        description: 'Remove a model before adding another.',
        tone: 'warning',
      })
    }
  }

  useEffect(() => {
    if (gateOpen) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gateOpen])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0e1513' : '#f2ebdd')
  }, [theme])

  useEffect(() => {
    if (route.name === 'compare' && route.slugs.length) {
      const valid = route.slugs
        .filter((slug) => MODEL_BY_SLUG[slug] != null)
        .slice(0, 4)
      if (isCompareList(valid)) updateCompare(valid)
    }
    // Only react to a new comparison URL, not to every local state change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.name, route.name === 'compare' ? route.slugs.join(',') : ''])

  useEffect(() => {
    const model = route.name === 'model' ? scoreSet.bySlug[route.slug]?.model : undefined
    applyRouteSeo(route, model ? { name: model.name, creator: model.creator.name } : undefined)
  }, [route, scoreSet])

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const target = event.target as HTMLElement | null
      const anchor = target?.closest('a')
      if (!anchor || anchor.hasAttribute('download')) return
      if (anchor.target && anchor.target !== '_self') return
      const href = anchor.getAttribute('href')
      if (!href || !href.startsWith('/') || href.startsWith('//')) return
      const path = href.split('?')[0]
      const internal =
        path === '/' ||
        path === '/lens' ||
        path === '/compare' ||
        path === '/method' ||
        path === '/harnesses' ||
        path === '/data' ||
        path.startsWith('/model/')
      if (!internal) return
      event.preventDefault()
      const current = window.location.pathname + window.location.search
      if (current === href) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      window.history.pushState(null, '', href)
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
    document.addEventListener('click', onDocumentClick)
    return () => document.removeEventListener('click', onDocumentClick)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '/' && !studioOpen) {
        const target = event.target as HTMLElement | null
        const tag = target?.tagName?.toLowerCase()
        if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return
        window.setTimeout(() => {
          const search = document.querySelector<HTMLInputElement>(
            '#main .filter-search input[type="search"]',
          )
          search?.focus()
        }, 10)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [studioOpen])

  const page =
    route.name === 'model' ? (
      <ModelPage
        slug={route.slug}
        scoreSet={scoreSet}
        profile={profile}
        compare={compare}
        onToggleCompare={toggleCompare}
        onOpenStudio={() => openStudio()}
      />
    ) : route.name === 'lens' ? (
      <Lens
        key={route.mode ?? 'lens'}
        profile={profile}
        onChange={chooseProfile}
        onOpenStudio={openStudio}
        initialMode={route.mode}
      />
    ) : route.name === 'compare' ? (
      <Compare
        scoreSet={scoreSet}
        profile={profile}
        compare={compare}
        onCompareChange={updateCompare}
        onOpenStudio={() => openStudio()}
      />
    ) : route.name === 'harnesses' ? (
      <Harnesses />
    ) : route.name === 'method' ? (
      <Method
        scoreSet={scoreSet}
        profile={profile}
        section={route.section}
        onOpenStudio={() => openStudio()}
      />
    ) : route.name === 'data' ? (
      <Data
        scoreSet={scoreSet}
        profile={profile}
        query={route.query}
        onOpenStudio={() => openStudio()}
      />
    ) : (
      <Leaderboard
        scoreSet={scoreSet}
        profile={profile}
        onProfileChange={chooseProfile}
        compare={compare}
        onToggleCompare={toggleCompare}
        onOpenStudio={openStudio}
        onOpenAssistant={() => openStudio('guided')}
        onReplayIntro={() => setReplayIntro(true)}
      />
    )

  return (
    <>
      <div
        className={`app app--${route.name}`}
        aria-hidden={gateOpen || undefined}
        inert={gateOpen}
      >
      <ScrollProgress />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header
        route={route}
        compareCount={compare.length}
        profile={profile}
        theme={theme}
        onOpenProfile={() => openStudio()}
        onOpenCommand={() => setCommandOpen(true)}
        onToggleTheme={() => {
          const next = theme === 'light' ? 'dark' : 'light'
          setTheme(next)
          trackEvent('theme_toggle', { theme: next })
          toast({
            title: next === 'dark' ? 'Deep Mineral' : 'Bone & Ink',
            description:
              next === 'dark'
                ? 'Dark ink-green surfaces are active.'
                : 'Bone paper surfaces are active.',
            tone: 'success',
          })
        }}
      />
      <main id="main" className="site-main">
        {page}
      </main>
      <Footer />
      {route.name !== 'compare' && compare.length > 0 && (
        <CompareDock slugs={compare} onClear={() => updateCompare([])} />
      )}
      <ProfileStudio
        open={studioOpen}
        startIn={studioStartIn}
        profile={profile}
        onChange={chooseProfile}
        onClose={() => setStudioOpen(false)}
      />
      {commandOpen && (
        <CommandPalette
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
          profile={profile}
          onProfileChange={chooseProfile}
          theme={theme}
          onToggleTheme={() => {
            const next = theme === 'light' ? 'dark' : 'light'
            setTheme(next)
            trackEvent('theme_toggle', { theme: next })
            toast({
              title: next === 'dark' ? 'Deep Mineral' : 'Bone & Ink',
              description:
                next === 'dark'
                  ? 'Dark ink-green surfaces are active.'
                  : 'Bone paper surfaces are active.',
              tone: 'success',
            })
          }}
          onOpenStudio={() => openStudio()}
        />
      )}
      {studioOpen && <span className="sr-only" aria-live="polite">Profile studio open</span>}
      <span className="sr-only" aria-live="polite">
        {compare.length ? `${compare.length} models selected for comparison` : ''}
      </span>
      </div>
      {gateOpen && (
        <LensGate
          currentLens={profile.name}
          onChoose={chooseLens}
          onSkip={skipLensGate}
          onCustom={customLens}
        />
      )}
    </>
  )
}

export default App
