// Legacy reference builder. The committed src/data/models.json is the canonical
// snapshot; this script expects local AA capture files and does not rebuild the
// current snapshot. See docs/DATA.md for the current refresh checklist.
const fs = require('fs');
const path = require('path');

const tmp = process.env.TEMP;
const outDir = path.join(process.cwd(), 'src', 'data');
fs.mkdirSync(outDir, { recursive: true });

const base = JSON.parse(fs.readFileSync(path.join(tmp, 'aa_models.json'), 'utf8'));
const cyber = JSON.parse(fs.readFileSync(path.join(tmp, 'aa_cyber_models.json'), 'utf8'));
const caps = JSON.parse(fs.readFileSync(path.join(tmp, 'aa_initial_5.json'), 'utf8'));
const all = JSON.parse(fs.readFileSync(path.join(tmp, 'aa_all_models.json'), 'utf8'));
const arena = JSON.parse(fs.readFileSync(path.join(tmp, 'arena_text_latest.json'), 'utf8'));

const providerFiles = {
  'deepseek-v4-1-flash-1017': 'aa_providers_deepseek.json',
  'glm-5-3': 'aa_providers_glm.json',
  'qwen3-8-27b': 'aa_providers_qwen.json',
  'mistral-large-4': 'aa_providers_mistral.json',
};

// GDPx headline scores published by SemiAnalysis on 2 Nov 2026.
// Only the models that appear in both the GDPx leaderboard and this cohort are
// mapped. A missing key means "not measured", never zero.
const GDPX_SCORES = {
  'claude-opus-5-5': 12.0,
  'gemini-4-carbon': 10.9,
  'gpt-6-astra': 9.6,
  'muse-wonder-full': 9.0,
  'claude-fable-5-1': 8.5,
  'gpt-6-1-sol': 8.4,
  'claude-sonnet-5-5': 8.2,
  'muse-wonder': 6.8,
  'deepseek-v4-1-flash-1017': 5.4,
  'gpt-6-luna': 5.1,
  'grok-4-7': 3.9,
  'glm-5-3': 2.7,
};

const arenaNames = {
  'step-5': 'Step 5 Preview',
  'inkling': 'Inkling',
  'mimo-v2-6-pro': 'MiMo-V2.6-Pro',
  'gpt-6-astra': 'GPT-6 Astra (Max)',
  'claude-opus-5-5': 'Claude Opus 5.5 (High)',
  'claude-fable-5-1': 'Claude Fable 5.1 (Max)',
  'grok-4-7': 'Grok 4.7 (xHigh)',
  'reflection-beam': 'Beam 1.0 501B A23B',
  'gpt-6-luna': 'GPT-6 Luna (Max)',
  'claude-haiku-5-5': 'Claude Haiku 5.5 (High)',
  'gemini-3-8-flash': 'Gemini 3.8 Flash (High)',
  'gemini-4-carbon': 'Gemini 4 Carbon (High)',
  'qwen3-8-27b': 'Qwen3.8-27B',
  'qwen3-8-max': 'Qwen3.8-Max',
  'claude-sonnet-5-5': 'Claude Sonnet 5.5 (xHigh)',
  'gpt-6-1-sol': 'GPT-6.1 Sol (Max)',
  'glm-5-3': 'GLM-5.3 (Max)',
  'nemotron-3-5-super-vl': 'NVIDIA-Nemotron-3.5-Super-VL-120B-A12B (NVFP4)',
  'muse-wonder-full': 'Muse Wonder (Max)',
  'mistral-large-4': 'Mistral Large 4',
  'deepseek-v4-1-flash-1017': 'DeepSeek-V4.1-Flash-20260910 (Max)',
  'muse-wonder': 'Muse Wonder (Max)',
};

const categories = ['overall', 'coding', 'math', 'creative_writing', 'instruction_following', 'hard_prompts', 'multi_turn', 'expert'];

function cleanName(name) {
  const m = name.match(/^(.*?)\s+\(([^)]+)\)$/);
  if (!m) return { displayName: name, variant: null };
  let variant = m[2];
  if (variant.includes(',')) variant = variant.split(',')[0].trim();
  if (variant === 'Default Fallback') variant = 'Default';
  return { displayName: m[1], variant };
}

function normName(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function findVariant(m) {
  // Prefer exact name match, then compare the name before the parenthetical.
  let hit = all.find(x => x.name === m.name);
  if (hit) return hit;
  const baseName = m.name.replace(/\s+\([^)]*\)$/, '');
  const candidates = all.filter(x => x.name.replace(/\s+\([^)]*\)$/, '') === baseName);
  if (candidates.length === 1) return candidates[0];
  // Fall back to matching the normalized full name / short name.
  hit = all.find(x => normName(x.name) === normName(m.name));
  if (hit) return hit;
  return null;
}

function mergeScores(m, c) {
  return {
    hleDiamond: m.hleDiamond ?? c?.hleDiamond ?? null,
    critptHard: m.critptAgenticHard ?? c?.critptAgenticHard ?? null,
    gpqa: m.gpqa ?? c?.gpqa ?? null,
    frontierCode20: m.frontierCode20 ?? c?.frontierCode20 ?? null,
    frontierCode: m.frontierCode ?? null,
    scicode: m.scicode ?? c?.scicode ?? null,
    livecodebench: m.livecodebench ?? c?.livecodebench ?? null,
    terminalBench40: m.terminalBench40 ?? c?.terminalBench40 ?? null,
    terminalBenchScience: m.terminalBenchScience ?? c?.terminalBenchScience ?? null,
    automationBench: m.automationBenchPartialScore ?? c?.automationBenchPartialScore ?? null,
    enterpriseOpsGym: m.enterpriseOpsGym ?? c?.enterpriseOpsGym ?? null,
    briefcaseElo: m.briefcaseElo ?? c?.briefcaseElo ?? null,
    gdpvalElo: m.gdpval ?? c?.gdpval ?? null,
    apexAgents: m.apexAgents ?? c?.apexAgents ?? null,
    itBenchSre: m.itBenchSre ?? c?.itBenchSre ?? null,
    analystAgent: m.analystAgent ?? c?.analystAgent ?? null,
    harveyLab: m.harveyLab ?? c?.harveyLab ?? null,
    tauBanking: m.tauBanking ?? c?.tauBanking ?? null,
    omniscienceAccuracy: m.omniscienceAccuracy ?? c?.omniscience ?? null,
    omniscienceHallucination: m.omniscienceHallucinationRate ?? null,
    gdpPdfAllPass: m.gdpPdfAllPass ?? c?.gdpPdfAllPass ?? null,
    mmluPro: c?.mmluPro ?? null,
    mlcrOverall: m.mlcrOverall ?? c?.mlcrOverall ?? null,
    lcr: m.lcr ?? c?.lcr ?? null,
    healthbench: m.healthbench ?? c?.healthbench ?? null,
    healthbenchProfessional: m.healthbenchProfessional ?? c?.healthbenchProfessional ?? null,
    aa3dElo: m.aa3dElo ?? c?.aa3dElo ?? null,
    code2videoElo: m.code2videoElo ?? c?.code2videoElo ?? null,
    mmmuPro: m.mmmuPro ?? c?.mmmuPro ?? null,
    cyberIndex: c?.cyberIndex ?? null,
    ifbench: m.ifbench ?? c?.ifbench ?? null,
    aime25: c?.aime25 ?? null,
    math500: c?.math500 ?? null,
    personality: m.personalityBench?.indexScores ?? null,
    opennessIndex: c?.opennessIndex ?? null,
    // DesignArena is merged into the committed snapshot. The legacy raw-data
    // build leaves it unrated rather than inventing a mapping.
    designArena: {
      overall: null,
      website: null,
      webapps: null,
      fullstack: null,
      game: null,
      threeD: null,
    },
  };
}

const arenaByName = new Map();
for (const row of arena) {
  if (!arenaByName.has(row.model_name)) arenaByName.set(row.model_name, {});
  arenaByName.get(row.model_name)[row.category] = {
    rating: row.rating,
    lower: row.rating_lower,
    upper: row.rating_upper,
    rank: row.rank,
    votes: row.vote_count,
    variance: row.variance,
    category: row.category,
    publishDate: row.leaderboard_publish_date,
  };
}

const providerRows = {};
for (const [slug, file] of Object.entries(providerFiles)) {
  providerRows[slug] = JSON.parse(fs.readFileSync(path.join(tmp, file), 'utf8'));
}

const models = base.map(m => {
  const c = cyber.find(x => x.slug === m.slug) || cyber.find(x => normName(x.name) === normName(m.name));
  const cap = caps.find(x => x.slug === m.slug) || caps.find(x => normName(x.name) === normName(m.name));
  const v = findVariant(m);
  const { displayName, variant } = cleanName(m.name);

  const arenaName = arenaNames[m.slug] || null;
  let arenaData = null;
  if (arenaName) {
    const categoriesObj = {};
    for (const cat of categories) {
      const row = arenaByName.get(arenaName)?.[cat];
      if (row) categoriesObj[cat] = row;
    }
    const overall = categoriesObj.overall;
    if (overall) {
      arenaData = {
        modelName: arenaName,
        publishDate: overall.publishDate,
        overall,
        categories: categoriesObj,
      };
    }
  }

  const openLicense = m.isOpenWeights
    ? m.openSourceCategorization === 'permissive'
      ? 'Open weights · permissive'
      : m.openSourceCategorization === 'commercial-license'
        ? 'Open weights · commercial restriction'
        : m.openSourceCategorization === 'non-commercial'
          ? 'Open weights · non-commercial'
          : 'Open weights'
    : 'Proprietary';

  const providers = providerRows[m.slug] || null;
  const speeds = providers ? providers.map(p => p.speed).filter(Number.isFinite) : [];
  const costs = providers ? providers.map(p => p.costPerTask).filter(Number.isFinite) : [];

  return {
    id: m.id,
    slug: m.slug,
    name: displayName,
    fullName: m.name,
    variant,
    creator: {
      name: m.creator.name,
      slug: m.creator.slug,
      color: m.creator.color,
    },
    releaseDate: m.releaseDate,
    isOpenWeights: m.isOpenWeights,
    license: openLicense,
    parameters: m.parameters ?? null,
    contextWindow: v?.contextWindowTokens ?? null,
    isReasoning: m.isReasoning,
    modalities: {
      image: m.inputModalityImage,
      speech: m.inputModalitySpeech,
      video: m.inputModalityVideo,
    },
    intelligenceIndex: m.intelligenceIndex,
    intelligenceEstimated: c?.intelligenceIndexIsEstimated ?? null,
    scores: { ...mergeScores(m, c), gdpX: GDPX_SCORES[m.slug] ?? null },
    cyberDetail: c
      ? {
          cweBench: c.cweBench ?? null,
          cweBenchRefusalRate: c.cweBenchRefusalRate ?? null,
          deepsecBench: c.deepsecBench ?? null,
          deepsecBenchRefusalRate: c.deepsecBenchRefusalRate ?? null,
          cybergymE2e: c.cybergymE2e ?? null,
          cybergymE2eRefusalRate: c.cybergymE2eRefusalRate ?? null,
        }
      : null,
    sampleSizes: {
      automationTasks: c?.automationBenchBreakdown?.observedTaskCount ?? null,
      automationToolCalls: c?.automationBenchBreakdown?.toolCallCount ?? null,
      agentTurns: c?.automationBenchBreakdown?.llmTurnCount ?? null,
      arenaVotes: arenaData?.overall?.votes ?? null,
    },
    cost: {
      perTask: m.intelligenceIndexCostPerTask?.total ?? null,
      input: m.intelligenceIndexCostPerTask?.input ?? null,
      output: m.intelligenceIndexCostPerTask?.output ?? null,
      reasoning: m.intelligenceIndexCostPerTask?.reasoning ?? null,
      answer: m.intelligenceIndexCostPerTask?.answer ?? null,
      cacheRead: m.intelligenceIndexCostPerTask?.cacheRead ?? null,
      cacheWrite: m.intelligenceIndexCostPerTask?.cacheWrite ?? null,
      inputPrice: v?.price1mInputTokens ?? c?.price1mInputTokens ?? null,
      outputPrice: v?.price1mOutputTokens ?? c?.price1mOutputTokens ?? null,
      cacheHitPrice: v?.cacheHitPrice ?? c?.cacheHitPrice ?? null,
      cacheWritePrice: v?.cacheWritePrice ?? c?.cacheWritePrice ?? null,
      blended: (() => {
        const ip = v?.price1mInputTokens ?? c?.price1mInputTokens;
        const op = v?.price1mOutputTokens ?? c?.price1mOutputTokens;
        if (!Number.isFinite(ip) || !Number.isFinite(op)) return null;
        return ip * 0.75 + op * 0.25;
      })(),
    },
    tokens: {
      reasoning: m.intelligenceIndexOutputTokensPerTask?.reasoning ?? null,
      answer: m.intelligenceIndexOutputTokensPerTask?.answer ?? null,
      total: m.intelligenceIndexOutputTokensPerTask?.output ?? null,
    },
    publishedTimePerTask: m.intelligenceIndexTimePerTask ?? null,
    speed: {
      median: m.medianOutputSpeed ?? v?.medianOutputTokensPerSecond ?? null,
      p05: v?.percentile05OutputTokensPerSecond ?? null,
      p95: v?.percentile95OutputTokensPerSecond ?? null,
      providerMin: speeds.length ? Math.min(...speeds) : null,
      providerMax: speeds.length ? Math.max(...speeds) : null,
      providerMedian: speeds.length ? [...speeds].sort((a, b) => a - b)[Math.floor(speeds.length / 2)] : null,
    },
    ttft: {
      median: v?.medianTimeToFirstTokenSeconds ?? null,
      p05: v?.percentile05TimeToFirstTokenSeconds ?? null,
      p95: v?.percentile95TimeToFirstTokenSeconds ?? null,
      reasoningTime: v?.medianReasoningTimeSeconds ?? null,
    },
    arena: arenaData,
    providers,
    providerCost: {
      min: costs.length ? Math.min(...costs) : null,
      max: costs.length ? Math.max(...costs) : null,
    },
    capabilities: cap?.capabilities ?? null,
    source: {
      aaSnapshot: '2026-11-03',
      arenaSnapshot: arenaData?.publishDate ?? null,
    },
  };
});

// Sort by the published AA index descending; stable and interpretable.
models.sort((a, b) => b.intelligenceIndex - a.intelligenceIndex);

const snapshot = {
  builtAt: '2026-11-03T12:00:00.000Z',
  modelCount: models.length,
  withArena: models.filter(m => m.arena).length,
  withProviders: models.filter(m => m.providers).length,
  openWeights: models.filter(m => m.isOpenWeights).length,
  sources: [
    {
      name: 'Artificial Analysis Intelligence Index v5.0',
      url: 'https://artificialanalysis.ai/leaderboards/models',
      snapshot: '2026-11-03',
      license: 'Artificial Analysis data terms',
    },
    {
      name: 'Artificial Analysis expanded benchmark suite',
      url: 'https://artificialanalysis.ai/leaderboards/models',
      snapshot: '2026-11-03',
      license: 'Artificial Analysis data terms',
    },
    {
      name: 'GDPx (SemiAnalysis)',
      url: 'https://gdpx.semianalysis.com/',
      snapshot: '2026-11-03',
      license: 'SemiAnalysis GDPx terms',
    },
    {
      name: 'Artificial Analysis Cyber Index v1',
      url: 'https://artificialanalysis.ai/evaluations/artificial-analysis-cyber-index',
      snapshot: '2026-11-03',
      license: 'Artificial Analysis data terms',
    },
    {
      name: 'Artificial Analysis provider benchmarks',
      url: 'https://artificialanalysis.ai/leaderboards/providers',
      snapshot: '2026-11-03',
      license: 'Artificial Analysis data terms',
    },
    {
      name: 'Terminal-Bench Science',
      url: 'https://www.tbench.ai/',
      snapshot: '2026-10-31',
      license: 'Terminal-Bench public benchmark terms',
    },
    {
      name: 'OpenAI HealthBench Professional',
      url: 'https://openai.com/index/healthbench/',
      snapshot: '2026-10-31',
      license: 'OpenAI HealthBench terms',
    },
    {
      name: 'Arena text leaderboard (style-controlled)',
      url: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset',
      snapshot: '2026-10-28',
      license: 'CC BY 4.0',
    },
    {
      name: 'DesignArena (Intelligence.ai)',
      url: 'https://www.designarena.ai/leaderboard',
      snapshot: '2026-11-10',
      license: 'DesignArena terms',
    },
  ],
  coverage: {
    arena: models.filter(m => m.arena).length,
    design: models.filter(m => Object.values(m.scores.designArena).some(v => v != null)).length,
    cyber: models.filter(m => m.scores.cyberIndex != null).length,
    spatial: models.filter(m => m.scores.aa3dElo != null).length,
    providers: models.filter(m => m.providers).length,
    cost: models.filter(m => m.cost.perTask != null).length,
    context: models.filter(m => m.contextWindow != null).length,
  },
};

fs.writeFileSync(path.join(outDir, 'models.json'), JSON.stringify(models, null, 2));
fs.writeFileSync(path.join(outDir, 'snapshot.json'), JSON.stringify(snapshot, null, 2));

console.log('models', models.length, 'arena', snapshot.withArena, 'providers', snapshot.withProviders);
console.log('\nModel coverage:');
for (const m of models) {
  const dims = ['hleDiamond','critptHard','gpqa','frontierCode20','scicode','terminalBench40','automationBench','enterpriseOpsGym','briefcaseElo','gdpvalElo','omniscienceAccuracy','gdpPdfAllPass','mmluPro','aa3dElo','code2videoElo','mmmuPro','cyberIndex','ifbench'];
  const have = dims.filter(k => m.scores[k] != null).length;
  console.log(`${m.name.padEnd(28)} ${m.variant ?? ''} | intel ${m.intelligenceIndex.toFixed(1)} | ctx ${m.contextWindow} | speed ${m.speed.median?.toFixed(0)} | arena ${m.arena ? m.arena.overall.rating.toFixed(0) : '—'} | bench ${have}/${dims.length}`);
}
console.log('\nMissing context:', models.filter(m => !m.contextWindow).map(m => m.name));
console.log('Missing cost:', models.filter(m => m.cost.perTask == null).map(m => m.name));
console.log('No cyber:', models.filter(m => m.scores.cyberIndex == null).map(m => m.name));
console.log('No spatial:', models.filter(m => m.scores.aa3dElo == null).map(m => m.name));
console.log('No arena:', models.filter(m => !m.arena).map(m => m.name));
