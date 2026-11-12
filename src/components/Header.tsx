import { useEffect, useState } from 'react'
import {
  GitCompareArrows,
  Menu,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react'
import type { Route } from '../lib/hooks'
import type { Profile } from '../lib/profiles'
import { formatDate } from '../lib/format'
import { SNAPSHOT } from '../lib/models'
import { BrandMark } from './Brand'

const NAV = [
  { route: 'leaderboard' as const, label: 'Leaderboard', href: '/' },
  { route: 'lens' as const, label: 'Lens', href: '/lens' },
  { route: 'compare' as const, label: 'Compare', href: '/compare' },
  { route: 'harnesses' as const, label: 'Harnesses', href: '/harnesses' },
  { route: 'method' as const, label: 'Method', href: '/method' },
  { route: 'data' as const, label: 'Data', href: '/data' },
]

export function Header({
  route,
  compareCount,
  profile,
  theme,
  onOpenProfile,
  onOpenCommand,
  onToggleTheme,
}: {
  route: Route
  compareCount: number
  profile: Profile
  theme: 'light' | 'dark'
  onOpenProfile: () => void
  onOpenCommand: () => void
  onToggleTheme: () => void
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const activeRoute = route.name === 'model' ? 'leaderboard' : route.name

  useEffect(() => {
    setMobileOpen(false)
  }, [route.name])

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  return (
    <header className="site-header">
      <div className="site-header__inner page-shell">
        <BrandMark />
        <nav className="main-nav" aria-label="Primary navigation">
          {NAV.map((item) => {
            const isActive = activeRoute === item.route
            return (
              <a
                key={item.route}
                className={`main-nav__link${isActive ? ' is-active' : ''}`}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
                {item.route === 'compare' && compareCount > 0 && (
                  <span className="main-nav__count">{compareCount}</span>
                )}
              </a>
            )
          })}
        </nav>
        <div className="header-actions">
          <button
            type="button"
            className="header-search"
            onClick={onOpenCommand}
            aria-label="Search Signal (Command K)"
            title="Search Signal (Ctrl or Cmd K)"
          >
            <Search size={14} />
            <span>Search</span>
            <kbd>⌘K</kbd>
          </button>
          <a className="snapshot-status" href="/data" title="Inspect the data snapshot">
            <span className="snapshot-status__dot" />
            <span>{formatDate(SNAPSHOT.builtAt.slice(0, 10))}</span>
          </a>
          <button
            type="button"
            className="icon-button theme-toggle"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            type="button"
            className="lens-button"
            onClick={onOpenProfile}
            aria-label={`Lens studio ${profile.name}`}
          >
            <SlidersHorizontal size={14} strokeWidth={1.8} />
            <span className="lens-button__label">Lens studio</span>
            <span className="lens-button__name">{profile.name}</span>
          </button>
          <button
            type="button"
            className="icon-button mobile-menu-button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <div className="mobile-nav">
          <nav className="page-shell" aria-label="Mobile navigation">
            {NAV.map((item) => {
              const isActive = activeRoute === item.route
              return (
                <a
                  key={item.route}
                  href={item.href}
                  className={`mobile-nav__link${isActive ? ' is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span>{item.label}</span>
                  {item.route === 'compare' ? (
                    <span className="mobile-nav__aside">
                      <GitCompareArrows size={14} />
                      {compareCount}
                    </span>
                  ) : (
                    <span className="mobile-nav__index">0{NAV.indexOf(item) + 1}</span>
                  )}
                </a>
              )
            })}
            <button type="button" className="mobile-nav__profile" onClick={onOpenProfile}>
              <SlidersHorizontal size={15} />
              Tune “{profile.name}”
            </button>
          </nav>
        </div>
      )}
    </header>
  )
}
