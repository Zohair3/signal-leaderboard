export interface Creator {
  name: string
  slug: string
  color: string
}

export interface ArenaRow {
  rating: number
  lower: number
  upper: number
  rank: number
  votes: number
  variance: number
  category: string
  publishDate: string
}

export interface ArenaData {
  modelName: string
  publishDate: string
  overall: ArenaRow
  categories: Record<string, ArenaRow>
}

export interface ProviderRow {
  provider: string
  providerSlug: string
  label: string
  speed: number
  p05: number
  p95: number
  ttft: number
  reasoningTime: number
  e2e: number
  costPerTask: number
  inputPrice: number
  outputPrice: number
  context: number
  intelligence: number
}

export interface PersonalityScores {
  expressiveness: number
  organization: number
  informativeness: number
  transparency: number
  warmth: number
  conviction: number
  imagination: number
  slop: number
}

export interface DesignArenaScores {
  overall: number | null
  website: number | null
  webapps: number | null
  fullstack: number | null
  game: number | null
  threeD: number | null
}

export interface LiveBenchScores {
  overall: number | null
  longAgentic: number | null
  coding: number | null
  reasoning: number | null
  browser: number | null
  dataAnalysis: number | null
  research: number | null
  design: number | null
}

export interface ModelScores {
  hleDiamond: number | null
  critptHard: number | null
  gpqa: number | null
  frontierCode20: number | null
  frontierCode: number | null
  sweBenchV2: number | null
  scicode: number | null
  livecodebench: number | null
  terminalBench40: number | null
  terminalBench41: number | null
  terminalBenchScience: number | null
  automationBench: number | null
  enterpriseOpsGym: number | null
  briefcaseElo: number | null
  gdpvalElo: number | null
  apexAgents: number | null
  itBenchSre: number | null
  analystAgent: number | null
  harveyLab: number | null
  tauBanking: number | null
  gdpX: number | null
  omniscienceAccuracy: number | null
  omniscienceHallucination: number | null
  gdpPdfAllPass: number | null
  mmluPro: number | null
  mlcrOverall: number | null
  lcr: number | null
  healthbench: number | null
  healthbenchProfessional: number | null
  vialsScore: number | null
  mkaClimbWsr: number | null
  globalMmluLite: number | null
  aa3dElo: number | null
  code2videoElo: number | null
  mmmuPro: number | null
  cyberIndex: number | null
  frontierBreach: number | null
  frontierPhysics: number | null
  atlasFinance: number | null
  calendarBench: number | null
  ifbench: number | null
  aime25: number | null
  math500: number | null
  personality: PersonalityScores | null
  opennessIndex: number | null
  crossSearch: number | null
  gamefeel: number | null
  frontierMemory: number | null
  rweBench: number | null
  mcpAtlas: number | null
  lisanBench: number | null
  designArena: DesignArenaScores
  livebench: LiveBenchScores
  priors?: Record<string, number | null>
}

export interface CyberDetail {
  cweBench: number | null
  cweBenchRefusalRate: number | null
  deepsecBench: number | null
  deepsecBenchRefusalRate: number | null
  cybergymE2e: number | null
  cybergymE2eRefusalRate: number | null
}

export interface ModelCost {
  perTask: number | null
  input: number | null
  output: number | null
  reasoning: number | null
  answer: number | null
  cacheRead: number | null
  cacheWrite: number | null
  inputPrice: number | null
  outputPrice: number | null
  cacheHitPrice: number | null
  cacheWritePrice: number | null
  blended: number | null
}

export interface ModelTokens {
  reasoning: number | null
  answer: number | null
  total: number | null
}

export interface SpeedStats {
  median: number | null
  p05: number | null
  p95: number | null
  providerMin: number | null
  providerMax: number | null
  providerMedian: number | null
}

export interface TtftStats {
  median: number | null
  p05: number | null
  p95: number | null
  reasoningTime: number | null
}

export interface SampleSizes {
  automationTasks: number | null
  automationToolCalls: number | null
  agentTurns: number | null
  arenaVotes: number | null
}

export interface Model {
  id: string
  slug: string
  name: string
  fullName: string
  variant: string | null
  creator: Creator
  releaseDate: string
  isOpenWeights: boolean
  publiclyAvailable?: boolean
  subscriptionOnly?: boolean
  license: string
  parameters: number | null
  contextWindow: number | null
  isReasoning: boolean
  modalities: {
    image: boolean
    speech: boolean
    video: boolean
  }
  intelligenceIndex: number | null
  intelligenceEstimated: boolean | null
  scores: ModelScores
  cyberDetail: CyberDetail | null
  sampleSizes: SampleSizes
  cost: ModelCost
  tokens: ModelTokens
  publishedTimePerTask: number | null
  speed: SpeedStats
  ttft: TtftStats
  arena: ArenaData | null
  providers: ProviderRow[] | null
  providerCost: {
    min: number | null
    max: number | null
  }
  capabilities: Record<string, number> | null
  vendorBenchmarks?: {
    source: string
    url: string
    rows: Array<{ label: string; value: number; note?: string }>
  }
  source: {
    aaSnapshot: string
    arenaSnapshot: string | null
    designArenaSnapshot: string | null
  }
}

export interface Snapshot {
  builtAt: string
  modelCount: number
  withArena: number
  withProviders: number
  openWeights: number
  sources: Array<{
    name: string
    url: string
    snapshot: string
    license: string
  }>
  coverage: {
    arena: number
    design: number
    cyber: number
    spatial: number
    providers: number
    cost: number
    context: number
  }
}
