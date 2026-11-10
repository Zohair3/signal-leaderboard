import { ArrowUpRight } from 'lucide-react'
import { SNAPSHOT } from '../lib/models'
import { formatDate } from '../lib/format'
import { BrandMark } from './Brand'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="page-shell">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <BrandMark />
            <p className="site-footer__tagline">
              A leaderboard that shows its work,
              <br />
              and lets you set the terms.
            </p>
          </div>
          <div className="site-footer__col">
            <span className="footer-label">Explore</span>
            <a href="#/">Leaderboard</a>
            <a href="#/lens">Lens &amp; benchmarks</a>
            <a href="#/compare">Compare models</a>
            <a href="#/harnesses">Harnesses</a>
            <a href="#/method">Method</a>
            <a href="#/data">Data &amp; sources</a>
          </div>
          <div className="site-footer__col">
            <span className="footer-label">Evidence</span>
            {SNAPSHOT.sources.map((source) => (
              <a key={source.name} href={source.url} target="_blank" rel="noopener noreferrer">
                {source.name}
                <ArrowUpRight size={11} />
              </a>
            ))}
          </div>
          <div className="site-footer__col site-footer__col--note">
            <span className="footer-label">Snapshot</span>
            <p>
              {formatDate(SNAPSHOT.builtAt.slice(0, 10))}.
              <br />
              {SNAPSHOT.modelCount} models · {SNAPSHOT.sources.length} sources.
            </p>
            <a href="#/method" className="text-link">
              Read the limitations
              <ArrowUpRight size={12} />
            </a>
          </div>
        </div>
        <div className="site-footer__bottom">
          <p>
            Signal is an independent prototype. Not affiliated with Artificial Analysis, LMArena,
            or any model provider. Scores are opinions made explicit — not declarations of
            intelligence.
          </p>
          <span className="mono">Built with evidence, not vibes.</span>
        </div>
      </div>
    </footer>
  )
}
