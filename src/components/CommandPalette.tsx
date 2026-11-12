import { useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import {
  ArrowRight,
  BookOpen,
  Database,
  GitCompareArrows,
  Lock,
  Moon,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trophy,
  Wrench,
  X,
} from 'lucide-react'
import { METRICS } from '../lib/benchmarks'
import { navigate, useLockBody } from '../lib/hooks'
import { MODELS } from '../lib/models'
import type { Profile } from '../lib/profiles'
import { trackEvent } from '../lib/analytics'
import { useToast } from '../lib/toast'

type CommandIcon = ComponentType<{ size?: number; strokeWidth?: number }>

interface CommandResult {
  id: string
  label: string
  meta: string
  group: string
  icon: CommandIcon
  run: () => void
  keywords: string
}

export function CommandPalette({
  open,
  onClose,
  profile,
  onProfileChange,
  theme,
  onToggleTheme,
  onOpenStudio,
}: {
  open: boolean
  onClose: () => void
  profile: Profile
  onProfileChange: (profile: Profile) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onOpenStudio: () => void
}) {
  const { toast } = useToast()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  useLockBody(open)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => {
      window.clearTimeout(timer)
      previous?.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const results = useMemo<CommandResult[]>(() => {
    const pages: CommandResult[] = [
      {
        id: 'page-leaderboard',
        label: 'Leaderboard',
        meta: 'All-round board under your lens',
        group: 'Pages',
        icon: Trophy,
        keywords: 'home board rank leaderboard',
        run: () => navigate({ name: 'leaderboard' }),
      },
      {
        id: 'page-lens',
        label: 'Lens & benchmarks',
        meta: 'Tune weights and private-only evidence',
        group: 'Pages',
        icon: SlidersHorizontal,
        keywords: 'lens weights benchmarks tune',
        run: () => navigate({ name: 'lens' }),
      },
      {
        id: 'page-compare',
        label: 'Compare models',
        meta: 'Side-by-side evidence',
        group: 'Pages',
        icon: GitCompareArrows,
        keywords: 'compare versus head to head',
        run: () => navigate({ name: 'compare', slugs: [] }),
      },
      {
        id: 'page-harnesses',
        label: 'Coding harnesses',
        meta: 'Harnesses, quotas and subscriptions',
        group: 'Pages',
        icon: Wrench,
        keywords: 'harness coding subscription plan',
        run: () => navigate({ name: 'harnesses' }),
      },
      {
        id: 'page-method',
        label: 'Method & limitations',
        meta: 'How the score is built',
        group: 'Pages',
        icon: BookOpen,
        keywords: 'method formula scoring limitations',
        run: () => navigate({ name: 'method' }),
      },
      {
        id: 'page-data',
        label: 'Data & sources',
        meta: 'Catalogue, coverage and exports',
        group: 'Pages',
        icon: Database,
        keywords: 'data sources catalogue export coverage',
        run: () => navigate({ name: 'data' }),
      },
    ]

    const actions: CommandResult[] = [
      {
        id: 'action-theme',
        label: `Switch to ${theme === 'light' ? 'dark' : 'light'} mode`,
        meta: 'Theme',
        group: 'Actions',
        icon: theme === 'light' ? Moon : Sun,
        keywords: 'theme dark light appearance',
        run: onToggleTheme,
      },
      {
        id: 'action-private',
        label: profile.privateOnly
          ? 'Include all benchmark evidence'
          : 'Use private benchmarks only',
        meta: profile.privateOnly
          ? 'Private-only is currently on'
          : 'Private-only is currently off',
        group: 'Actions',
        icon: Lock,
        keywords: 'private public evidence benchmark filter',
        run: () => {
          const next = !profile.privateOnly
          onProfileChange({ ...profile, privateOnly: next })
          toast({
            title: next ? 'Private benchmarks only' : 'All evidence included',
            description: next
              ? 'Public benchmarks, human votes, prices and specs are excluded.'
              : 'The board is back on the full evidence mix.',
            tone: next ? 'warning' : 'success',
          })
          trackEvent('filter_private_only', { active: next, surface: 'command_palette' })
        },
      },
      {
        id: 'action-studio',
        label: 'Open the lens studio',
        meta: 'Full guided and manual builder',
        group: 'Actions',
        icon: Sparkles,
        keywords: 'studio builder guided custom lens',
        run: onOpenStudio,
      },
      {
        id: 'action-copy',
        label: 'Copy this page link',
        meta: 'Share the current view',
        group: 'Actions',
        icon: ArrowRight,
        keywords: 'copy share link url clipboard',
        run: () => {
          if (!navigator.clipboard) {
            toast({
              title: 'Copy unavailable',
              description: 'This browser does not expose clipboard access.',
              tone: 'warning',
            })
            return
          }
          void navigator.clipboard
            .writeText(window.location.href)
            .then(() =>
              toast({
                title: 'Link copied',
                description: 'The current view is on your clipboard.',
                tone: 'success',
              }),
            )
            .catch(() =>
              toast({
                title: 'Copy failed',
                description: 'Your browser blocked clipboard access.',
                tone: 'warning',
              }),
            )
        },
      },
    ]

    const models: CommandResult[] = MODELS.map((model) => ({
      id: `model-${model.slug}`,
      label: model.name,
      meta: `${model.creator.name} · ${model.variant ?? 'base'} · ${model.isOpenWeights ? 'open weights' : 'hosted'}`,
      group: 'Models',
      icon: Sparkles,
      keywords: `${model.name} ${model.fullName} ${model.creator.name} ${model.variant ?? ''}`,
      run: () => navigate({ name: 'model', slug: model.slug }),
    }))

    const benchmarks: CommandResult[] = Object.values(METRICS)
      .filter((metric) => metric.scored !== false)
      .map((metric) => ({
        id: `metric-${metric.id}`,
        label: metric.label,
        meta: `${metric.benchmark} · ${metric.kind}`,
        group: 'Benchmarks',
        icon: Database,
        keywords: `${metric.label} ${metric.benchmark} ${metric.source} ${metric.kind} ${metric.description}`,
        run: () => navigate({ name: 'data', query: metric.label }),
      }))

    const normalized = query.trim().toLowerCase()
    const pool = [...pages, ...actions, ...models, ...benchmarks]
    if (!normalized) {
      return [
        ...pages,
        ...actions,
        ...models.slice(0, 6),
        ...benchmarks.slice(0, 6),
      ]
    }
    return pool
      .filter((item) =>
        `${item.label} ${item.meta} ${item.keywords}`.toLowerCase().includes(normalized),
      )
      .slice(0, 24)
  }, [
    profile,
    theme,
    query,
    onProfileChange,
    onToggleTheme,
    onOpenStudio,
    toast,
  ])

  const groups = useMemo(() => {
    const order = ['Pages', 'Actions', 'Models', 'Benchmarks']
    return order
      .map((group) => ({
        group,
        items: results.filter((item) => item.group === group),
      }))
      .filter((entry) => entry.items.length > 0)
  }, [results])

  const flat = useMemo(() => groups.flatMap((entry) => entry.items), [groups])
  const safeIndex = Math.min(activeIndex, Math.max(0, flat.length - 1))

  useEffect(() => {
    if (!open) return
    const active = document.getElementById(`command-${flat[safeIndex]?.id}`)
    active?.scrollIntoView({ block: 'nearest' })
  }, [safeIndex, flat, open])

  if (!open) return null

  const run = (item: CommandResult) => {
    trackEvent('command_palette', { command: item.id })
    onClose()
    item.run()
  }

  return (
    <div className="command-overlay" onMouseDown={onClose}>
      <div
        className="command-panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search Signal"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Tab') {
            const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
              'button, input, [href], [tabindex]:not([tabindex="-1"])',
            )
            if (focusable?.length) {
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
          } else if (event.key === 'ArrowDown') {
            event.preventDefault()
            setActiveIndex((current) => (current + 1) % Math.max(1, flat.length))
          } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            setActiveIndex(
              (current) => (current - 1 + flat.length) % Math.max(1, flat.length),
            )
          } else if (event.key === 'Enter') {
            event.preventDefault()
            const item = flat[safeIndex]
            if (item) run(item)
          } else if (event.key === 'Escape') {
            event.preventDefault()
            onClose()
          }
        }}
      >
        <div className="command-search">
          <Search size={16} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            placeholder="Search pages, models, benchmarks or actions…"
            aria-label="Search pages, models, benchmarks or actions"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="command-results"
            aria-activedescendant={
              flat[safeIndex] ? `command-${flat[safeIndex].id}` : undefined
            }
          />
          <kbd>esc</kbd>
          <button
            type="button"
            className="command-close"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={14} />
          </button>
        </div>
        <div
          className="command-results"
          id="command-results"
          ref={listRef}
          role="listbox"
          aria-label="Search results"
        >
          {groups.length === 0 && (
            <div className="command-empty">
              <Search size={18} />
              <p>No match for “{query}”. Try a model, benchmark, page or action.</p>
            </div>
          )}
          {groups.map((entry) => (
            <section className="command-group" key={entry.group}>
              <span className="command-group__label">{entry.group}</span>
              {entry.items.map((item) => {
                const Icon = item.icon
                const index = flat.findIndex((candidate) => candidate.id === item.id)
                const active = index === safeIndex
                return (
                  <button
                    type="button"
                    id={`command-${item.id}`}
                    key={item.id}
                    className={`command-item${active ? ' is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => run(item)}
                    role="option"
                    aria-selected={active}
                  >
                    <span className="command-item__icon">
                      <Icon size={14} />
                    </span>
                    <span className="command-item__copy">
                      <b>{item.label}</b>
                      <small>{item.meta}</small>
                    </span>
                    {active && <span className="command-item__enter">↵</span>}
                  </button>
                )
              })}
            </section>
          ))}
        </div>
        <div className="command-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd>↵</kbd> open</span>
          <span><kbd>esc</kbd> close</span>
        </div>
      </div>
    </div>
  )
}
