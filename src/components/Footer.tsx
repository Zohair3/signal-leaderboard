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
          </div>
        </div>
        <div className="site-footer__bottom">
          <p>
            Signal is an independent project. Not affiliated with Artificial Analysis, LMArena,
            DesignArena, or any model provider. Rankings are cohort-relative and depend on your lens.
          </p>
          <span className="mono">v1.1.0 · MIT License</span>
        </div>
      </div>
    </footer>
  )
}
