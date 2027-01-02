import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { mirrorCacheWrite, readCacheBackup } from './storage'

export type Route =
  | { name: 'leaderboard' }
  | { name: 'live'; tab?: string }
  | { name: 'lens'; mode?: 'benchmarks' }
  | { name: 'compare'; slugs: string[] }
  | { name: 'model'; slug: string }
  | { name: 'harnesses' }
  | { name: 'method'; section?: string }
  | { name: 'data'; query?: string }

/**
 * Routes are real paths so every view has a crawlable URL. Old `#/...` links
 * are still accepted and are rewritten to the matching path on load.
 */
function parseRoute(input: string): Route {
  const clean = input.startsWith('#') ? input.replace(/^#\/?/, '') : input.replace(/^\/+/, '')
  const [pathPart, queryString] = clean.split('?')
  const parts = pathPart.split('/').filter(Boolean)
  const query = new URLSearchParams(queryString ?? '')

  if (parts[0] === 'model' && parts[1]) {
    return { name: 'model', slug: decodeURIComponent(parts[1]) }
  }
  if (parts[0] === 'compare') {
    const slugs = (query.get('models') ?? '')
      .split(',')
      .map((slug) => slug.trim())
      .filter(Boolean)
    return { name: 'compare', slugs }
  }
  if (parts[0] === 'method') {
    const section = query.get('section')
    return section ? { name: 'method', section } : { name: 'method' }
  }
  if (parts[0] === 'harnesses') return { name: 'harnesses' }
  if (parts[0] === 'data') {
    const dataQuery = query.get('q')
    return dataQuery ? { name: 'data', query: dataQuery } : { name: 'data' }
  }
  if (parts[0] === 'atlas' || parts[0] === 'live') {
    const tab = query.get('tab')
    return tab ? { name: 'live', tab } : { name: 'live' }
  }
  if (parts[0] === 'lens') {
    return query.get('mode') === 'benchmarks'
      ? { name: 'lens', mode: 'benchmarks' }
      : { name: 'lens' }
  }
  return { name: 'leaderboard' }
}

function currentRoute(): Route {
  if (window.location.hash.startsWith('#/')) {
    return parseRoute(window.location.hash)
  }
  return parseRoute(window.location.pathname + window.location.search)
}

export function routeHref(route: Route): string {
  switch (route.name) {
    case 'model':
      return `/model/${encodeURIComponent(route.slug)}`
    case 'compare':
      return route.slugs.length ? `/compare?models=${route.slugs.join(',')}` : '/compare'
    case 'method':
      return route.section
        ? `/method?section=${encodeURIComponent(route.section)}`
        : '/method'
    case 'harnesses':
      return '/harnesses'
    case 'data':
      return route.query ? `/data?q=${encodeURIComponent(route.query)}` : '/data'
    case 'live':
      return route.tab ? `/atlas?tab=${encodeURIComponent(route.tab)}` : '/atlas'
    case 'lens':
      return route.mode === 'benchmarks' ? '/lens?mode=benchmarks' : '/lens'
    default:
      return '/'
  }
}

export function navigate(route: Route) {
  const href = routeHref(route)
  const current = window.location.pathname + window.location.search
  if (current === href) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  window.history.pushState(null, '', href)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

export function useHashRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState<Route>(currentRoute)
  const previousName = useRef(route.name)

  useEffect(() => {
    if (window.location.hash.startsWith('#/')) {
      window.history.replaceState(null, '', routeHref(parseRoute(window.location.hash)))
    }
    const onChange = () => setRoute(currentRoute())
    window.addEventListener('popstate', onChange)
    window.addEventListener('hashchange', onChange)
    return () => {
      window.removeEventListener('popstate', onChange)
      window.removeEventListener('hashchange', onChange)
    }
  }, [])

  useEffect(() => {
    if (route.name !== previousName.current) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      previousName.current = route.name
    }
  }, [route.name])

  const go = useCallback((next: Route) => {
    navigate(next)
  }, [])

  return [route, go]
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  })

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    const onChange = () => setReduced(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  return reduced
}

/**
 * Reveals major sections once they enter the viewport. Elements already in
 * view are revealed immediately so a slow observer never hides the page.
 */
export function useScrollReveal(key: string) {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (!elements.length) return

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      for (const element of elements) element.classList.add('is-revealed')
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.classList.add('is-revealed')
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )

    for (const element of elements) {
      if (element.getBoundingClientRect().top < window.innerHeight * 0.94) {
        element.classList.add('is-revealed')
      } else {
        observer.observe(element)
      }
    }

    return () => observer.disconnect()
  }, [key])
}

export function usePersistentState<T>(
  key: string,
  initial: T,
  validate?: (value: unknown) => value is T,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key)
      if (!stored) return initial
      const parsed: unknown = JSON.parse(stored)
      if (validate && !validate(parsed)) return initial
      return parsed as T
    } catch {
      return initial
    }
  })

  const didMirrorHydrate = useRef(false)

  useEffect(() => {
    if (didMirrorHydrate.current) return
    didMirrorHydrate.current = true
    try {
      if (window.localStorage.getItem(key) != null) return
    } catch {
      // Fall through to IndexedDB backup check.
    }
    let cancelled = false
    void readCacheBackup(key).then((backup) => {
      if (cancelled || !backup) return
      try {
        const parsed: unknown = JSON.parse(backup)
        if (validate && !validate(parsed)) return
        setValue(parsed as T)
      } catch {
        // Ignore malformed backup entry.
      }
    })
    return () => {
      cancelled = true
    }
  }, [key, validate])

  useEffect(() => {
    try {
      const serialized = JSON.stringify(value)
      window.localStorage.setItem(key, serialized)
      mirrorCacheWrite(key, serialized)
    } catch {
      // Local storage can be unavailable in private browsing. The app still works.
    }
  }, [key, value])

  return [value, setValue]
}

export function useEscape(handler: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handler()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handler, active])
}

export function useLockBody(active: boolean) {
  useEffect(() => {
    if (!active) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [active])
}

export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null)
  const copy = useCallback(async (text: string, label = 'Copied') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(label)
      window.setTimeout(() => setCopied(null), 1800)
    } catch {
      setCopied('Copy failed')
      window.setTimeout(() => setCopied(null), 1800)
    }
  }, [])
  return { copied, copy }
}

export function useSimulatedValue(target: number, duration = 500): number {
  const [value, setValue] = useState(target)
  const previous = useRef(target)

  useEffect(() => {
    const start = previous.current
    const startTime = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(start + (target - start) * eased)
      if (progress < 1) frame = requestAnimationFrame(tick)
      else previous.current = target
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return value
}
