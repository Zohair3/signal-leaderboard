import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import { usePersistentState } from '../lib/hooks'
import {
  ArrowUpRight,
  Calculator,
  Check,
  CreditCard,
  Gauge,
  Info,
  Server,
  Sparkles,
  TriangleAlert,
  Wallet,
} from 'lucide-react'
import { formatUsd } from '../lib/format'
import {
  CODING_AGENT_STACKS,
  HARNESS_ACCESS,
  HARNESS_PLANS,
  HARNESS_SOURCES,
  breakEvenTasks,
  effectiveTaskCost,
  harnessFit,
  includedApiValue,
  type HarnessPlan,
  type ValueConfidence,
} from '../lib/harnesses'
import { MODELS, MODEL_BY_SLUG } from '../lib/models'
import { taskCost } from '../lib/operations'
import { LiveSubsidiesPanel } from '../components/PriorsPanels'

const CONFIDENCE_LABEL: Record<ValueConfidence, string> = {
  published: 'Published credit',
  modeled: 'Modeled quota',
  byok: 'BYOK',
  none: 'Not comparable',
}

function billingLabel(plan: HarnessPlan): string {
  switch (plan.billing) {
    case 'credits':
      return 'Subscription + credits'
    case 'quota':
      return 'Subscription quota'
    case 'byok':
      return 'BYOK / API'
    case 'free':
      return 'Free harness'
  }
}

function SubscriptionBars({
  rows,
  apiCost,
}: {
  rows: Array<{
    plan: HarnessPlan
    effective: number | null
    included: number | null
    breakEven: number | null
  }>
  apiCost: number | null
}) {
  const ranked = rows
    .filter(
      (row): row is { plan: HarnessPlan; effective: number; included: number | null; breakEven: number | null } =>
        row.effective != null,
    )
    .sort((a, b) => a.effective - b.effective)
  const max = Math.max(...ranked.map((row) => row.effective), 0.0001)
  if (!ranked.length) {
    return (
      <div className="chart-empty">
        <p>
          No subscription comparison is possible for this model because its API task cost is
          missing.
        </p>
      </div>
    )
  }
  return (
    <div className="harness-bars">
      {ranked.slice(0, 14).map((row) => (
        <div className="harness-bar" key={row.plan.id}>
          <span className="harness-bar__label">
            {row.plan.harness}
            <small>{row.plan.plan}</small>
          </span>
          <span className="harness-bar__track">
            <span
              className={`harness-bar__fill harness-bar__fill--${row.plan.valueConfidence}`}
              style={{ width: `${Math.max(3, (row.effective / max) * 100)}%` }}
            />
          </span>
          <b>{formatUsd(row.effective)}</b>
          <small className="harness-bar__tasks">
            {row.breakEven ? `${Math.round(row.breakEven)} tasks/mo` : '—'}
          </small>
        </div>
      ))}
      {apiCost != null && (
        <p className="harness-bars__note">
          API-only cost for this model is {formatUsd(apiCost)} per task. Bars show the
          subscription-adjusted cost; shorter is cheaper. Quota plans with the same modeled
          multiplier share an effective rate; their difference is capacity, shown as tasks/mo.
        </p>
      )}
    </div>
  )
}

function CodingAgentStacks() {
  const max = 70
  return (
    <section className="harness-section" aria-labelledby="agent-stacks-title">
      <div className="data-section__head">
        <div>
          
          <h2 id="agent-stacks-title">The harness changes the score.</h2>
          <p>
            Terminal-Bench 4.0 results for harness + model + effort combinations, 330 trials per
            row, published 6 October 2026. These are stack results, not model-only scores.
          </p>
        </div>
        <span className="data-quality-chip">
          <Gauge size={13} />
          {CODING_AGENT_STACKS.length} stacks
        </span>
      </div>
      <div className="agent-stack-layout">
        <div className="agent-stack-bars">
          {CODING_AGENT_STACKS.map((row) => (
            <div className="agent-stack-bar" key={row.id}>
              <span className="agent-stack-bar__label">
                {row.harness}
                <small>{row.model} · {row.effort}</small>
              </span>
              <span className="agent-stack-bar__track">
                <span style={{ width: `${Math.max(2, (row.score / max) * 100)}%` }} />
              </span>
              <b>{row.score.toFixed(1)}%</b>
            </div>
          ))}
        </div>
        <div className="harness-table-wrap agent-stack-table-wrap">
          <table className="harness-table agent-stack-table">
            <thead>
              <tr>
                <th scope="col">Harness</th>
                <th scope="col">Model</th>
                <th scope="col">Effort</th>
                <th scope="col">Score</th>
                <th scope="col">Trials</th>
              </tr>
            </thead>
            <tbody>
              {CODING_AGENT_STACKS.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.harness}</th>
                  <td>{row.model}</td>
                  <td>{row.effort}</td>
                  <td><b>{row.score.toFixed(1)}%</b></td>
                  <td>{row.trials}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="harness-bars__note">
        Source: {CODING_AGENT_STACKS[0].benchmark}, snapshot {CODING_AGENT_STACKS[0].snapshot}.{' '}
        <a href={CODING_AGENT_STACKS[0].sourceUrl} target="_blank" rel="noreferrer">
          Read the published stack results
          <ArrowUpRight size={11} />
        </a>{' '}
        Effort is part of the stack; a lower-effort run can be cheaper without being better.
      </p>
    </section>
  )
}

export function Harnesses() {
  const [modelSlug, setModelSlug] = usePersistentState<string>(
    'signal:harnesses-model:v1',
    'deepseek-v4-1-flash-1017',
    (v): v is string => typeof v === 'string' && Boolean(MODEL_BY_SLUG[v]),
  )
  const [multiplier, setMultiplier] = usePersistentState<number>(
    'signal:harnesses-mult:v1',
    5,
    (v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 1 && v <= 20,
  )
  const model = MODEL_BY_SLUG[modelSlug] ?? MODELS[0]
  const apiCost = taskCost(model)
  const fit = harnessFit(model.slug)

  const rows = useMemo(
    () =>
      HARNESS_PLANS.map((plan) => ({
        plan,
        included: includedApiValue(plan, multiplier),
        effective: effectiveTaskCost(apiCost, plan, multiplier),
        breakEven: breakEvenTasks(apiCost, plan, multiplier),
      })).sort((a, b) => {
        if (a.effective == null && b.effective == null) return 0
        if (a.effective == null) return 1
        if (b.effective == null) return -1
        return a.effective - b.effective
      }),
    [apiCost, multiplier],
  )

  const cheapest = rows.find((row) => row.effective != null)

  return (
    <div className="harnesses-page page-shell">
      <header className="page-hero page-hero--compact harness-hero">
        <div className="page-hero__top">
          <div>
            <h1>The model is not the whole bill.</h1>
            <p className="page-hero__deck">
              The same model can cost very different amounts depending on the harness and plan.
              Compare published credits, modeled quotas, and BYOK paths side by side.
            </p>
          </div>
          <div className="page-hero__actions">
            <a href="/method" className="button button--ghost">
              <Info size={14} />
              Cost method
            </a>
            <a href="/data" className="button button--ghost">
              <Server size={14} />
              Data provenance
            </a>
          </div>
        </div>
        <div className="harness-formula-strip">
          <span className="eyebrow">Formula</span>
          <code>effective task cost = API task cost × plan price ÷ included API value</code>
          <span className="harness-formula-strip__note">
            BYOK uses list API cost · Credits use vendor allowance · Quotas are adjustable below (checked 3 Nov 2026)
          </span>
        </div>
      </header>

      <section className="harness-controls" aria-label="Comparison controls">
        <label className="harness-control">
          <span className="eyebrow">Model</span>
          <select
            className="select"
            value={model.slug}
            onChange={(event) => setModelSlug(event.target.value)}
          >
            {[...MODELS]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((candidate) => (
                <option key={candidate.slug} value={candidate.slug}>
                  {candidate.name} · {candidate.creator.name}
                </option>
              ))}
          </select>
        </label>
        <div className="harness-api-stat">
          <span className="eyebrow">API task cost</span>
          <b>{formatUsd(apiCost)}</b>
          <small>per modelled task at list prices</small>
        </div>
        <div className="harness-api-stat">
          <span className="eyebrow">Cheapest modeled</span>
          <b>{cheapest ? formatUsd(cheapest.effective) : '—'}</b>
          <small>{cheapest ? `${cheapest.plan.harness} · ${cheapest.plan.plan}` : 'no comparable plan'}</small>
        </div>
        <label className="harness-control harness-control--multiplier">
          <span className="eyebrow">
            Quota assumption
            <span className="field__hint">{multiplier}× list</span>
          </span>
          <input
            className="range-input"
            type="range"
            min={1}
            max={20}
            step={1}
            value={multiplier}
            style={{ '--range-fill': `${((multiplier - 1) / 19) * 100}%` } as CSSProperties}
            onChange={(event) => setMultiplier(Number(event.target.value))}
          />
          <span className="field__description">
            Used only for quota plans without a published dollar credit. 5× is a modeling default,
            not a vendor promise. Published credits are untouched.
          </span>
        </label>
      </section>

      <section className="harness-section" aria-labelledby="subscription-chart-title">
        <div className="data-section__head">
          <div>
            
            <h2 id="subscription-chart-title">What the plan does to the meter.</h2>
            <p>
              Shorter bars are cheaper per task after the subscription adjustment. The task count
              is the break-even volume at this model’s API task cost.
            </p>
          </div>
          <span className="data-quality-chip">
            <Wallet size={13} />
            {rows.filter((row) => row.effective != null).length} comparable plans
          </span>
        </div>
        <SubscriptionBars rows={rows} apiCost={apiCost} />
      </section>

      <section className="harness-section" aria-labelledby="plan-table-title">
        <div className="data-section__head">
          <div>
            
            <h2 id="plan-table-title">Every harness, with the fine print.</h2>
            <p>
              Prices are monthly list prices. Included value is a published credit where the vendor
              states one; otherwise it is modeled from the quota assumption above. “Not comparable”
              means the plan uses credits with no published dollar value.
            </p>
          </div>
        </div>
        <div className="harness-table-wrap">
          <table className="harness-table">
            <thead>
              <tr>
                <th scope="col">Harness / plan</th>
                <th scope="col">Price</th>
                <th scope="col">Billing</th>
                <th scope="col">Included API value</th>
                <th scope="col">Effective / task</th>
                <th scope="col">Break-even</th>
                <th scope="col">Best for</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ plan, included, effective, breakEven }) => (
                <tr key={plan.id}>
                  <th scope="row">
                    <span className="harness-table__name">
                      {plan.harness}
                      <small>{plan.plan} · {plan.vendor}</small>
                    </span>
                    <span className="harness-access">{HARNESS_ACCESS[plan.harnessId] ?? 'Multi-model'}</span>
                  </th>
                  <td>{formatUsd(plan.priceMonthly)}<small>/mo</small></td>
                  <td>
                    <span className="harness-billing">{billingLabel(plan)}</span>
                    <span className={`value-badge value-badge--${plan.valueConfidence}`}>
                      {CONFIDENCE_LABEL[plan.valueConfidence]}
                    </span>
                  </td>
                  <td>{included != null ? formatUsd(included) : '—'}</td>
                  <td>
                    {effective != null ? (
                      <b>{formatUsd(effective)}</b>
                    ) : (
                      <span className="missing-cell">not comparable</span>
                    )}
                  </td>
                  <td>{breakEven != null ? `${Math.round(breakEven)} tasks/mo` : '—'}</td>
                  <td>{plan.bestFor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <span className="scroll-cue scroll-cue--table" aria-hidden="true">
          Swipe for every column →
        </span>
      </section>

      <section className="harness-section" aria-labelledby="fit-title">
        <div className="data-section__head">
          <div>
            
            <h2 id="fit-title">The same model, different harness.</h2>
            <p>
              Harness choice changes context handling, tool use, permissions and cost. These notes
              are about fit, not benchmark claims.
            </p>
          </div>
          <span className="data-quality-chip">
            <Sparkles size={13} />
            {model.name}
          </span>
        </div>
        <div className="harness-fit-grid">
          {fit.map((note) => {
            const plan = HARNESS_PLANS.find((candidate) => candidate.id === note.planId)
            return (
              <article className={`harness-fit-card harness-fit-card--${note.tone}`} key={note.planId}>
                <div className="harness-fit-card__head">
                  <span className="harness-fit-card__tone">
                    {note.tone === 'best' ? <Check size={13} /> : note.tone === 'good' ? <Gauge size={13} /> : <TriangleAlert size={13} />}
                    {note.tone === 'best' ? 'Best fit' : note.tone === 'good' ? 'Good alternative' : 'Routing trade-off'}
                  </span>
                  {plan && (
                    <a href={plan.sourceUrl} target="_blank" rel="noreferrer" aria-label={`${note.harness} source`}>
                      <ArrowUpRight size={12} />
                    </a>
                  )}
                </div>
                <h3>{note.harness}</h3>
                <p>{note.note}</p>
                {plan && (
                  <span className="harness-fit-card__price">
                    {plan.priceMonthly === 0 ? 'BYOK · no subscription' : `${formatUsd(plan.priceMonthly)}/mo · ${plan.plan}`}
                  </span>
                )}
              </article>
            )
          })}
        </div>
      </section>

      <CodingAgentStacks />

      <LiveSubsidiesPanel />

      <section className="harness-section harness-method" aria-labelledby="harness-method-title">
        <div className="data-section__head">
          <div>
            
            <h2 id="harness-method-title">A subscription is not a discount coupon.</h2>
            <p>
              It is a quota, a credit pool or a seat. The effective cost only falls if you actually
              use the included capacity and stay inside the plan’s limits.
            </p>
          </div>
        </div>
        <div className="harness-method-grid">
          <article>
            <Calculator size={17} />
            <h3>Effective task cost</h3>
            <code>API task cost × plan price ÷ included API value</code>
            <p>
              A $20 plan with $100 of included API value makes a $0.60 task cost $0.12. A $10 plan
              with $15 of credits makes it $0.40.
            </p>
          </article>
          <article>
            <CreditCard size={17} />
            <h3>Break-even volume</h3>
            <code>included API value ÷ API task cost</code>
            <p>
              Below that many tasks per month, the subscription can be worse than paying the meter.
              Above it, the plan can be cheaper — if the quota allows the work.
            </p>
          </article>
          <article>
            <TriangleAlert size={17} />
            <h3>What is not modeled</h3>
            <p>
              Rate limits, weekly caps, model access, third-party model charges, taxes, annual
              discounts, overage and fair-use rules. Verify the live vendor page before buying.
            </p>
          </article>
        </div>
        <div className="harness-sources">
          <span className="eyebrow">Sources</span>
          {HARNESS_SOURCES.map((source) => (
            <a key={source.name} href={source.url} target="_blank" rel="noreferrer">
              <span>{source.name}</span>
              <small>{source.note}</small>
              <ArrowUpRight size={11} />
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}
