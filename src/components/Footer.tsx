import { ArrowUpRight } from 'lucide-react'
import { SNAPSHOT } from '../lib/models'
import { formatDate } from '../lib/format'
import { BrandMark } from './Brand'
import { XIcon } from './ui'
import { trackEvent } from '../lib/analytics'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="page-shell">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <BrandMark />
            <p className="site-footer__tagline">
              An independent, tunable AI model leaderboard that shows its formula, sources and gaps.
            </p>
            <div className="site-footer__socials">
              <a
                className="site-footer__x"
                href="https://x.com/KlockSmith009"
                target="_blank"
                rel="me noopener noreferrer"
                onClick={() => trackEvent('footer_x_click', { handle: 'KlockSmith009' })}
              >
                <XIcon size={12} />
                <span className="site-footer__x-name">AI_Luffy</span>
                <span className="site-footer__x-handle">@KlockSmith009</span>
              </a>
              <a
                className="site-footer__x"
                href="https://github.com/Zohair3/signal-leaderboard"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
                </svg>
                <span className="site-footer__x-name">GitHub</span>
              </a>
            </div>
          </div>
          <div className="site-footer__col">
            <span className="footer-label">Explore</span>
            <a href="/">Leaderboard</a>
            <a href="/lens">Lens &amp; benchmarks</a>
            <a href="/compare">Compare models</a>
            <a href="/harnesses">Harnesses</a>
            <a href="/method">Method</a>
            <a href="/data">Data &amp; sources</a>
          </div>
          <div className="site-footer__col">
            <span className="footer-label">Sources ({SNAPSHOT.sources.length})</span>
            <div className="site-footer__sources">
              {SNAPSHOT.sources.map((source) => (
                <a
                  key={source.name}
                  className="site-footer__source-chip"
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {source.name}
                  <ArrowUpRight size={10} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
          <div className="site-footer__col site-footer__col--note">
            <span className="footer-label">Snapshot</span>
            <p>
              {formatDate(SNAPSHOT.builtAt.slice(0, 10))}
              <br />
              {SNAPSHOT.modelCount} configurations · {SNAPSHOT.sources.length} sources
            </p>
            <a href="/method" className="text-link">
              Read limitations
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
            <a
              href="https://github.com/Zohair3/signal-leaderboard/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              Release notes
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="site-footer__bottom">
          <p>
            Signal is an independent project. Not affiliated with Artificial Analysis, LMArena,
            DesignArena, or any model provider. Rankings are cohort-relative and depend on your lens.
          </p>
          <span className="mono">v2.0.0 · MIT License</span>
        </div>
      </div>
    </footer>
  )
}
