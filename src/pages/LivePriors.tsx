import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Compass,
  ExternalLink,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Sliders,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react'
import { CreatorGlyph } from '../components/ui'
import { formatContext, formatDate, formatDuration, formatUsd } from '../lib/format'
import { navigate, usePersistentState } from '../lib/hooks'
import {
  PRIORS_ORIGIN,
  PRIORS_TOPICS,
  callPriorsTool,
  creatorFromPriorsLab,
  fetchPriorsBenchmarkDetail,
  fetchPriorsBenchmarks,
  fetchPriorsModelDetail,
  fetchPriorsModels,
  fetchPriorsStatus,
  fetchPriorsTop,
  type PriorsBenchmarkDetail,
  type PriorsBenchmarkSummary,
  type PriorsExplainResult,
  type PriorsFitResult,
  type PriorsHistoryResponse,
  type PriorsModelDetail,
  type PriorsModelSummary,
  type PriorsParetoResponse,
  type PriorsStatus,
  type PriorsTopResponse,
  type PriorsWhereToUseResult,
} from '../lib/priors'

type LiveTab = 'rankings' | 'benchmarks' | 'fitter' | 'models'
type RankingsView = 'table' | 'pareto' | 'history'
type ParetoAxis = 'cost' | 'time' | 'speed' | 'latency' | 'tokens'

const LINE_COLORS = ['#2556bf', '#1b7a5a', '#ad6b14', '#5d46ad', '#b03a3a', '#3a7a8a']

/* ── Pareto Frontier SVG Plot ─────────────────────────────────────────── */

function ParetoFrontierChart({
  data,
  axis,
}: {
  data: PriorsParetoResponse
  axis: ParetoAxis
}) {
  const [hovered, setHovered] = useState<string | null>(null)
  const width = 900
  const height = 400
  const pad = { top: 28, right: 32, bottom: 48, left: 56 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom

  const valid = useMemo(
    () => data.points.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.score)),
    [data.points],
  )
  const xVals = valid.map((p) => p.x)
  const yVals = valid.map((p) => p.score)
  const minX = axis === 'cost' ? 0 : Math.min(...xVals, 0)
  const maxX = Math.max(...xVals, 1)
  const minY = Math.max(0, Math.floor((Math.min(...yVals, 20) - 5) / 5) * 5)
  const maxY = Math.min(100, Math.ceil((Math.max(...yVals, 70) + 5) / 5) * 5)

  const xScale = (v: number) =>
    pad.left + ((v - minX) / Math.max(0.0001, maxX - minX)) * innerW
  const yScale = (v: number) =>
    pad.top + innerH - ((v - minY) / Math.max(1, maxY - minY)) * innerH

  const frontierSorted = useMemo(
    () => [...data.frontier].filter((p) => Number.isFinite(p.x)).sort((a, b) => a.x - b.x),
    [data.frontier],
  )

  const axisLabel: Record<ParetoAxis, string> = {
    cost: 'Cost per task (USD, linear)',
    time: 'Task duration (seconds)',
    speed: 'Output speed (tok/s)',
    latency: 'Time to first token (s)',
    tokens: 'Output tokens per task',
  }

  const xAxisTitle =
    axis === 'cost'
      ? axisLabel.cost
      : typeof data.x === 'object' && data.x?.name
        ? data.x.name.replace(/,\s*log\)/i, ', linear)')
        : axisLabel[axis]

  const formatAxisVal = (v: number) => {
    if (axis === 'cost') return `$${v < 1 ? v.toFixed(2) : v.toFixed(1)}`
    if (axis === 'time' || axis === 'latency') return `${Math.round(v)}s`
    if (axis === 'speed') return `${Math.round(v)} t/s`
    return `${Math.round(v)}`
  }

  const activePoint = valid.find((p) => p.label === hovered) ?? frontierSorted[frontierSorted.length - 1]

  return (
    <div className="priors-viz-card">
      <div className="priors-viz-card__bar">
        <div className="priors-viz-legend">
          <span><i className="is-frontier" /> Pareto optimal ({data.frontier.length})</span>
          <span><i className="is-other" /> Other frontier models ({valid.length - data.frontier.length})</span>
        </div>
        {activePoint && (
          <div className="priors-viz-readout">
            <strong>{activePoint.model}</strong>
            <span>{activePoint.effort ?? 'best'}</span>
            <b>{activePoint.score.toFixed(1)} pts</b>
            <span>{formatAxisVal(activePoint.x)}</span>
          </div>
        )}
      </div>

      <div className="priors-svg-wrap">
        <svg viewBox={`0 0 ${width} ${height}`} className="priors-svg" role="img" aria-label={`Pareto frontier of score vs ${xAxisTitle}`}>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const yVal = minY + (maxY - minY) * t
            const y = yScale(yVal)
            return (
              <g key={`y-${t}`}>
                <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="var(--grid)" strokeWidth={1} />
                <text x={pad.left - 10} y={y + 3} textAnchor="end" className="chart-axis">
                  {Math.round(yVal)}
                </text>
              </g>
            )
          })}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const xVal = minX + (maxX - minX) * t
            const x = xScale(xVal)
            return (
              <g key={`x-${t}`}>
                <line x1={x} x2={x} y1={pad.top} y2={pad.top + innerH} stroke="var(--grid)" strokeWidth={1} />
                <text x={x} y={pad.top + innerH + 18} textAnchor="middle" className="chart-axis">
                  {formatAxisVal(xVal)}
                </text>
              </g>
            )
          })}

          <text x={pad.left} y={16} className="chart-axis chart-axis--label">
            PRIORS SCORE ↑
          </text>
          <text x={width - pad.right} y={height - 8} textAnchor="end" className="chart-axis chart-axis--label">
            {xAxisTitle.toUpperCase()} →
          </text>

          {frontierSorted.length > 1 && (
            <path
              d={frontierSorted.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(p.x)} ${yScale(p.score)}`).join(' ')}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2}
              strokeDasharray="4 4"
            />
          )}

          {valid.map((p) => {
            const cx = xScale(p.x)
            const cy = yScale(p.score)
            const isHover = hovered === p.label
            return (
              <g
                key={p.label}
                onMouseEnter={() => setHovered(p.label)}
                onMouseLeave={() => setHovered(null)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHover ? 7 : p.onFrontier ? 5.5 : 4}
                  fill={p.onFrontier ? 'var(--accent)' : 'var(--ink-3)'}
                  fillOpacity={p.onFrontier || isHover ? 0.92 : 0.42}
                  stroke="var(--surface)"
                  strokeWidth={1.5}
                />
                {(p.onFrontier || isHover) && (
                  <text
                    x={cx + (cx > width * 0.72 ? -9 : 9)}
                    y={cy + 3}
                    textAnchor={cx > width * 0.72 ? 'end' : 'start'}
                    className="chart-label"
                  >
                    {p.model}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      {data.frontier.length > 0 && (
        <div className="priors-frontier-chips">
          {frontierSorted.map((p) => (
            <div className="priors-frontier-chip" key={p.label}>
              <CreatorGlyph creator={creatorFromPriorsLab(p.lab)} size="sm" />
              <div>
                <strong>{p.model}</strong>
                <small>{p.score.toFixed(1)} pts · {formatAxisVal(p.x)}</small>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── Rank History Timeline SVG Chart ──────────────────────────────────── */

function HistoryTimelineChart({
  data,
}: {
  data: PriorsHistoryResponse
}) {
  const width = 900
  const height = 360
  const pad = { top: 24, right: 28, bottom: 42, left: 52 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom

  const frames = useMemo(() => {
    const step = Math.max(1, Math.floor(data.frames.length / 40))
    return data.frames.filter((_, i) => i % step === 0 || i === data.frames.length - 1)
  }, [data.frames])

  const seriesModels = useMemo(() => {
    const latest = frames[frames.length - 1]
    if (!latest) return []
    return latest.rows.slice(0, 6).map((r) => r.model)
  }, [frames])

  const allScores = frames.flatMap((f) =>
    f.rows.filter((r) => seriesModels.includes(r.model)).map((r) => r.score),
  )
  const minY = Math.max(0, Math.floor((Math.min(...allScores, 40) - 5) / 5) * 5)
  const maxY = Math.min(100, Math.ceil((Math.max(...allScores, 80) + 5) / 5) * 5)

  const xScale = (idx: number) =>
    pad.left + (idx / Math.max(1, frames.length - 1)) * innerW
  const yScale = (val: number) =>
    pad.top + innerH - ((val - minY) / Math.max(1, maxY - minY)) * innerH

  return (
    <div className="priors-viz-card">
      <div className="priors-viz-card__bar">
        <div className="priors-viz-legend">
          {seriesModels.map((name, idx) => (
            <span key={name}>
              <i style={{ background: LINE_COLORS[idx % LINE_COLORS.length] }} />
              {name}
            </span>
          ))}
        </div>
        <span className="muted mono">
          {frames[0]?.date} → {frames[frames.length - 1]?.date} ({data.frames.length} daily snapshots)
        </span>
      </div>

      <div className="priors-svg-wrap">
        <svg viewBox={`0 0 ${width} ${height}`} className="priors-svg" role="img" aria-label="Historical frontier score trends">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const yVal = minY + (maxY - minY) * t
            const y = yScale(yVal)
            return (
              <g key={`hy-${t}`}>
                <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="var(--grid)" strokeWidth={1} />
                <text x={pad.left - 10} y={y + 3} textAnchor="end" className="chart-axis">
                  {Math.round(yVal)}
                </text>
              </g>
            )
          })}
          {[0, 0.33, 0.66, 1].map((t) => {
            const idx = Math.round(t * (frames.length - 1))
            const f = frames[idx]
            if (!f) return null
            return (
              <text key={`hx-${idx}`} x={xScale(idx)} y={pad.top + innerH + 20} textAnchor="middle" className="chart-axis">
                {f.date.slice(5)}
              </text>
            )
          })}

          {seriesModels.map((modelName, mIdx) => {
            const pts: Array<{ x: number; y: number }> = []
            frames.forEach((frame, fIdx) => {
              const row = frame.rows.find((r) => r.model === modelName)
              if (row) pts.push({ x: xScale(fIdx), y: yScale(row.score) })
            })
            if (pts.length < 2) return null
            const color = LINE_COLORS[mIdx % LINE_COLORS.length]
            return (
              <g key={modelName}>
                <path
                  d={pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r={3.8} fill={color} />
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

/* ── Main /live Page ──────────────────────────────────────────────────── */

export function LivePriors({ initialTab }: { initialTab?: string }) {
  const validTab = (v?: string): LiveTab =>
    v === 'benchmarks' || v === 'fitter' || v === 'models' ? v : 'rankings'

  const [tab, setTab] = useState<LiveTab>(() => validTab(initialTab))
  const [status, setStatus] = useState<PriorsStatus | null>(null)
  const [statusCached, setStatusCached] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  // Tab 1: Field Rankings + Pareto + History
  const [selectedTopics, setSelectedTopics] = usePersistentState<string[]>(
    'signal:priors-topics:v1',
    [],
    (v): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string'),
  )
  const [sortBy, setSortBy] = useState<'rank' | 'cost' | 'planCost' | 'speed'>('rank')
  const [openOnly, setOpenOnly] = useState(false)
  const [maxCost, setMaxCost] = useState<string>('')
  const [rankingsView, setRankingsView] = useState<RankingsView>('table')
  const [topData, setTopData] = useState<PriorsTopResponse | null>(null)

  const [paretoAxis, setParetoAxis] = useState<ParetoAxis>('cost')
  const [paretoData, setParetoData] = useState<{ axis: ParetoAxis; res: PriorsParetoResponse } | null>(null)

  const [historyMode, setHistoryMode] = useState<'fixed' | 'adapting'>('fixed')
  const [historyData, setHistoryData] = useState<PriorsHistoryResponse | null>(null)

  // Tab 2: 576-Benchmark Atlas
  const [benchmarks, setBenchmarks] = useState<PriorsBenchmarkSummary[]>([])
  const [benchQuery, setBenchQuery] = useState('')
  const [benchCategory, setBenchCategory] = useState('all')
  const [selectedBenchId, setSelectedBenchId] = useState<string | null>(null)
  const [benchDetail, setBenchDetail] = useState<PriorsBenchmarkDetail | null>(null)

  // Tab 3: Rank Fitter
  const [fitOrder, setFitOrder] = usePersistentState<string[]>(
    'signal:priors-fit-order:v1',
    ['claude-opus-5.6', 'gpt-6.3-astra', 'gemini-4-neon', 'deepseek-v4.1-flash-1214'],
    (v): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string'),
  )
  const [fitFocus, setFitFocus] = useState<'general' | 'capabilities' | 'knowledge' | 'problem-solving'>('general')
  const [fitSearch, setFitSearch] = useState('')
  const [fitResult, setFitResult] = useState<PriorsFitResult | null>(null)
  const [fitLoading, setFitLoading] = useState(false)
  const [fitError, setFitError] = useState<string | null>(null)

  // Tab 4: 756-Model Explorer
  const [models, setModels] = useState<PriorsModelSummary[]>([])
  const [modelQuery, setModelQuery] = useState('')
  const [modelLab, setModelLab] = useState('all')
  const [modelOpenOnly, setModelOpenOnly] = useState(false)
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null)
  const [modelDetail, setModelDetail] = useState<PriorsModelDetail | null>(null)
  const [modelExplain, setModelExplain] = useState<PriorsExplainResult | null>(null)
  const [modelWhere, setModelWhere] = useState<PriorsWhereToUseResult | null>(null)

  const topLoading = Boolean(status && !topData)
  const paretoLoading = Boolean(status && (!paretoData || paretoData.axis !== paretoAxis))
  const historyLoading = Boolean(status && (!historyData || historyData.mode !== historyMode))
  const benchLoading = Boolean(status && benchmarks.length === 0)
  const benchDetailLoading = Boolean(status && selectedBenchId && benchDetail?.id !== selectedBenchId)
  const modelsLoading = Boolean(status && models.length === 0)
  const modelDetailLoading = Boolean(status && selectedModelId && modelDetail?.id !== selectedModelId)

  const loadStatus = useCallback(async (force = false) => {
    setRefreshing(true)
    setStatusError(null)
    try {
      const res = await fetchPriorsStatus(force)
      setStatus(res.status)
      setStatusCached(res.fromCache)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to reach mypriors.com')
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void fetchPriorsStatus(false)
      .then((res) => {
        if (cancelled) return
        setStatus(res.status)
        setStatusCached(res.fromCache)
      })
      .catch((err) => {
        if (!cancelled) {
          setStatusError(err instanceof Error ? err.message : 'Unable to reach mypriors.com')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const switchTab = (next: LiveTab) => {
    setTab(next)
    navigate({ name: 'live', tab: next === 'rankings' ? undefined : next })
  }

  // Load rankings when status or filters change
  useEffect(() => {
    if (!status || tab !== 'rankings' || rankingsView !== 'table') return
    let cancelled = false
    const parsedMax = maxCost.trim() ? Number(maxCost) : null
    void fetchPriorsTop({
      topic: selectedTopics.join(','),
      top: 40,
      sort: sortBy,
      maxCost: parsedMax && Number.isFinite(parsedMax) ? parsedMax : null,
      open: openOnly,
      version: status.version,
    })
      .then((res) => {
        if (!cancelled) setTopData(res.data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [status, tab, rankingsView, selectedTopics, sortBy, maxCost, openOnly])

  // Load Pareto when Pareto subview is active
  useEffect(() => {
    if (!status || tab !== 'rankings' || rankingsView !== 'pareto') return
    let cancelled = false
    void callPriorsTool<PriorsParetoResponse>(
      'pareto_frontier',
      { x: paretoAxis, efforts: 'best' },
      status.version,
    )
      .then((res) => {
        if (!cancelled) setParetoData({ axis: paretoAxis, res })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [status, tab, rankingsView, paretoAxis])

  // Load History when History subview is active
  useEffect(() => {
    if (!status || tab !== 'rankings' || rankingsView !== 'history') return
    let cancelled = false
    void callPriorsTool<PriorsHistoryResponse>(
      'index_history',
      { mode: historyMode, top: 8 },
      status.version,
    )
      .then((res) => {
        if (!cancelled) setHistoryData(res)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [status, tab, rankingsView, historyMode])

  // Load 576 benchmarks catalog when needed
  useEffect(() => {
    if (!status || tab !== 'benchmarks' || benchmarks.length > 0) return
    let cancelled = false
    void fetchPriorsBenchmarks(status.version)
      .then((res) => {
        if (!cancelled) setBenchmarks(res.data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [status, tab, benchmarks.length])

  // Load single benchmark leaderboard when clicked
  useEffect(() => {
    if (!status || !selectedBenchId) return
    let cancelled = false
    void fetchPriorsBenchmarkDetail(selectedBenchId, status.version)
      .then((res) => {
        if (!cancelled) setBenchDetail(res.data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [status, selectedBenchId])

  // Load 756 models catalog when Models or Fitter tab is active
  useEffect(() => {
    if (!status || (tab !== 'models' && tab !== 'fitter') || models.length > 0) return
    let cancelled = false
    void fetchPriorsModels(status.version)
      .then((res) => {
        if (!cancelled) setModels(res.data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [status, tab, models.length])

  // Load selected model detail in 756-model explorer
  useEffect(() => {
    if (!status || !selectedModelId) return
    let cancelled = false
    void Promise.allSettled([
      fetchPriorsModelDetail(selectedModelId, status.version),
      callPriorsTool<PriorsExplainResult>('explain_model', { model: selectedModelId }, status.version),
      callPriorsTool<PriorsWhereToUseResult>('where_to_use', { model: selectedModelId }, status.version),
    ]).then(([det, exp, wtu]) => {
      if (cancelled) return
      setModelDetail(det.status === 'fulfilled' ? det.value.data : null)
      setModelExplain(exp.status === 'fulfilled' ? exp.value : null)
      setModelWhere(wtu.status === 'fulfilled' ? wtu.value : null)
    })
    return () => {
      cancelled = true
    }
  }, [status, selectedModelId])

  const toggleTopic = (topicId: string) => {
    if (!topicId) {
      setSelectedTopics([])
      return
    }
    setSelectedTopics((cur) =>
      cur.includes(topicId) ? cur.filter((x) => x !== topicId) : [...cur, topicId].slice(-4),
    )
  }

  const allBenchCategories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const b of benchmarks) {
      for (const c of b.categories) counts.set(c, (counts.get(c) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [benchmarks])

  const filteredBenchmarks = useMemo(() => {
    const q = benchQuery.trim().toLowerCase()
    return benchmarks
      .filter((b) => {
        if (benchCategory !== 'all' && !b.categories.includes(benchCategory)) return false
        if (!q) return true
        return `${b.name} ${b.id} ${b.description} ${b.categories.join(' ')}`.toLowerCase().includes(q)
      })
      .sort((a, b) => b.scores - a.scores)
  }, [benchmarks, benchQuery, benchCategory])

  const allLabs = useMemo(() => {
    const map = new Map<string, string>()
    for (const m of models) map.set(m.lab, m.labName || m.lab)
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [models])

  const filteredModels = useMemo(() => {
    const q = modelQuery.trim().toLowerCase()
    return models
      .filter((m) => {
        if (modelLab !== 'all' && m.lab !== modelLab) return false
        if (modelOpenOnly && !m.openWeights) return false
        if (!q) return true
        return `${m.name} ${m.id} ${m.labName}`.toLowerCase().includes(q)
      })
      .sort((a, b) => b.scores - a.scores)
  }, [models, modelQuery, modelLab, modelOpenOnly])

  const fitCandidates = useMemo(() => {
    const q = fitSearch.trim().toLowerCase()
    if (!q) return []
    return models
      .filter((m) => !fitOrder.includes(m.id) && `${m.name} ${m.id} ${m.labName}`.toLowerCase().includes(q))
      .sort((a, b) => b.scores - a.scores)
      .slice(0, 6)
  }, [models, fitOrder, fitSearch])

  const moveFitItem = (index: number, delta: -1 | 1) => {
    setFitOrder((cur) => {
      const target = index + delta
      if (target < 0 || target >= cur.length) return cur
      const next = [...cur]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  const runFitRanking = async () => {
    if (fitOrder.length < 2) return
    setFitLoading(true)
    setFitError(null)
    try {
      const res = await callPriorsTool<PriorsFitResult>(
        'fit_ranking',
        { order: fitOrder, focus: fitFocus },
        status?.version,
      )
      setFitResult(res)
    } catch (err) {
      setFitError(err instanceof Error ? err.message : 'Unable to run fit_ranking')
    } finally {
      setFitLoading(false)
    }
  }

  const modelById = useMemo(() => {
    const map = new Map<string, PriorsModelSummary>()
    for (const m of models) map.set(m.id, m)
    return map
  }, [models])

  return (
    <div className="live-page page-shell">
      <header className="page-hero page-hero--compact">
        <div className="page-hero__top">
          <div>
            <div className="lens-wb-head__row">
              <h1>Benchmark Atlas</h1>
              {status && (
                <span className="priors-badge">
                  <span className="live-dot" />
                  {statusCached ? 'Cached' : 'Live'} · {status.benchmarks} benchmarks · {status.models} models
                </span>
              )}
            </div>
            <p className="page-hero__deck">
              Deep-dive multi-field rankings, linear cost Pareto frontiers, full 581-benchmark
              atlas, reverse weight fitting, and 776-model lookup powered directly by{' '}
              <a href={PRIORS_ORIGIN} target="_blank" rel="noreferrer" className="text-link">
                MyPriors
              </a>
              , the same source powering Signal’s main leaderboard and lenses.
            </p>
          </div>
          <div className="page-hero__actions">
            <button
              type="button"
              className="button button--ghost"
              onClick={() => void loadStatus(true)}
              disabled={refreshing}
            >
              <RefreshCw size={13} />
              {refreshing ? 'Checking…' : 'Sync live'}
            </button>
            <a href="/" className="button button--dark">
              Signal Board
              <ArrowUpRight size={13} />
            </a>
          </div>
        </div>

        <div className="live-tabs-bar" role="tablist" aria-label="Live MyPriors tools">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'rankings'}
            className={`live-tab-btn${tab === 'rankings' ? ' is-active' : ''}`}
            onClick={() => switchTab('rankings')}
          >
            <BarChart3 size={14} />
            Field Rankings &amp; Frontier
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'benchmarks'}
            className={`live-tab-btn${tab === 'benchmarks' ? ' is-active' : ''}`}
            onClick={() => switchTab('benchmarks')}
          >
            <BookOpen size={14} />
            Benchmark Catalog
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'fitter'}
            className={`live-tab-btn${tab === 'fitter' ? ' is-active' : ''}`}
            onClick={() => switchTab('fitter')}
          >
            <Sliders size={14} />
            Rank Fitter
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'models'}
            className={`live-tab-btn${tab === 'models' ? ' is-active' : ''}`}
            onClick={() => switchTab('models')}
          >
            <Compass size={14} />
            Model Directory
          </button>
        </div>
      </header>

      {statusError && !status && (
        <div className="priors-state-box">
          <span>Unable to connect to mypriors.com ({statusError}).</span>
          <button type="button" className="button button--ghost button--tiny" onClick={() => void loadStatus(true)}>
            Retry
          </button>
        </div>
      )}

      {/* ── TAB 1: Field Rankings, Pareto Frontier & History ──────────── */}
      {tab === 'rankings' && (
        <div className="live-section">
          <div className="live-toolbar">
            <div className="lens-seg" role="tablist" aria-label="Rankings view mode">
              <button
                type="button"
                role="tab"
                aria-selected={rankingsView === 'table'}
                className={`lens-seg__btn${rankingsView === 'table' ? ' is-active' : ''}`}
                onClick={() => setRankingsView('table')}
              >
                <Layers size={13} />
                Ranked table
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rankingsView === 'pareto'}
                className={`lens-seg__btn${rankingsView === 'pareto' ? ' is-active' : ''}`}
                onClick={() => setRankingsView('pareto')}
              >
                <Sparkles size={13} />
                Pareto frontier
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rankingsView === 'history'}
                className={`lens-seg__btn${rankingsView === 'history' ? ' is-active' : ''}`}
                onClick={() => setRankingsView('history')}
              >
                <TrendingUp size={13} />
                Rank history
              </button>
            </div>

            {rankingsView === 'table' && (
              <div className="live-filters">
                <label className="live-filter-inline">
                  <span>Sort</span>
                  <select
                    className="select lens-select-compact"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  >
                    <option value="rank">Standing</option>
                    <option value="cost">API cost / task</option>
                    <option value="planCost">Plan cost / task</option>
                    <option value="speed">Output speed</option>
                  </select>
                </label>
                <label className="live-filter-inline">
                  <span>Max $/task</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    placeholder="Any"
                    className="input live-cost-input"
                    value={maxCost}
                    onChange={(e) => setMaxCost(e.target.value)}
                  />
                </label>
                <label className="lens-mod-toggle">
                  <span>Open weights</span>
                  <input
                    type="checkbox"
                    checked={openOnly}
                    onChange={(e) => setOpenOnly(e.target.checked)}
                  />
                </label>
              </div>
            )}

            {rankingsView === 'pareto' && (
              <div className="live-filters">
                <span className="muted">Plot score vs:</span>
                {(['cost', 'time', 'speed', 'latency', 'tokens'] as ParetoAxis[]).map((axis) => (
                  <button
                    key={axis}
                    type="button"
                    className={`lens-pill${paretoAxis === axis ? ' is-active' : ''}`}
                    onClick={() => setParetoAxis(axis)}
                  >
                    {axis}
                  </button>
                ))}
              </div>
            )}

            {rankingsView === 'history' && (
              <div className="live-filters">
                <button
                  type="button"
                  className={`lens-pill${historyMode === 'fixed' ? ' is-active' : ''}`}
                  onClick={() => setHistoryMode('fixed')}
                >
                  Fixed benchmark mix
                </button>
                <button
                  type="button"
                  className={`lens-pill${historyMode === 'adapting' ? ' is-active' : ''}`}
                  onClick={() => setHistoryMode('adapting')}
                >
                  Adapting mix
                </button>
              </div>
            )}
          </div>

          {rankingsView === 'table' && (
            <>
              <div className="live-topic-strip" aria-label="Filter by benchmark field">
                {PRIORS_TOPICS.map((t) => {
                  const active = t.id === '' ? selectedTopics.length === 0 : selectedTopics.includes(t.id)
                  return (
                    <button
                      key={t.id || 'general'}
                      type="button"
                      className={`lens-pill${active ? ' is-active' : ''}`}
                      onClick={() => toggleTopic(t.id)}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>

              {topData?.topics && topData.topics.length > 0 && (
                <div className="live-topic-meta">
                  {topData.topics.map((tp) => (
                    <span key={tp.topic} className="priors-badge">
                      {tp.readAs} · <b>{tp.benchmarks}</b> benchmarks
                    </span>
                  ))}
                </div>
              )}

              {topLoading && !topData && (
                <div className="priors-state-box">
                  <Activity size={14} />
                  <span>Loading live field rankings…</span>
                </div>
              )}

              {topData && (
                <div className="harness-table-wrap">
                  <table className="harness-table live-rank-table">
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">Model</th>
                        <th scope="col">{selectedTopics.length > 0 ? 'Standing' : 'Priors score'}</th>
                        <th scope="col">Score</th>
                        <th scope="col">API $/task</th>
                        <th scope="col">Plan $/task</th>
                        <th scope="col">Task time</th>
                        <th scope="col">Speed</th>
                        <th scope="col">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topData.models.map((m) => {
                        const primaryVal =
                          typeof m.standing === 'number'
                            ? m.standing
                            : typeof m.score === 'number'
                              ? m.score
                              : null
                        return (
                        <tr key={`${m.id}-${m.effort ?? 'best'}`}>
                          <td className="mono">{String(m.rank).padStart(2, '0')}</td>
                          <th scope="row">
                            <div className="priors-model-cell">
                              <CreatorGlyph creator={creatorFromPriorsLab(m.lab)} size="sm" />
                              <span>
                                <strong>{m.name}</strong>
                                <small>
                                  {m.lab}
                                  {m.effort ? ` · ${m.effort}` : ''}
                                  {m.openWeights ? ' · Open weights' : ''}
                                </small>
                              </span>
                            </div>
                          </th>
                          <td>
                            {primaryVal != null ? (
                              <div className="priors-bar-cell">
                                <b>{primaryVal.toFixed(1)}</b>
                                <span className="priors-mini-track">
                                  <span style={{ width: `${Math.min(100, Math.max(4, primaryVal))}%` }} />
                                </span>
                              </div>
                            ) : (
                              <span className="muted">—</span>
                            )}
                          </td>
                          <td className="mono">{typeof m.score === 'number' ? m.score.toFixed(1) : '—'}</td>
                          <td className="mono">{typeof m.costUsd === 'number' ? formatUsd(m.costUsd) : '—'}</td>
                          <td className="mono">{typeof m.planCostUsd === 'number' ? formatUsd(m.planCostUsd) : '—'}</td>
                          <td className="mono">{typeof m.seconds === 'number' ? formatDuration(m.seconds) : '—'}</td>
                          <td className="mono">{typeof m.tokensPerSecond === 'number' ? `${Math.round(m.tokensPerSecond)} t/s` : '—'}</td>
                          <td>
                            <button
                              type="button"
                              className="text-button"
                              onClick={() => {
                                setSelectedModelId(m.id)
                                switchTab('models')
                              }}
                            >
                              Inspect
                              <ArrowUpRight size={11} />
                            </button>
                          </td>
                        </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {rankingsView === 'pareto' && (
            paretoLoading && !paretoData ? (
              <div className="priors-state-box">
                <Activity size={14} />
                <span>Computing live Pareto frontier…</span>
              </div>
            ) : paretoData ? (
              <ParetoFrontierChart data={paretoData.res} axis={paretoData.axis} />
            ) : null
          )}

          {rankingsView === 'history' && (
            historyLoading && !historyData ? (
              <div className="priors-state-box">
                <Activity size={14} />
                <span>Loading daily historical snapshots back to Sep 2026…</span>
              </div>
            ) : historyData ? (
              <HistoryTimelineChart data={historyData} />
            ) : null
          )}
        </div>
      )}

      {/* ── TAB 2: 576-Benchmark Atlas ────────────────────────────────── */}
      {tab === 'benchmarks' && (
        <div className="live-section">
          <div className="live-toolbar">
            <div className="filter-search live-search">
              <Search size={14} />
              <input
                type="search"
                placeholder="Search 576 benchmarks by name, field, or description…"
                value={benchQuery}
                onChange={(e) => setBenchQuery(e.target.value)}
              />
            </div>
            <label className="live-filter-inline">
              <span>Field</span>
              <select
                className="select lens-select-compact"
                value={benchCategory}
                onChange={(e) => setBenchCategory(e.target.value)}
              >
                <option value="all">All fields ({benchmarks.length})</option>
                {allBenchCategories.map(([cat, count]) => (
                  <option key={cat} value={cat}>
                    {cat} ({count})
                  </option>
                ))}
              </select>
            </label>
            <span className="muted mono">{filteredBenchmarks.length} shown</span>
          </div>

          {selectedBenchId && (
            <div className="priors-detail-panel">
              <div className="priors-detail-panel__head">
                <div>
                  <span className="eyebrow">Live benchmark leaderboard</span>
                  <h3>{benchDetail?.name ?? selectedBenchId}</h3>
                  {benchDetail && <p>{benchDetail.description}</p>}
                </div>
                <div className="priors-embed__meta">
                  {benchDetail?.source && (
                    <a href={benchDetail.source} target="_blank" rel="noreferrer" className="button button--ghost button--tiny">
                      Publisher source
                      <ExternalLink size={11} />
                    </a>
                  )}
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => {
                      setSelectedBenchId(null)
                      setBenchDetail(null)
                    }}
                    aria-label="Close benchmark detail"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
              {benchDetailLoading ? (
                <div className="priors-state-box">Loading published scores…</div>
              ) : benchDetail ? (
                <div className="harness-table-wrap">
                  <table className="harness-table">
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">Model</th>
                        <th scope="col">Effort</th>
                        <th scope="col">Score ({benchDetail.unit})</th>
                        <th scope="col">95% CI</th>
                        <th scope="col">Cost / task</th>
                        <th scope="col">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {benchDetail.scores.slice(0, 25).map((row, idx) => (
                        <tr key={`${row.model}-${row.effort ?? idx}`}>
                          <td className="mono">{String(idx + 1).padStart(2, '0')}</td>
                          <th scope="row">{row.name}</th>
                          <td className="mono">{row.effort ?? '—'}</td>
                          <td className="mono"><b>{typeof row.score === 'number' ? row.score.toFixed(2) : '—'}</b></td>
                          <td className="mono">
                            {row.ci && typeof row.ci[0] === 'number' && typeof row.ci[1] === 'number'
                              ? `${row.ci[0].toFixed(1)}–${row.ci[1].toFixed(1)}`
                              : '—'}
                          </td>
                          <td className="mono">{row.costUsd != null ? formatUsd(row.costUsd) : '—'}</td>
                          <td className="mono">{row.seconds != null ? formatDuration(row.seconds) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          )}

          {benchLoading && benchmarks.length === 0 ? (
            <div className="priors-state-box">Loading 576 live benchmarks from mypriors.com…</div>
          ) : (
            <div className="harness-table-wrap">
              <table className="harness-table">
                <thead>
                  <tr>
                    <th scope="col">Benchmark</th>
                    <th scope="col">Fields</th>
                    <th scope="col">Unit</th>
                    <th scope="col">Models scored</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBenchmarks.slice(0, 80).map((b) => (
                    <tr key={b.id} className={selectedBenchId === b.id ? 'is-selected-row' : undefined}>
                      <th scope="row">
                        <div className="priors-bench-cell">
                          <strong>{b.name}</strong>
                          <small>{b.description}</small>
                        </div>
                      </th>
                      <td>
                        <div className="priors-cat-tags">
                          {b.categories.map((c) => (
                            <span key={c} className="priors-cat-tag">{c}</span>
                          ))}
                        </div>
                      </td>
                      <td className="mono">
                        {b.unit} · {b.higherIsBetter ? '↑' : '↓'}
                      </td>
                      <td className="mono"><b>{b.scores}</b></td>
                      <td>
                        <div className="priors-row-actions">
                          <button
                            type="button"
                            className="button button--ghost button--tiny"
                            onClick={() => setSelectedBenchId(b.id)}
                          >
                            Scores
                          </button>
                          <a href={b.source} target="_blank" rel="noreferrer" className="icon-button" aria-label={`Source for ${b.name}`}>
                            <ExternalLink size={12} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── TAB 3: Reverse Rank Fitter (fit_ranking) ──────────────────── */}
      {tab === 'fitter' && (
        <div className="live-section">
          <div className="priors-fitter-grid">
            <div className="priors-card">
              <div className="priors-card__head">
                <div>
                  <h3>1. Order models by your own experience</h3>
                  <small>Put your top model first. Priors reverse-engineers the benchmark weights that reproduce your ranking.</small>
                </div>
              </div>

              <div className="priors-fitter-presets">
                <button
                  type="button"
                  className="lens-pill"
                  onClick={() => setFitOrder(['claude-opus-5.6', 'gpt-6.3-astra', 'gemini-4-neon', 'deepseek-v4.1-flash-1214'])}
                >
                  Frontier mix
                </button>
                <button
                  type="button"
                  className="lens-pill"
                  onClick={() => setFitOrder(['gpt-6.3-astra', 'claude-opus-5.6', 'claude-sonnet-5.6', 'deepseek-v4.1-flash-1214'])}
                >
                  Coding focus
                </button>
                <button
                  type="button"
                  className="lens-pill"
                  onClick={() => setFitOrder(['deepseek-v4.1-flash-1214', 'qwen4-max', 'kimi-k3.2-flash'])}
                >
                  Open weights
                </button>
              </div>

              <div className="priors-fit-list">
                {fitOrder.map((id, idx) => {
                  const m = modelById.get(id)
                  return (
                    <div className="priors-fit-item" key={id}>
                      <span className="mono priors-fit-item__rank">#{idx + 1}</span>
                      <CreatorGlyph creator={creatorFromPriorsLab(m?.lab ?? id.split('-')[0], m?.labName)} size="sm" />
                      <span className="priors-fit-item__name">
                        <strong>{m?.name ?? id}</strong>
                        <small>{m?.labName ?? id}</small>
                      </span>
                      <div className="priors-fit-item__btns">
                        <button
                          type="button"
                          className="icon-button"
                          disabled={idx === 0}
                          onClick={() => moveFitItem(idx, -1)}
                          aria-label="Move up"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          disabled={idx === fitOrder.length - 1}
                          onClick={() => moveFitItem(idx, 1)}
                          aria-label="Move down"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => setFitOrder((cur) => cur.filter((x) => x !== id))}
                          aria-label="Remove model"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="priors-fit-add">
                <div className="filter-search">
                  <Search size={13} />
                  <input
                    type="search"
                    placeholder="Add any of 756 models to your ordering…"
                    value={fitSearch}
                    onChange={(e) => setFitSearch(e.target.value)}
                  />
                </div>
                {fitCandidates.length > 0 && (
                  <div className="priors-fit-suggestions">
                    {fitCandidates.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className="lens-pill"
                        onClick={() => {
                          setFitOrder((cur) => [...cur, m.id].slice(0, 8))
                          setFitSearch('')
                        }}
                      >
                        <Plus size={11} />
                        {m.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="priors-fit-footer">
                <label className="live-filter-inline">
                  <span>Focus</span>
                  <select
                    className="select lens-select-compact"
                    value={fitFocus}
                    onChange={(e) => setFitFocus(e.target.value as typeof fitFocus)}
                  >
                    <option value="general">General</option>
                    <option value="capabilities">Capabilities</option>
                    <option value="knowledge">Knowledge</option>
                    <option value="problem-solving">Problem-solving</option>
                  </select>
                </label>
                <button
                  type="button"
                  className="button button--dark"
                  disabled={fitOrder.length < 2 || fitLoading}
                  onClick={() => void runFitRanking()}
                >
                  <Sparkles size={13} />
                  {fitLoading ? 'Fitting weights…' : 'Fit benchmark weights'}
                </button>
              </div>
              {fitError && <p className="priors-error-text">{fitError}</p>}
            </div>

            <div className="priors-card">
              <div className="priors-card__head">
                <div>
                  <h3>2. Derived benchmark mix</h3>
                  <small>Real benchmarks and shares that mathematically match your order.</small>
                </div>
                {fitResult && (
                  <span className={`lens-status-pill${fitResult.exactOrder ? ' is-ok' : ' is-warn'}`}>
                    {fitResult.exactOrder ? 'Exact match' : 'Best fit'} · {fitResult.fitScore}%
                  </span>
                )}
              </div>

              {!fitResult ? (
                <div className="priors-empty-card">
                  <Sliders size={20} />
                  <p>Order 3 to 8 models on the left and click <b>Fit benchmark weights</b> to solve for the matching benchmark weights via MyPriors.</p>
                </div>
              ) : (
                <div className="priors-fit-weights">
                  {fitResult.benchmarks.map((b) => (
                    <div className="priors-weight-row" key={b.id}>
                      <div className="priors-weight-row__top">
                        <strong>{b.name}</strong>
                        <span className="mono">
                          <b>{typeof b.share === 'number' ? `${b.share.toFixed(1)}%` : '—'}</b>
                          {typeof b.quality === 'number' ? ` · Q${b.quality}` : ''}
                        </span>
                      </div>
                      <span className="priors-mini-track">
                        <span style={{ width: `${Math.min(100, Math.max(3, b.share))}%` }} />
                      </span>
                    </div>
                  ))}
                  {fitResult.link && (
                    <a href={fitResult.link} target="_blank" rel="noreferrer" className="button button--ghost button--tiny">
                      Open fitted mix on Priors
                      <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: 756-Model Explorer ─────────────────────────────────── */}
      {tab === 'models' && (
        <div className="live-section">
          <div className="live-toolbar">
            <div className="filter-search live-search">
              <Search size={14} />
              <input
                type="search"
                placeholder="Search all 756 live models across 32+ labs…"
                value={modelQuery}
                onChange={(e) => setModelQuery(e.target.value)}
              />
            </div>
            <label className="live-filter-inline">
              <span>Lab</span>
              <select
                className="select lens-select-compact"
                value={modelLab}
                onChange={(e) => setModelLab(e.target.value)}
              >
                <option value="all">All labs ({allLabs.length})</option>
                {allLabs.map(([slug, name]) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="lens-mod-toggle">
              <span>Open weights</span>
              <input
                type="checkbox"
                checked={modelOpenOnly}
                onChange={(e) => setModelOpenOnly(e.target.checked)}
              />
            </label>
            <span className="muted mono">{filteredModels.length} shown</span>
          </div>

          {selectedModelId && (
            <div className="priors-detail-panel">
              <div className="priors-detail-panel__head">
                <div className="priors-model-cell">
                  <CreatorGlyph
                    creator={creatorFromPriorsLab(
                      modelDetail?.lab ?? modelById.get(selectedModelId)?.lab ?? 'ai',
                      modelDetail?.labName,
                    )}
                    size="md"
                  />
                  <div>
                    <h3>{modelDetail?.name ?? modelById.get(selectedModelId)?.name ?? selectedModelId}</h3>
                    <small>
                      {modelDetail?.labName ?? ''}
                      {modelDetail?.released ? ` · Released ${formatDate(modelDetail.released)}` : ''}
                      {modelDetail?.openWeights ? ' · Open weights' : ''}
                      {modelExplain?.rank != null ? ` · Priors #${modelExplain.rank}` : ''}
                    </small>
                  </div>
                </div>
                <div className="priors-embed__meta">
                  {modelDetail?.page && (
                    <a href={modelDetail.page} target="_blank" rel="noreferrer" className="button button--ghost button--tiny">
                      Priors page
                      <ExternalLink size={11} />
                    </a>
                  )}
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => setSelectedModelId(null)}
                    aria-label="Close model detail"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              {modelDetailLoading ? (
                <div className="priors-state-box">Loading full benchmark scorecard &amp; routing…</div>
              ) : (
                <div className="priors-model-detail-body">
                  {modelWhere && (modelWhere.plans.length > 0 || modelWhere.providers.length > 0) && (
                    <div className="priors-where-strip">
                      {modelWhere.plans.slice(0, 3).map((p) => (
                        <div className="priors-where-chip" key={p.plan}>
                          <strong>{p.plan}</strong>
                          <span>
                            {typeof p.feeUsd === 'number' ? `${formatUsd(p.feeUsd)}/mo` : '—'}
                            {typeof p.valuePerDollar === 'number' ? ` · $${p.valuePerDollar.toFixed(0)}× / $1` : ''}
                          </span>
                        </div>
                      ))}
                      {modelWhere.providers.slice(0, 3).map((pr) => (
                        <div className="priors-where-chip" key={pr.provider}>
                          <strong>{pr.provider}</strong>
                          <span>
                            {pr.input != null && pr.output != null ? `$${pr.input}/$${pr.output} per 1M` : 'API'}
                            {pr.context ? ` · ${formatContext(pr.context)}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {modelDetail && modelDetail.scores.length > 0 && (
                    <div className="harness-table-wrap">
                      <table className="harness-table">
                        <thead>
                          <tr>
                            <th scope="col">Benchmark ID</th>
                            <th scope="col">Effort</th>
                            <th scope="col">Score</th>
                            <th scope="col">Cost / task</th>
                            <th scope="col">Duration</th>
                          </tr>
                        </thead>
                        <tbody>
                          {modelDetail.scores.slice(0, 30).map((s, idx) => (
                            <tr key={`${s.benchmark}-${s.effort ?? idx}`}>
                              <th scope="row" className="mono">{s.benchmark}</th>
                              <td className="mono">{s.effort ?? '—'}</td>
                              <td className="mono"><b>{typeof s.score === 'number' ? s.score.toFixed(2) : '—'}</b></td>
                              <td className="mono">{s.costUsd != null ? formatUsd(s.costUsd) : '—'}</td>
                              <td className="mono">{s.seconds != null ? formatDuration(s.seconds) : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {modelsLoading && models.length === 0 ? (
            <div className="priors-state-box">Loading 756 live models from mypriors.com…</div>
          ) : (
            <div className="harness-table-wrap">
              <table className="harness-table">
                <thead>
                  <tr>
                    <th scope="col">Model</th>
                    <th scope="col">Access</th>
                    <th scope="col">Params</th>
                    <th scope="col">Released</th>
                    <th scope="col">Benchmarks</th>
                    <th scope="col">Inspect</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredModels.slice(0, 80).map((m) => (
                    <tr key={m.id} className={selectedModelId === m.id ? 'is-selected-row' : undefined}>
                      <th scope="row">
                        <div className="priors-model-cell">
                          <CreatorGlyph creator={creatorFromPriorsLab(m.lab, m.labName)} size="sm" />
                          <span>
                            <strong>{m.name}</strong>
                            <small>{m.labName}</small>
                          </span>
                        </div>
                      </th>
                      <td>{m.openWeights ? 'Open weights' : 'Proprietary'}</td>
                      <td className="mono">{m.paramsB ? `${m.paramsB}B` : '—'}</td>
                      <td className="mono">{m.released ? formatDate(m.released) : '—'}</td>
                      <td className="mono"><b>{m.scores}</b></td>
                      <td>
                        <button
                          type="button"
                          className="button button--ghost button--tiny"
                          onClick={() => setSelectedModelId(m.id)}
                        >
                          Scorecard
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <footer className="priors-page-foot">
        <span>
          Live benchmark, model, frontier, history, and subsidy data provided via the official{' '}
          <a href={`${PRIORS_ORIGIN}/docs`} target="_blank" rel="noreferrer">
            Priors API (mypriors.com)
            <ArrowUpRight size={11} />
          </a>
          . Original benchmark scores belong to their respective publishers. Cached locally by version hash
          {status ? ` (${status.version})` : ''}.
        </span>
      </footer>
    </div>
  )
}
