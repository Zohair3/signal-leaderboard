import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  Clock,
  ExternalLink,
  Gift,
  RefreshCw,
  Server,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { formatContext, formatDate, formatUsd } from '../lib/format'
import {
  PRIORS_ORIGIN,
  callPriorsTool,
  creatorFromPriorsLab,
  fetchPriorsModels,
  fetchPriorsStatus,
  fetchPriorsSubsidies,
  matchPriorsModel,
  type PriorsCompareResult,
  type PriorsExplainResult,
  type PriorsModelSummary,
  type PriorsStatus,
  type PriorsSubsidiesResponse,
  type PriorsWhereToUseResult,
} from '../lib/priors'
import { CreatorGlyph } from './ui'

/* ── 1. Live Subsidies & Limit Resets Panel (for /harnesses) ──────────── */

export function LiveSubsidiesPanel() {
  const [status, setStatus] = useState<PriorsStatus | null>(null)
  const [data, setData] = useState<PriorsSubsidiesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fromCache, setFromCache] = useState(false)
  const [tab, setTab] = useState<'plans' | 'resets'>('plans')

  const load = async (force = false) => {
    setLoading(true)
    setError(null)
    try {
      const s = await fetchPriorsStatus(force)
      setStatus(s.status)
      const sub = await fetchPriorsSubsidies(s.status.version, force)
      setData(sub.data)
      setFromCache(sub.fromCache)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach mypriors.com')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    void fetchPriorsStatus(false)
      .then(async (s) => {
        if (cancelled) return
        setStatus(s.status)
        const sub = await fetchPriorsSubsidies(s.status.version, false)
        if (cancelled) return
        setData(sub.data)
        setFromCache(sub.fromCache)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to reach mypriors.com')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const flatPlans = useMemo(() => {
    if (!data) return []
    const rows: Array<{
      companyId: string
      companyName: string
      planName: string
      feeUsd: number | null
      valuePerDollar: number | null
      assumed: boolean
      topModels: string
    }> = []
    for (const company of data.companies) {
      for (const plan of company.plans) {
        const activeModels = (plan.models ?? [])
          .filter((m) => !m.notCounted && typeof m.valuePerDollar === 'number')
          .slice(0, 3)
          .map((m) => `${m.name} (${(m.valuePerDollar as number).toFixed(0)}×)`)
          .join(', ')
        rows.push({
          companyId: company.id,
          companyName: company.name,
          planName: plan.name,
          feeUsd: typeof plan.feeUsd === 'number' ? plan.feeUsd : null,
          valuePerDollar: typeof plan.valuePerDollar === 'number' ? plan.valuePerDollar : null,
          assumed: Boolean(plan.assumed),
          topModels: activeModels || 'Token-based / unmeasured',
        })
      }
    }
    return rows.sort((a, b) => (b.valuePerDollar ?? -1) - (a.valuePerDollar ?? -1))
  }, [data])

  const maxVpd = Math.max(...flatPlans.map((r) => r.valuePerDollar ?? 0), 1)

  const recentResets = useMemo(() => {
    if (!data) return []
    const items: Array<{
      companyId: string
      plan: string
      date: string
      kind: string
      scope: string
      url: string
    }> = []
    for (const group of data.resets) {
      for (const ev of group.events.slice(0, 6)) {
        items.push({
          companyId: group.id,
          plan: group.plan,
          date: ev.id,
          kind: ev.kind,
          scope: ev.scope,
          url: ev.url,
        })
      }
    }
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14)
  }, [data])

  return (
    <section className="harness-section priors-embed" aria-labelledby="live-subsidies-title">
      <div className="data-section__head">
        <div>
          <h2 id="live-subsidies-title">Live subscription subsidies &amp; limit resets.</h2>
          <p>
            Measured API value bought per $1 of monthly plan fee, active promotions, and early
            quota refills streamed from the official MyPriors API.
          </p>
        </div>
        <div className="priors-embed__meta">
          {status && (
            <span className="priors-badge">
              <span className="live-dot" />
              {fromCache ? 'Cached' : 'Live'} · {status.date}
            </span>
          )}
          <button
            type="button"
            className="button button--ghost button--tiny"
            onClick={() => void load(true)}
            disabled={loading}
          >
            <RefreshCw size={12} />
            Refresh
          </button>
          <a href="/live" className="button button--ghost button--tiny">
            Open Live 576
            <ArrowUpRight size={12} />
          </a>
        </div>
      </div>

      {error && !data && (
        <div className="priors-state-box">
          <span>Could not load live MyPriors subsidies ({error}). Signal’s local harness tables above still work normally.</span>
          <button type="button" className="button button--ghost button--tiny" onClick={() => void load(true)}>
            Retry
          </button>
        </div>
      )}

      {loading && !data && (
        <div className="priors-state-box">
          <span>Loading live plan subsidies and limit-reset telemetry from mypriors.com…</span>
        </div>
      )}

      {data && (
        <>
          {data.promotions.length > 0 && (
            <div className="priors-promo-strip">
              {data.promotions.map((promo) => (
                <a
                  key={`${promo.id}-${promo.from}`}
                  href={promo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="priors-promo-card"
                >
                  <span className="priors-promo-card__badge">
                    <Gift size={12} />
                    {promo.multiple}× active promo
                  </span>
                  <strong>{promo.plan}</strong>
                  <small>
                    {promo.scope} · until {formatDate(promo.until.slice(0, 10))}
                  </small>
                  <ExternalLink size={12} />
                </a>
              ))}
            </div>
          )}

          <div className="priors-subtabs" role="tablist" aria-label="Subsidies view">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'plans'}
              className={`lens-seg__btn${tab === 'plans' ? ' is-active' : ''}`}
              onClick={() => setTab('plans')}
            >
              <TrendingUp size={13} />
              Value per $1 ({flatPlans.length} plans)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'resets'}
              className={`lens-seg__btn${tab === 'resets' ? ' is-active' : ''}`}
              onClick={() => setTab('resets')}
            >
              <Clock size={13} />
              Early limit resets ({recentResets.length})
            </button>
          </div>

          {tab === 'plans' ? (
            <div className="harness-table-wrap">
              <table className="harness-table">
                <thead>
                  <tr>
                    <th scope="col">Plan</th>
                    <th scope="col">Monthly fee</th>
                    <th scope="col">API value per $1</th>
                    <th scope="col">Implied monthly API value</th>
                    <th scope="col">Counted models</th>
                  </tr>
                </thead>
                <tbody>
                  {flatPlans.map((row) => (
                    <tr key={`${row.companyId}-${row.planName}`}>
                      <th scope="row">
                        <div className="priors-model-cell">
                          <CreatorGlyph creator={creatorFromPriorsLab(row.companyId, row.companyName)} size="sm" />
                          <span>
                            <strong>{row.planName}</strong>
                            <small>{row.companyName}{row.assumed ? ' · modeled' : ''}</small>
                          </span>
                        </div>
                      </th>
                      <td>{row.feeUsd != null ? `${formatUsd(row.feeUsd)}/mo` : '—'}</td>
                      <td>
                        {row.valuePerDollar != null ? (
                          <div className="priors-bar-cell">
                            <b>${row.valuePerDollar.toFixed(1)}×</b>
                            <span className="priors-mini-track">
                              <span style={{ width: `${Math.max(4, (row.valuePerDollar / maxVpd) * 100)}%` }} />
                            </span>
                          </div>
                        ) : (
                          <span className="muted">unmeasured</span>
                        )}
                      </td>
                      <td>
                        <b>
                          {row.feeUsd != null && row.valuePerDollar != null
                            ? formatUsd(row.feeUsd * row.valuePerDollar)
                            : '—'}
                        </b>
                      </td>
                      <td className="priors-muted-cell">{row.topModels}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="priors-resets-grid">
              {recentResets.map((ev) => (
                <a
                  key={`${ev.companyId}-${ev.date}`}
                  href={ev.url}
                  target="_blank"
                  rel="noreferrer"
                  className="priors-reset-card"
                >
                  <div className="priors-reset-card__top">
                    <span className={`priors-kind-pill${ev.kind === 'banked' ? ' is-banked' : ''}`}>
                      {ev.kind === 'banked' ? 'Banked refill' : 'Quota reset'}
                    </span>
                    <span className="mono">{formatDate(ev.date.slice(0, 10))}</span>
                  </div>
                  <strong>{ev.plan}</strong>
                  <small>{ev.scope}</small>
                </a>
              ))}
            </div>
          )}

          <p className="priors-attribution">
            Live subsidy data via{' '}
            <a href={`${PRIORS_ORIGIN}/subsidies`} target="_blank" rel="noreferrer">
              Priors (mypriors.com)
              <ArrowUpRight size={11} />
            </a>{' '}
            and cited sources ({data.sources.map((s) => s.name).join(', ')}).
          </p>
        </>
      )}
    </section>
  )
}

/* ── 2. Live Model Cross-Check Panel (for /model/:slug) ───────────────── */

export function LiveModelPriorsPanel({
  modelName,
  modelSlug,
}: {
  modelName: string
  modelSlug: string
}) {
  const [matched, setMatched] = useState<PriorsModelSummary | null>(null)
  const [explain, setExplain] = useState<PriorsExplainResult | null>(null)
  const [where, setWhere] = useState<PriorsWhereToUseResult | null>(null)
  const [status, setStatus] = useState<PriorsStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      setLoading(true)
      setError(null)
      setNotFound(false)
      try {
        const s = await fetchPriorsStatus(false)
        if (cancelled) return
        setStatus(s.status)
        const catalog = await fetchPriorsModels(s.status.version, false)
        if (cancelled) return
        const match = matchPriorsModel(modelName, modelSlug, catalog.data)
        if (!match) {
          setNotFound(true)
          setLoading(false)
          return
        }
        setMatched(match)
        const [expRes, wtuRes] = await Promise.allSettled([
          callPriorsTool<PriorsExplainResult>('explain_model', { model: match.id }, s.status.version),
          callPriorsTool<PriorsWhereToUseResult>('where_to_use', { model: match.id }, s.status.version),
        ])
        if (cancelled) return
        if (expRes.status === 'fulfilled') setExplain(expRes.value)
        if (wtuRes.status === 'fulfilled') setWhere(wtuRes.value)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to reach mypriors.com')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [modelName, modelSlug])

  if (notFound) return null

  return (
    <section className="detail-section priors-embed" aria-labelledby="priors-model-title">
      <div className="section-heading section-heading--compact">
        <div>
          <span className="eyebrow">Live MyPriors cross-check</span>
          <h2 id="priors-model-title">
            {matched ? `${matched.name} across ${status?.benchmarks ?? 576} live benchmarks.` : 'Live benchmark cross-check.'}
          </h2>
          <p>
            Independent live standing, benchmark pulls, API endpoints, and subscription multipliers
            pulled from the official MyPriors API.
          </p>
        </div>
        <div className="priors-embed__meta">
          {status && (
            <span className="priors-badge">
              <span className="live-dot" />
              Live · {status.date}
            </span>
          )}
          {matched && (
            <a href={matched.page} target="_blank" rel="noreferrer" className="button button--ghost button--tiny">
              Priors page
              <ArrowUpRight size={12} />
            </a>
          )}
        </div>
      </div>

      {loading && (
        <div className="priors-state-box">
          <span>Fetching live MyPriors standing, benchmark pulls, and routing for {modelName}…</span>
        </div>
      )}

      {error && !loading && (
        <div className="priors-state-box">
          <span>Live Priors cross-check unavailable right now ({error}).</span>
        </div>
      )}

      {!loading && matched && (
        <div className="priors-model-grid">
          <div className="priors-card">
            <div className="priors-card__head">
              <span className="eyebrow">Live frontier standing</span>
              {explain?.rank != null && <span className="priors-rank-chip">#{explain.rank} overall</span>}
            </div>
            <div className="priors-kpi-row">
              <div>
                <small>Priors score</small>
                <b>{explain?.score != null ? explain.score.toFixed(1) : '—'}</b>
              </div>
              <div>
                <small>Live benchmarks</small>
                <b>{matched.scores}</b>
              </div>
              <div>
                <small>Released</small>
                <b>{matched.released ? formatDate(matched.released) : '—'}</b>
              </div>
            </div>
            {explain && explain.benchmarks.length > 0 && (
              <div className="priors-bench-pulls">
                <span className="eyebrow">Key benchmark placements</span>
                {explain.benchmarks.slice(0, 6).map((b) => (
                  <div className="priors-pull-row" key={b.id}>
                    <span className="priors-pull-row__name">
                      {b.name}
                      {b.estimated && <small>est.</small>}
                    </span>
                    <span className="priors-pull-row__val">
                      {typeof b.value === 'number' ? b.value.toFixed(1) : '—'}
                    </span>
                    <span className="priors-pull-row__rank">
                      {b.rankOnBenchmark != null ? `#${b.rankOnBenchmark}` : '—'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="priors-card">
            <div className="priors-card__head">
              <span className="eyebrow">Where to run it (live)</span>
              <Server size={14} />
            </div>
            {where && where.plans.length > 0 && (
              <div className="priors-sublist">
                <span className="priors-sublist__label">Subscription plans (API value per $1)</span>
                {where.plans.slice(0, 4).map((p) => (
                  <div className="priors-route-row" key={p.plan}>
                    <span>{p.plan}</span>
                    <b>{typeof p.feeUsd === 'number' ? `${formatUsd(p.feeUsd)}/mo` : '—'}</b>
                    <span className="priors-vpd-pill">
                      {typeof p.valuePerDollar === 'number' ? `$${p.valuePerDollar.toFixed(0)}× / $1` : 'n/a'}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {where && where.providers.length > 0 && (
              <div className="priors-sublist">
                <span className="priors-sublist__label">API providers</span>
                {where.providers.slice(0, 5).map((pr) => (
                  <div className="priors-route-row" key={pr.provider}>
                    <span>{pr.provider}</span>
                    <small>
                      {pr.input != null && pr.output != null ? `$${pr.input}/$${pr.output} per 1M` : 'Pricing n/a'}
                      {pr.context ? ` · ${formatContext(pr.context)}` : ''}
                    </small>
                    <span className="mono">{pr.speed ? `${Math.round(pr.speed)} t/s` : pr.uptime ? `${pr.uptime}% up` : '—'}</span>
                  </div>
                ))}
              </div>
            )}
            {(!where || (where.plans.length === 0 && where.providers.length === 0)) && (
              <p className="muted">No live routing rows returned for this model ID.</p>
            )}
          </div>
        </div>
      )}

      <p className="priors-attribution">
        Live cross-check powered by{' '}
        <a href={PRIORS_ORIGIN} target="_blank" rel="noreferrer">
          Priors (mypriors.com)
          <ArrowUpRight size={11} />
        </a>
        . Signal’s local snapshot receipts above remain unchanged.
      </p>
    </section>
  )
}

/* ── 3. Live Head-to-Head Priors Gap Check (for /compare) ─────────────── */

export function LiveComparePriorsPanel({
  modelA,
  modelB,
}: {
  modelA: { name: string; slug: string }
  modelB: { name: string; slug: string }
}) {
  const [result, setResult] = useState<PriorsCompareResult | null>(null)
  const [names, setNames] = useState<[string, string] | null>(null)
  const [status, setStatus] = useState<PriorsStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      setLoading(true)
      setUnavailable(false)
      setResult(null)
      try {
        const s = await fetchPriorsStatus(false)
        if (cancelled) return
        setStatus(s.status)
        const catalog = await fetchPriorsModels(s.status.version, false)
        if (cancelled) return
        const matchA = matchPriorsModel(modelA.name, modelA.slug, catalog.data)
        const matchB = matchPriorsModel(modelB.name, modelB.slug, catalog.data)
        if (!matchA || !matchB || matchA.id === matchB.id) {
          setUnavailable(true)
          setLoading(false)
          return
        }
        const cmp = await callPriorsTool<PriorsCompareResult>(
          'compare_models',
          { a: matchA.id, b: matchB.id },
          s.status.version,
        )
        if (cancelled) return
        setNames([matchA.name, matchB.name])
        setResult(cmp)
      } catch {
        if (!cancelled) setUnavailable(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [modelA.name, modelA.slug, modelB.name, modelB.slug])

  if (unavailable) return null

  return (
    <section className="compare-section priors-embed" aria-labelledby="priors-compare-title">
      <div className="compare-section__head">
        <div>
          <h2 id="priors-compare-title">Live 576-benchmark swing check (MyPriors).</h2>
          <p>
            Exact point-contribution swings separating these two models in the live MyPriors
            General Frontier index.
          </p>
        </div>
        <div className="priors-embed__meta">
          {status && (
            <span className="priors-badge">
              <span className="live-dot" />
              Live · {status.date}
            </span>
          )}
          <a href="/live" className="button button--ghost button--tiny">
            Explore Live 576
            <ArrowUpRight size={12} />
          </a>
        </div>
      </div>

      {loading && (
        <div className="priors-state-box">
          <Activity size={14} />
          <span>Running live MyPriors head-to-head comparison…</span>
        </div>
      )}

      {!loading && result && names && (
        <div className="priors-compare-wrap">
          <div className="priors-compare-summary">
            <span className="priors-badge">
              <Sparkles size={12} />
              Live gap: {typeof result.gap === 'number' ? Math.abs(result.gap).toFixed(1) : '—'} pts
            </span>
            <span className="muted">
              Showing the largest individual benchmark swings between {names[0]} and {names[1]}.
            </span>
          </div>
          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">Benchmark</th>
                  <th scope="col">Weight</th>
                  <th scope="col">{names[0]}</th>
                  <th scope="col">{names[1]}</th>
                  <th scope="col">Favours</th>
                  <th scope="col">Swing</th>
                </tr>
              </thead>
              <tbody>
                {result.benchmarks.slice(0, 10).map((row) => {
                  const valA = row[names[0]]
                  const valB = row[names[1]]
                  return (
                    <tr key={row.benchmark}>
                      <th scope="row">{row.benchmark}</th>
                      <td>{row.share}%</td>
                      <td>{typeof valA === 'number' ? valA.toFixed(1) : '—'}</td>
                      <td>{typeof valB === 'number' ? valB.toFixed(1) : '—'}</td>
                      <td>
                        <span className="priors-favour-pill">
                          <Zap size={11} />
                          {row.favours ?? 'Tie'}
                        </span>
                      </td>
                      <td><b>{typeof row.points === 'number' ? `+${Math.abs(row.points).toFixed(2)} pts` : '—'}</b></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="priors-attribution">
            Live swing analysis via{' '}
            <a href={`${PRIORS_ORIGIN}/compare`} target="_blank" rel="noreferrer">
              Priors (mypriors.com)
              <ArrowUpRight size={11} />
            </a>
            .
          </p>
        </div>
      )}
    </section>
  )
}
