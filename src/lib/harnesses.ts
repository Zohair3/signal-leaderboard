import { MODEL_BY_SLUG } from './models'

export type BillingModel = 'quota' | 'credits' | 'byok' | 'free'
export type ValueConfidence = 'published' | 'modeled' | 'byok' | 'none'

export interface HarnessPlan {
  id: string
  harness: string
  harnessId: string
  vendor: string
  plan: string
  priceMonthly: number
  billing: BillingModel
  includedApiValue: number | null
  valueConfidence: ValueConfidence
  includedLabel: string
  bestFor: string
  strengths: string
  watchouts: string
  sourceUrl: string
}

export const HARNESS_PLANS: HarnessPlan[] = [
  {
    id: 'claude-code-pro',
    harness: 'Claude Code',
    harnessId: 'claude-code',
    vendor: 'Anthropic',
    plan: 'Pro',
    priceMonthly: 20,
    billing: 'quota',
    includedApiValue: null,
    valueConfidence: 'modeled',
    includedLabel: 'Usage-window quota; modeled at 5× list',
    bestFor: 'Light daily coding and occasional agent runs',
    strengths: 'First-party Claude integration, terminal-native, strong multi-file work.',
    watchouts: 'Shared 5-hour and weekly limits with Claude chat; no fixed dollar quota.',
    sourceUrl: 'https://www.anthropic.com/pricing',
  },
  {
    id: 'claude-code-max-5x',
    harness: 'Claude Code',
    harnessId: 'claude-code',
    vendor: 'Anthropic',
    plan: 'Max 5x',
    priceMonthly: 100,
    billing: 'quota',
    includedApiValue: null,
    valueConfidence: 'modeled',
    includedLabel: 'Usage-window quota; modeled at 5× list',
    bestFor: 'Most working days with Claude Code',
    strengths: '5× Pro capacity, priority access, strong long-horizon coding.',
    watchouts: 'Quota-based, not a dollar balance; heavy automation can hit weekly caps.',
    sourceUrl: 'https://www.anthropic.com/pricing',
  },
  {
    id: 'claude-code-max-20x',
    harness: 'Claude Code',
    harnessId: 'claude-code',
    vendor: 'Anthropic',
    plan: 'Max 20x',
    priceMonthly: 200,
    billing: 'quota',
    includedApiValue: null,
    valueConfidence: 'modeled',
    includedLabel: 'Usage-window quota; modeled at 5× list',
    bestFor: 'All-day coding and multi-agent workflows',
    strengths: '20× Pro capacity, best for sustained Claude Code use.',
    watchouts: 'Still subject to weekly limits; overage can be expensive.',
    sourceUrl: 'https://www.anthropic.com/pricing',
  },
  {
    id: 'codex-plus',
    harness: 'OpenAI Codex',
    harnessId: 'codex',
    vendor: 'OpenAI',
    plan: 'ChatGPT Plus',
    priceMonthly: 20,
    billing: 'quota',
    includedApiValue: null,
    valueConfidence: 'modeled',
    includedLabel: 'Token-metered credits; modeled at 5× list',
    bestFor: 'Light Codex use without a separate subscription',
    strengths: 'Bundled with ChatGPT; strong async and terminal workflows.',
    watchouts: 'Token-metered credits; no guaranteed task quota.',
    sourceUrl: 'https://openai.com/chatgpt/pricing/',
  },
  {
    id: 'codex-pro',
    harness: 'OpenAI Codex',
    harnessId: 'codex',
    vendor: 'OpenAI',
    plan: 'ChatGPT Pro',
    priceMonthly: 200,
    billing: 'quota',
    includedApiValue: null,
    valueConfidence: 'modeled',
    includedLabel: 'Token-metered credits; modeled at 5× list',
    bestFor: 'Heavy Codex use and high-capability OpenAI models',
    strengths: 'Highest ChatGPT capacity; strong for long async tasks.',
    watchouts: 'Metered usage can be hard to forecast; not a flat task quota.',
    sourceUrl: 'https://openai.com/chatgpt/pricing/',
  },
  {
    id: 'cursor-pro',
    harness: 'Cursor',
    harnessId: 'cursor',
    vendor: 'Anysphere',
    plan: 'Pro',
    priceMonthly: 20,
    billing: 'quota',
    includedApiValue: null,
    valueConfidence: 'modeled',
    includedLabel: 'Editor usage pool; modeled at 5× list',
    bestFor: 'Editor-native coding and quick multi-file edits',
    strengths: 'Fast editor loop, strong tab completion, broad model access.',
    watchouts: 'Third-party models can bill separately; plans change often.',
    sourceUrl: 'https://cursor.com/pricing',
  },
  {
    id: 'cursor-ultra',
    harness: 'Cursor',
    harnessId: 'cursor',
    vendor: 'Anysphere',
    plan: 'Ultra',
    priceMonthly: 200,
    billing: 'quota',
    includedApiValue: null,
    valueConfidence: 'modeled',
    includedLabel: 'Editor usage pool; modeled at 5× list',
    bestFor: 'Teams standardising on one editor',
    strengths: 'Largest Cursor pool; good for heavy editor-centric work.',
    watchouts: 'Own-model pool and third-party charges differ; verify current plan terms.',
    sourceUrl: 'https://cursor.com/pricing',
  },
  {
    id: 'copilot-pro',
    harness: 'GitHub Copilot',
    harnessId: 'copilot',
    vendor: 'GitHub',
    plan: 'Pro',
    priceMonthly: 10,
    billing: 'credits',
    includedApiValue: 15,
    valueConfidence: 'published',
    includedLabel: '$15 monthly AI credits',
    bestFor: 'The cheapest seat with an explicit credit allowance',
    strengths: 'Broad IDE support, low entry price, published credit value.',
    watchouts: 'Credits exhaust quickly under agent-heavy use; premium requests may cost extra.',
    sourceUrl: 'https://github.com/features/copilot/plans',
  },
  {
    id: 'copilot-pro-plus',
    harness: 'GitHub Copilot',
    harnessId: 'copilot',
    vendor: 'GitHub',
    plan: 'Pro+',
    priceMonthly: 39,
    billing: 'credits',
    includedApiValue: 70,
    valueConfidence: 'published',
    includedLabel: '$70 monthly AI credits',
    bestFor: 'Regular agent use without Max pricing',
    strengths: 'Higher published credit pool; good IDE coverage.',
    watchouts: 'Credit allowance is still finite; overages vary by model.',
    sourceUrl: 'https://github.com/features/copilot/plans',
  },
  {
    id: 'copilot-max',
    harness: 'GitHub Copilot',
    harnessId: 'copilot',
    vendor: 'GitHub',
    plan: 'Max',
    priceMonthly: 100,
    billing: 'credits',
    includedApiValue: 200,
    valueConfidence: 'published',
    includedLabel: '$200 monthly AI credits',
    bestFor: 'Heavy Copilot use with a published 2× credit ratio',
    strengths: 'Clear credit math; highest Copilot allowance.',
    watchouts: 'Still subject to model-level premium pricing and fair-use limits.',
    sourceUrl: 'https://github.com/features/copilot/plans',
  },
  {
    id: 'dsh',
    harness: 'DSH (DeepSeek Harness)',
    harnessId: 'dsh',
    vendor: 'DeepSeek',
    plan: 'Open source',
    priceMonthly: 0,
    billing: 'byok',
    includedApiValue: null,
    valueConfidence: 'byok',
    includedLabel: 'No subscription; pay model API rates',
    bestFor: 'DeepSeek-first, budget-conscious coding agents',
    strengths: 'First-party DeepSeek fit, MIT licence, plugin runtime, model-agnostic.',
    watchouts: 'Developer preview; breaking changes; no stable TUI in early releases.',
    sourceUrl: 'https://github.com/deepseek-ai/deepseek-harness',
  },
  {
    id: 'opencode',
    harness: 'OpenCode',
    harnessId: 'opencode',
    vendor: 'OpenCode',
    plan: 'Open source',
    priceMonthly: 0,
    billing: 'byok',
    includedApiValue: null,
    valueConfidence: 'byok',
    includedLabel: 'No subscription; pay model API rates',
    bestFor: 'Multi-provider BYOK and open-weight models',
    strengths: 'Broad provider support, terminal UI, good for DeepSeek and Qwen.',
    watchouts: 'You manage keys, rate limits and provider quality yourself.',
    sourceUrl: 'https://opencode.ai/',
  },
  {
    id: 'cline',
    harness: 'Cline',
    harnessId: 'cline',
    vendor: 'Cline',
    plan: 'Open source',
    priceMonthly: 0,
    billing: 'byok',
    includedApiValue: null,
    valueConfidence: 'byok',
    includedLabel: 'No subscription; pay model API rates',
    bestFor: 'VS Code users who want a transparent agent',
    strengths: 'Editor-native, open source, broad model support.',
    watchouts: 'Token-heavy on large repos; BYOK costs are visible and variable.',
    sourceUrl: 'https://cline.bot/',
  },
  {
    id: 'aider',
    harness: 'Aider',
    harnessId: 'aider',
    vendor: 'Aider',
    plan: 'Open source',
    priceMonthly: 0,
    billing: 'byok',
    includedApiValue: null,
    valueConfidence: 'byok',
    includedLabel: 'No subscription; pay model API rates',
    bestFor: 'Terminal pair-programming and git-centric workflows',
    strengths: 'Lean, transparent, excellent git integration, low overhead.',
    watchouts: 'Less autonomous than full agent harnesses; manual context control.',
    sourceUrl: 'https://aider.chat/',
  },
  {
    id: 'gemini-cli-pro',
    harness: 'Gemini CLI',
    harnessId: 'gemini-cli',
    vendor: 'Google',
    plan: 'Google AI Pro',
    priceMonthly: 19.99,
    billing: 'quota',
    includedApiValue: null,
    valueConfidence: 'modeled',
    includedLabel: 'Usage quota; modeled at 5× list',
    bestFor: 'Gemini-first terminal work and Google ecosystem users',
    strengths: 'First-party Gemini access, generous context, open-source CLI.',
    watchouts: 'Quota-based; model availability and limits vary by plan.',
    sourceUrl: 'https://github.com/google-gemini/gemini-cli',
  },
  {
    id: 'kiro-pro',
    harness: 'Kiro',
    harnessId: 'kiro',
    vendor: 'AWS',
    plan: 'Pro',
    priceMonthly: 20,
    billing: 'credits',
    includedApiValue: null,
    valueConfidence: 'none',
    includedLabel: '1,000 credits; no published dollar equivalent',
    bestFor: 'Spec-driven development with credit-based billing',
    strengths: 'Structured specs and hooks, credit pooling for teams.',
    watchouts: 'Credits are not dollars; effective task cost is not comparable without a credit value.',
    sourceUrl: 'https://kiro.dev/pricing/',
  },
  {
    id: 'roo-code',
    harness: 'Roo Code',
    harnessId: 'roo-code',
    vendor: 'Roo Code',
    plan: 'Open source',
    priceMonthly: 0,
    billing: 'byok',
    includedApiValue: null,
    valueConfidence: 'byok',
    includedLabel: 'No subscription; pay model API rates',
    bestFor: 'VS Code users who want custom modes and provider freedom',
    strengths: 'Open source, provider-agnostic, custom modes.',
    watchouts: 'Configuration-heavy; quality depends on your model and prompts.',
    sourceUrl: 'https://roo.com/',
  },
  {
    id: 'continue',
    harness: 'Continue',
    harnessId: 'continue',
    vendor: 'Continue',
    plan: 'Open source',
    priceMonthly: 0,
    billing: 'byok',
    includedApiValue: null,
    valueConfidence: 'byok',
    includedLabel: 'No subscription; pay model API rates',
    bestFor: 'IDE-native assistants with local or hosted models',
    strengths: 'Open source, VS Code and JetBrains, local-model friendly.',
    watchouts: 'Less agentic than terminal-first harnesses; setup required.',
    sourceUrl: 'https://continue.dev/',
  },
  {
    id: 'kilo-code',
    harness: 'Kilo Code',
    harnessId: 'kilo-code',
    vendor: 'Kilo Code',
    plan: 'Open source',
    priceMonthly: 0,
    billing: 'byok',
    includedApiValue: null,
    valueConfidence: 'byok',
    includedLabel: 'No subscription; pay model API rates',
    bestFor: 'VS Code agent workflows with open provider access',
    strengths: 'Open source, broad model support, transparent token use.',
    watchouts: 'BYOK costs and provider quality vary; less first-party tuning.',
    sourceUrl: 'https://kilocode.ai/',
  },
]

export function effectiveTaskCost(
  apiTaskCost: number | null,
  plan: HarnessPlan,
  assumedMultiplier = 5,
): number | null {
  if (apiTaskCost == null || apiTaskCost <= 0) return null
  if (plan.billing === 'byok' || plan.billing === 'free') return apiTaskCost
  const included =
    plan.valueConfidence === 'modeled'
      ? plan.priceMonthly * assumedMultiplier
      : plan.includedApiValue
  if (included == null || included <= 0) return null
  return (apiTaskCost * plan.priceMonthly) / included
}

export function includedApiValue(plan: HarnessPlan, assumedMultiplier = 5): number | null {
  if (plan.billing === 'byok' || plan.billing === 'free') return null
  return plan.valueConfidence === 'modeled'
    ? plan.priceMonthly * assumedMultiplier
    : plan.includedApiValue
}

export function breakEvenTasks(
  apiTaskCost: number | null,
  plan: HarnessPlan,
  assumedMultiplier = 5,
): number | null {
  const included = includedApiValue(plan, assumedMultiplier)
  if (included == null || apiTaskCost == null || apiTaskCost <= 0) return null
  return included / apiTaskCost
}

export interface HarnessFitNote {
  planId: string
  harness: string
  note: string
  tone: 'best' | 'good' | 'routing'
}

export function harnessFit(modelSlug: string): HarnessFitNote[] {
  const model = MODEL_BY_SLUG[modelSlug]
  const creator = model?.creator.slug ?? ''
  if (creator === 'deepseek' || modelSlug.startsWith('deepseek')) {
    return [
      {
        planId: 'dsh',
        harness: 'DSH',
        note: 'Best first-party fit for DeepSeek. Cheapest path if you are comfortable with a developer-preview harness.',
        tone: 'best',
      },
      {
        planId: 'opencode',
        harness: 'OpenCode',
        note: 'Best multi-provider alternative. Keeps DeepSeek, Qwen and others in one BYOK workflow.',
        tone: 'good',
      },
      {
        planId: 'claude-code-max-5x',
        harness: 'Claude Code',
        note: 'Better for complex multi-file work, but Claude-first. Using DeepSeek through routing loses first-party tuning.',
        tone: 'routing',
      },
      {
        planId: 'codex-plus',
        harness: 'Codex',
        note: 'Strong for long async tasks, but not the natural DeepSeek path. Treat as a capability upgrade, not a cost play.',
        tone: 'routing',
      },
    ]
  }
  if (creator === 'anthropic') {
    return [
      {
        planId: 'claude-code-max-5x',
        harness: 'Claude Code',
        note: 'Best first-party fit for Claude models. The default choice for complex, long-horizon coding.',
        tone: 'best',
      },
      {
        planId: 'cursor-pro',
        harness: 'Cursor',
        note: 'Best editor-native alternative. Good for quick edits and mixed-model teams.',
        tone: 'good',
      },
      {
        planId: 'opencode',
        harness: 'OpenCode',
        note: 'Best BYOK fallback if you want Claude and other models under one roof.',
        tone: 'good',
      },
      {
        planId: 'codex-plus',
        harness: 'Codex',
        note: 'Strong harness, but OpenAI-first. Use Claude through routing only if your team already standardises on Codex.',
        tone: 'routing',
      },
    ]
  }
  if (creator === 'openai') {
    return [
      {
        planId: 'codex-plus',
        harness: 'Codex',
        note: 'Best first-party fit for OpenAI models. Strong for async and long-running coding tasks.',
        tone: 'best',
      },
      {
        planId: 'cursor-pro',
        harness: 'Cursor',
        note: 'Best editor-native alternative. Good for fast interactive edits.',
        tone: 'good',
      },
      {
        planId: 'opencode',
        harness: 'OpenCode',
        note: 'Best BYOK fallback and multi-provider option.',
        tone: 'good',
      },
      {
        planId: 'claude-code-max-5x',
        harness: 'Claude Code',
        note: 'Excellent harness for complex work, but Claude-first. Route OpenAI models only if you accept the trade-off.',
        tone: 'routing',
      },
    ]
  }
  if (creator === 'google') {
    return [
      {
        planId: 'gemini-cli-pro',
        harness: 'Gemini CLI',
        note: 'Best first-party fit for Gemini. Strong context and a generous terminal workflow.',
        tone: 'best',
      },
      {
        planId: 'cursor-pro',
        harness: 'Cursor',
        note: 'Best editor-native alternative for mixed-model teams.',
        tone: 'good',
      },
      {
        planId: 'opencode',
        harness: 'OpenCode',
        note: 'Best BYOK fallback and multi-provider option.',
        tone: 'good',
      },
      {
        planId: 'codex-plus',
        harness: 'Codex',
        note: 'Strong harness, but OpenAI-first. Use Gemini through routing only if your workflow already lives there.',
        tone: 'routing',
      },
    ]
  }
  return [
    {
      planId: 'opencode',
      harness: 'OpenCode',
      note: 'Best default for open-weight and mixed-provider models. Transparent BYOK costs.',
      tone: 'best',
    },
    {
      planId: 'dsh',
      harness: 'DSH',
      note: 'Strong open-source option if you want a plugin runtime and DeepSeek-first alignment.',
      tone: 'good',
    },
    {
      planId: 'cursor-pro',
      harness: 'Cursor',
      note: 'Editor-native option; third-party model charges may apply.',
      tone: 'good',
    },
    {
      planId: 'copilot-pro',
      harness: 'GitHub Copilot',
      note: 'Cheapest seat with published credits; best for IDE-centric teams already on GitHub.',
      tone: 'good',
    },
  ]
}

export const HARNESS_ACCESS: Record<string, string> = {  'claude-code': 'Claude-first',
  codex: 'OpenAI-first',
  cursor: 'Multi-model',
  copilot: 'Multi-model',
  dsh: 'DeepSeek-first',
  opencode: 'Multi-model BYOK',
  cline: 'Multi-model BYOK',
  aider: 'Multi-model BYOK',
  'gemini-cli': 'Gemini-first',
  kiro: 'Multi-model',
  'roo-code': 'Multi-model BYOK',
  continue: 'Multi-model BYOK',
  'kilo-code': 'Multi-model BYOK',
}

export interface CodingAgentStack {
  id: string
  harness: string
  model: string
  effort: string
  score: number
  trials: number
  benchmark: string
  snapshot: string
  sourceUrl: string
}

// Terminal-Bench 4.0 stack results published 6 October 2026. Each row is a
// harness + model + effort combination, not a model-only score. 330 trials
// per row. Kept separate from Signal's model-level Terminal-Bench metric.
export const CODING_AGENT_STACKS: CodingAgentStack[] = [
  {
    id: 'claude-code-opus-5-5-max',
    harness: 'Claude Code',
    model: 'Claude Opus 5.5',
    effort: 'max',
    score: 64.8,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'claude-code-sonnet-5-5-max',
    harness: 'Claude Code',
    model: 'Claude Sonnet 5.5',
    effort: 'max',
    score: 61.8,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'codex-gpt-6-astra-max',
    harness: 'Codex',
    model: 'GPT-6 Astra',
    effort: 'max',
    score: 58.2,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'codex-gpt-6-1-sol-max',
    harness: 'Codex',
    model: 'GPT-6.1 Sol',
    effort: 'max',
    score: 58.2,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'claude-code-fable-5-1-max',
    harness: 'Claude Code',
    model: 'Claude Fable 5.1',
    effort: 'max',
    score: 57.9,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'codex-gpt-6-astra-xhigh',
    harness: 'Codex',
    model: 'GPT-6 Astra',
    effort: 'xhigh',
    score: 57.9,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'codex-gpt-6-astra-high',
    harness: 'Codex',
    model: 'GPT-6 Astra',
    effort: 'high',
    score: 57.9,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'claude-code-fable-5-1-high',
    harness: 'Claude Code',
    model: 'Claude Fable 5.1',
    effort: 'high',
    score: 54.5,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'claude-code-opus-5-xhigh',
    harness: 'Claude Code',
    model: 'Claude Opus 5',
    effort: 'xhigh',
    score: 53.9,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'codex-gpt-6-sol-max',
    harness: 'Codex',
    model: 'GPT-6 Sol',
    effort: 'max',
    score: 49.4,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'claude-code-glm-5-3-max',
    harness: 'Claude Code',
    model: 'GLM-5.3',
    effort: 'max',
    score: 41.8,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'grok-build-grok-4-7-xhigh',
    harness: 'Grok Build',
    model: 'Grok 4.7',
    effort: 'xhigh',
    score: 37.6,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
  {
    id: 'codex-gpt-5-6-sol-max',
    harness: 'Codex',
    model: 'GPT-5.6 Sol',
    effort: 'max',
    score: 37.3,
    trials: 330,
    benchmark: 'Terminal-Bench 4.0',
    snapshot: '2026-10-06',
    sourceUrl: 'https://www.morphllm.com/best-ai-coding-agents-2026',
  },
]

export const HARNESS_SOURCES = [
  {
    name: 'Claude Code pricing',
    url: 'https://www.anthropic.com/pricing',
    note: 'Pro, Max 5x and Max 20x list prices. Quota-based, not a dollar balance.',
  },
  {
    name: 'ChatGPT / Codex pricing',
    url: 'https://openai.com/chatgpt/pricing/',
    note: 'Codex is bundled with ChatGPT plans and uses token-metered credits.',
  },
  {
    name: 'Cursor pricing',
    url: 'https://cursor.com/pricing',
    note: 'Editor plans and usage pools. Third-party model charges can apply.',
  },
  {
    name: 'GitHub Copilot plans',
    url: 'https://github.com/features/copilot/plans',
    note: 'Pro, Pro+ and Max include published monthly AI credit amounts.',
  },
  {
    name: 'DeepSeek Harness',
    url: 'https://github.com/deepseek-ai/deepseek-harness',
    note: 'MIT-licensed, model-agnostic agent runtime; developer preview.',
  },
  {
    name: 'OpenCode',
    url: 'https://opencode.ai/',
    note: 'Open-source, BYOK, multi-provider terminal agent.',
  },
  {
    name: 'Cline, Aider, Roo Code, Continue, Kilo Code',
    url: 'https://cline.bot/',
    note: 'Open-source harnesses; model usage is billed by the provider, not the harness.',
  },
]
