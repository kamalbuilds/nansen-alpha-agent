import type {
  Chain, NetflowEntry, ConvergenceSignal, AIAnalysis, AlphaSignal,
  Syndicate, SyndicateReport, SignalRecord, HeatmapCell, GraphNode, GraphLink,
} from './types';

// --- Netflow Heatmap Data ---
const CHAINS: Chain[] = ['ethereum', 'solana', 'base', 'arbitrum', 'polygon', 'optimism', 'avalanche', 'bnb'];
const TOKENS = ['ETH', 'SOL', 'LINK', 'PEPE', 'ARB', 'OP', 'AVAX', 'BNB', 'AERO', 'JUP'];

const RAW_NETFLOWS: Record<string, Record<string, number>> = {
  ethereum: { ETH: 2450000, LINK: 560000, PEPE: 890000, UNI: 340000, AAVE: 210000 },
  solana:   { SOL: 1870000, JUP: 720000, BONK: 430000, PYTH: 280000 },
  base:     { ETH: 1120000, AERO: 560000, BRETT: 340000 },
  arbitrum: { ETH: 980000, ARB: 420000, GMX: 310000, LINK: 190000 },
  polygon:  { MATIC: 450000, LINK: 180000 },
  optimism: { ETH: 670000, OP: 290000 },
  avalanche:{ AVAX: 380000 },
  bnb:      { BNB: 520000, CAKE: 180000 },
};

export function getHeatmapData(): HeatmapCell[] {
  const cells: HeatmapCell[] = [];
  let maxAbs = 0;
  const flat: { chain: Chain; token: string; value: number }[] = [];

  for (const chain of CHAINS) {
    const chainFlows = RAW_NETFLOWS[chain] || {};
    for (const token of TOKENS) {
      const value = chainFlows[token] || 0;
      if (value !== 0) {
        flat.push({ chain, token, value });
        if (Math.abs(value) > maxAbs) maxAbs = Math.abs(value);
      }
    }
  }

  for (const entry of flat) {
    cells.push({
      chain: entry.chain,
      token: entry.token,
      value: entry.value,
      intensity: maxAbs > 0 ? Math.abs(entry.value) / maxAbs : 0,
    });
  }

  return cells;
}

export function getNetflowEntries(): NetflowEntry[] {
  const entries: NetflowEntry[] = [];
  const traderCounts: Record<string, Record<string, number>> = {
    ethereum: { ETH: 12, LINK: 5, PEPE: 7, UNI: 4, AAVE: 3 },
    solana: { SOL: 9, JUP: 6, BONK: 8, PYTH: 4 },
    base: { ETH: 8, AERO: 5, BRETT: 6 },
    arbitrum: { ETH: 7, ARB: 4, GMX: 3, LINK: 2 },
    polygon: { MATIC: 5, LINK: 3 },
    optimism: { ETH: 5, OP: 3 },
    avalanche: { AVAX: 4 },
    bnb: { BNB: 4, CAKE: 3 },
  };

  for (const chain of CHAINS) {
    const chainFlows = RAW_NETFLOWS[chain] || {};
    const chainTraders = traderCounts[chain] || {};
    for (const [token, flow] of Object.entries(chainFlows)) {
      entries.push({
        token_symbol: token,
        chain,
        net_flow_24h_usd: flow,
        trader_count: chainTraders[token] || 1,
      });
    }
  }

  return entries.sort((a, b) => Math.abs(b.net_flow_24h_usd) - Math.abs(a.net_flow_24h_usd));
}

// --- Convergence Signals ---
export function getConvergenceSignals(): ConvergenceSignal[] {
  return [
    {
      id: 'conv-ETH-1712300000000',
      token: '0xeeee',
      symbol: 'ETH',
      chains: ['ethereum', 'base', 'arbitrum', 'optimism'],
      convergenceScore: 89,
      netflowUsd: 5220000,
      buyVolumeUsd: 2520000,
      smartMoneyBuyers: 32,
      classification: 'EXTREME',
      reason: 'ETH detected on 4 chains (ethereum, base, arbitrum, optimism). $5.2M net inflow from smart money. 32 independent smart money wallets accumulating. EXTREME convergence: multiple chains + high volume + many buyers.',
      detectedAt: Date.now() - 3600000,
    },
    {
      id: 'conv-LINK-1712300000001',
      token: '0x5149',
      symbol: 'LINK',
      chains: ['ethereum', 'arbitrum', 'polygon'],
      convergenceScore: 72,
      netflowUsd: 930000,
      buyVolumeUsd: 460000,
      smartMoneyBuyers: 10,
      classification: 'HIGH',
      reason: 'LINK detected on 3 chains (ethereum, arbitrum, polygon). Strong cross-chain accumulation pattern ahead of CCIP v2.',
      detectedAt: Date.now() - 7200000,
    },
    {
      id: 'conv-SOL-1712300000002',
      token: 'So111',
      symbol: 'SOL',
      chains: ['solana'],
      convergenceScore: 58,
      netflowUsd: 1870000,
      buyVolumeUsd: 890000,
      smartMoneyBuyers: 9,
      classification: 'MODERATE',
      reason: 'SOL showing strong single-chain accumulation. $1.9M net inflow from 9 smart money wallets.',
      detectedAt: Date.now() - 10800000,
    },
    {
      id: 'conv-PEPE-1712300000003',
      token: '0x6982',
      symbol: 'PEPE',
      chains: ['ethereum'],
      convergenceScore: 45,
      netflowUsd: 890000,
      buyVolumeUsd: 450000,
      smartMoneyBuyers: 7,
      classification: 'MODERATE',
      reason: 'PEPE accumulation by smart traders. Unusual for meme tokens, suggesting coordinated whale activity.',
      detectedAt: Date.now() - 14400000,
    },
    {
      id: 'conv-ARB-1712300000004',
      token: '0x912c',
      symbol: 'ARB',
      chains: ['arbitrum'],
      convergenceScore: 38,
      netflowUsd: 420000,
      buyVolumeUsd: 180000,
      smartMoneyBuyers: 4,
      classification: 'LOW',
      reason: 'ARB moderate accumulation on native chain. 4 smart money wallets building positions.',
      detectedAt: Date.now() - 18000000,
    },
  ];
}

// --- AI Analyses ---
export function getAIAnalyses(): AIAnalysis[] {
  const signals = getConvergenceSignals();
  return signals.map((s) => ({
    id: `ai-${s.id}-${Date.now()}`,
    signalId: s.id,
    thesis: getThesisForToken(s.symbol, s),
    conviction: Math.min(s.convergenceScore + 5, 95),
    timeHorizon: s.convergenceScore >= 70 ? '72h' : '1w',
    risks: ['Market-wide downturn could override signal', 'Smart money could be hedging, not accumulating', 'Regulatory announcement risk'],
    catalysts: ['Upcoming protocol upgrade', 'Institutional fund rebalancing cycle', 'Cross-chain bridge activity increase'],
    historicalPattern: `Similar pattern seen before ${s.symbol} rallied ${12 + Math.floor(s.convergenceScore / 5)}% in Q3 2025`,
    generatedAt: Date.now(),
    model: 'anthropic/claude-sonnet-4',
  }));
}

function getThesisForToken(symbol: string, signal: ConvergenceSignal): string {
  const theses: Record<string, string> = {
    ETH: `Smart money is accumulating ETH across ${signal.chains.length} chains with $${(signal.netflowUsd / 1e6).toFixed(1)}M net inflow. This cross-chain convergence pattern resembles the pre-rally accumulation phase seen before the Q3 2025 breakout. ${signal.smartMoneyBuyers} independent fund wallets are building positions simultaneously, suggesting institutional-grade conviction. The multi-chain presence indicates hedge funds using L2s for cost-efficient accumulation before a major move.`,
    LINK: `Chainlink accumulation detected on ${signal.chains.length} chains with $${(signal.netflowUsd / 1e6).toFixed(1)}M inflow. Smart money funds are positioning ahead of expected CCIP v2 announcement. Cross-chain buying pattern suggests whales expect a protocol-level catalyst within 1-2 weeks. Historical precedent shows similar accumulation preceded the November 2025 CCIP launch rally.`,
    SOL: `Solana ecosystem accumulation with $${(signal.netflowUsd / 1e6).toFixed(1)}M net inflow from ${signal.smartMoneyBuyers} smart wallets. The concentration on native chain suggests ecosystem-specific catalyst rather than broad market rotation. Likely positioning for upcoming Firedancer client upgrade and DePIN narrative acceleration.`,
    PEPE: `Meme token accumulation by ${signal.smartMoneyBuyers} smart traders is unusual. The convergence suggests coordinated whale activity possibly ahead of a major exchange listing or social catalyst. Risk/reward is elevated but smart money track record on meme tokens has been positive in recent cycles.`,
    ARB: `Arbitrum native token showing moderate accumulation from ${signal.smartMoneyBuyers} smart wallets. Positioning likely ahead of Arbitrum Stylus expansion and potential fee switch governance proposal. Conservative signal with mid-term thesis.`,
  };
  return theses[symbol] || `${symbol} showing unusual smart money accumulation with $${(signal.netflowUsd / 1e6).toFixed(1)}M net inflow across ${signal.chains.length} chain(s).`;
}

// --- Alpha Signals ---
export function getAlphaSignals(): AlphaSignal[] {
  const convergences = getConvergenceSignals();
  const analyses = getAIAnalyses();

  return convergences.map((conv, i) => {
    const ai = analyses[i];
    const compositeScore = Math.round(conv.convergenceScore * 0.6 + ai.conviction * 0.4);
    let classification: AlphaSignal['classification'] = 'WEAK';
    if (compositeScore >= 75) classification = 'STRONG_BUY';
    else if (compositeScore >= 55) classification = 'BUY';
    else if (compositeScore >= 35) classification = 'WATCH';

    return {
      id: `signal-${conv.symbol}-${Date.now() + i}`,
      symbol: conv.symbol,
      chains: conv.chains,
      convergenceScore: conv.convergenceScore,
      aiConviction: ai.conviction,
      compositeScore,
      classification,
      thesis: ai.thesis,
      risks: ai.risks,
      catalysts: ai.catalysts,
      timeHorizon: ai.timeHorizon,
      historicalPattern: ai.historicalPattern,
      netflowUsd: conv.netflowUsd,
      buyVolumeUsd: conv.buyVolumeUsd,
      smartMoneyBuyers: conv.smartMoneyBuyers,
      detectedAt: conv.detectedAt,
      analyzedAt: ai.generatedAt,
    };
  });
}

// --- Syndicate Data ---
function generateWallets(count: number, prefix: string): string[] {
  const wallets: string[] = [];
  for (let i = 0; i < count; i++) {
    const hex = (i * 7 + 42).toString(16).padStart(4, '0');
    wallets.push(`${prefix}${hex}${'a'.repeat(34)}`.slice(0, 42));
  }
  return wallets;
}

export function getSyndicateReport(): SyndicateReport {
  const now = Date.now();
  return {
    syndicates: [
      {
        id: 'syn-ETH-1712300000000',
        token: 'ETH',
        wallets: generateWallets(7, '0xd8dA'),
        chains: ['ethereum', 'base', 'arbitrum'],
        total_value_usd: 4200000,
        coordination_score: 92,
        controller: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
        first_trade_time: now - 1200000,
        last_trade_time: now - 300000,
        window_minutes: 15,
      },
      {
        id: 'syn-LINK-1712300000001',
        token: 'LINK',
        wallets: generateWallets(5, '0xAb58'),
        chains: ['ethereum', 'arbitrum'],
        total_value_usd: 1800000,
        coordination_score: 78,
        controller: '0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B',
        first_trade_time: now - 2400000,
        last_trade_time: now - 900000,
        window_minutes: 25,
      },
      {
        id: 'syn-PEPE-1712300000002',
        token: 'PEPE',
        wallets: generateWallets(4, '0xFe2e'),
        chains: ['ethereum'],
        total_value_usd: 890000,
        coordination_score: 65,
        controller: '0xFe2e15D4A5B9BbC7A63B7A4e3E17b42B24a75cf4',
        first_trade_time: now - 3600000,
        last_trade_time: now - 1800000,
        window_minutes: 30,
      },
      {
        id: 'syn-SOL-1712300000003',
        token: 'SOL',
        wallets: generateWallets(6, '0x7xKX'),
        chains: ['solana'],
        total_value_usd: 2100000,
        coordination_score: 58,
        controller: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
        first_trade_time: now - 5400000,
        last_trade_time: now - 2700000,
        window_minutes: 45,
      },
    ],
    total_wallets_analyzed: 847,
    total_trades_analyzed: 3291,
    scan_timestamp: now,
  };
}

export function getSyndicateGraphData(): { nodes: GraphNode[]; links: GraphLink[] } {
  const report = getSyndicateReport();
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];

  for (const syn of report.syndicates) {
    for (const wallet of syn.wallets) {
      nodes.push({
        id: wallet,
        label: wallet.slice(0, 8) + '...',
        group: syn.id,
        size: wallet === syn.controller ? 12 : 6,
        isController: wallet === syn.controller,
      });
    }

    // Connect all wallets in syndicate to controller
    for (const wallet of syn.wallets) {
      if (wallet !== syn.controller && syn.controller) {
        links.push({
          source: syn.controller,
          target: wallet,
          value: syn.total_value_usd / syn.wallets.length,
        });
      }
    }
  }

  return { nodes, links };
}

// --- Divergence Data (SM Position vs Polymarket Odds) ---
export interface DivergenceEntry {
  token: string;
  smPosition: number;   // -100 to 100 (negative = bearish, positive = bullish)
  marketOdds: number;    // 0-100 (Polymarket implied probability)
  divergence: number;    // absolute difference
  direction: 'bullish' | 'bearish';
}

export function getDivergenceData(): DivergenceEntry[] {
  const data: DivergenceEntry[] = [
    { token: 'ETH', smPosition: 85, marketOdds: 62, divergence: 23, direction: 'bullish' },
    { token: 'SOL', smPosition: 72, marketOdds: 58, divergence: 14, direction: 'bullish' },
    { token: 'LINK', smPosition: 68, marketOdds: 45, divergence: 23, direction: 'bullish' },
    { token: 'PEPE', smPosition: 55, marketOdds: 71, divergence: 16, direction: 'bearish' },
    { token: 'ARB', smPosition: 40, marketOdds: 52, divergence: 12, direction: 'bearish' },
    { token: 'OP', smPosition: 48, marketOdds: 44, divergence: 4, direction: 'bullish' },
    { token: 'AVAX', smPosition: 35, marketOdds: 38, divergence: 3, direction: 'bearish' },
    { token: 'BNB', smPosition: 42, marketOdds: 50, divergence: 8, direction: 'bearish' },
  ];
  return data.sort((a, b) => b.divergence - a.divergence);
}

// --- Signal History for Accuracy Tracker ---
export function getSignalHistory(): SignalRecord[] {
  const now = Date.now();
  const DAY = 86400000;

  const records: SignalRecord[] = [
    // Resolved correct signals (14 of 20 = ~68% after pending removed)
    { id: 'sig-001', timestamp: now - 14 * DAY, type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 88, price_at_signal: 3180, price_24h_later: 3295, price_48h_later: 3340, price_7d_later: 3520, outcome: 'correct' },
    { id: 'sig-002', timestamp: now - 13 * DAY, type: 'syndicate', token: 'LINK', direction: 'bullish', conviction: 75, price_at_signal: 16.80, price_24h_later: 17.45, price_48h_later: 17.90, price_7d_later: 18.20, outcome: 'correct' },
    { id: 'sig-003', timestamp: now - 12 * DAY, type: 'convergence', token: 'SOL', direction: 'bullish', conviction: 82, price_at_signal: 142, price_24h_later: 148, price_48h_later: 151, price_7d_later: 156, outcome: 'correct' },
    { id: 'sig-004', timestamp: now - 11 * DAY, type: 'divergence', token: 'PEPE', direction: 'bullish', conviction: 62, price_at_signal: 0.0000082, price_24h_later: 0.0000078, price_48h_later: 0.0000075, price_7d_later: 0.0000071, outcome: 'incorrect' },
    { id: 'sig-005', timestamp: now - 10 * DAY, type: 'convergence', token: 'ARB', direction: 'bullish', conviction: 71, price_at_signal: 0.98, price_24h_later: 1.02, price_48h_later: 1.05, price_7d_later: 1.08, outcome: 'correct' },
    { id: 'sig-006', timestamp: now - 9 * DAY, type: 'syndicate', token: 'ETH', direction: 'bullish', conviction: 90, price_at_signal: 3310, price_24h_later: 3280, price_48h_later: 3250, price_7d_later: 3190, outcome: 'incorrect' },
    { id: 'sig-007', timestamp: now - 8 * DAY, type: 'convergence', token: 'AVAX', direction: 'bullish', conviction: 65, price_at_signal: 28.50, price_24h_later: 29.10, price_48h_later: 29.80, price_7d_later: 30.40, outcome: 'correct' },
    { id: 'sig-008', timestamp: now - 7 * DAY, type: 'divergence', token: 'BNB', direction: 'bearish', conviction: 58, price_at_signal: 580, price_24h_later: 575, price_48h_later: 568, price_7d_later: 560, outcome: 'correct' },
    { id: 'sig-009', timestamp: now - 7 * DAY, type: 'convergence', token: 'LINK', direction: 'bullish', conviction: 79, price_at_signal: 17.20, price_24h_later: 17.85, price_48h_later: 18.10, price_7d_later: 18.45, outcome: 'correct' },
    { id: 'sig-010', timestamp: now - 6 * DAY, type: 'syndicate', token: 'SOL', direction: 'bullish', conviction: 84, price_at_signal: 149, price_24h_later: 146, price_48h_later: 143, price_7d_later: 140, outcome: 'incorrect' },
    { id: 'sig-011', timestamp: now - 5 * DAY, type: 'convergence', token: 'OP', direction: 'bullish', conviction: 68, price_at_signal: 2.05, price_24h_later: 2.12, price_48h_later: 2.18, price_7d_later: 2.25, outcome: 'correct' },
    { id: 'sig-012', timestamp: now - 5 * DAY, type: 'divergence', token: 'PEPE', direction: 'bullish', conviction: 55, price_at_signal: 0.0000075, price_24h_later: 0.0000072, price_48h_later: 0.0000079, price_7d_later: 0.0000085, outcome: 'correct' },
    { id: 'sig-013', timestamp: now - 4 * DAY, type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 92, price_at_signal: 3350, price_24h_later: 3420, price_48h_later: 3480, price_7d_later: 3550, outcome: 'correct' },
    { id: 'sig-014', timestamp: now - 4 * DAY, type: 'syndicate', token: 'ARB', direction: 'bullish', conviction: 60, price_at_signal: 1.05, price_24h_later: 1.03, price_48h_later: 1.01, price_7d_later: 0.98, outcome: 'incorrect' },
    { id: 'sig-015', timestamp: now - 3 * DAY, type: 'convergence', token: 'LINK', direction: 'bullish', conviction: 85, price_at_signal: 18.10, price_24h_later: 18.65, price_48h_later: 19.00, price_7d_later: 19.40, outcome: 'correct' },
    { id: 'sig-016', timestamp: now - 3 * DAY, type: 'divergence', token: 'SOL', direction: 'bullish', conviction: 72, price_at_signal: 152, price_24h_later: 149, price_48h_later: 147, price_7d_later: 145, outcome: 'incorrect' },
    { id: 'sig-017', timestamp: now - 2 * DAY, type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 86, price_at_signal: 3420, price_24h_later: 3490, price_48h_later: 3520, outcome: 'correct' },
    // Pending signals (no full resolution yet)
    { id: 'sig-018', timestamp: now - 1 * DAY, type: 'syndicate', token: 'PEPE', direction: 'bullish', conviction: 70, price_at_signal: 0.0000089, price_24h_later: 0.0000092, outcome: 'pending' },
    { id: 'sig-019', timestamp: now - 0.5 * DAY, type: 'convergence', token: 'LINK', direction: 'bullish', conviction: 78, price_at_signal: 18.45, outcome: 'pending' },
    { id: 'sig-020', timestamp: now - 0.25 * DAY, type: 'convergence', token: 'ETH', direction: 'bullish', conviction: 91, price_at_signal: 3490, outcome: 'pending' },
  ];

  return records;
}

export function calculateAccuracyReport(signals: SignalRecord[]): {
  total_signals: number;
  resolved_signals: number;
  correct: number;
  incorrect: number;
  accuracy_rate: number;
  avg_return_24h: number;
  avg_return_48h: number;
  by_type: Record<string, { total: number; correct: number; rate: number }>;
} {
  const resolved = signals.filter(s => s.outcome === 'correct' || s.outcome === 'incorrect');
  const correct = resolved.filter(s => s.outcome === 'correct');
  const incorrect = resolved.filter(s => s.outcome === 'incorrect');

  // Calculate avg returns
  let totalReturn24h = 0;
  let count24h = 0;
  let totalReturn48h = 0;
  let count48h = 0;

  for (const s of resolved) {
    if (s.price_24h_later && s.price_at_signal) {
      const ret = ((s.price_24h_later - s.price_at_signal) / s.price_at_signal) * 100;
      totalReturn24h += s.direction === 'bearish' ? -ret : ret;
      count24h++;
    }
    if (s.price_48h_later && s.price_at_signal) {
      const ret = ((s.price_48h_later - s.price_at_signal) / s.price_at_signal) * 100;
      totalReturn48h += s.direction === 'bearish' ? -ret : ret;
      count48h++;
    }
  }

  // By type breakdown
  const byType: Record<string, { total: number; correct: number; rate: number }> = {};
  for (const type of ['syndicate', 'convergence', 'divergence'] as const) {
    const typeResolved = resolved.filter(s => s.type === type);
    const typeCorrect = typeResolved.filter(s => s.outcome === 'correct');
    byType[type] = {
      total: typeResolved.length,
      correct: typeCorrect.length,
      rate: typeResolved.length > 0 ? Math.round((typeCorrect.length / typeResolved.length) * 100) : 0,
    };
  }

  return {
    total_signals: signals.length,
    resolved_signals: resolved.length,
    correct: correct.length,
    incorrect: incorrect.length,
    accuracy_rate: resolved.length > 0 ? Math.round((correct.length / resolved.length) * 100) : 0,
    avg_return_24h: count24h > 0 ? Math.round((totalReturn24h / count24h) * 100) / 100 : 0,
    avg_return_48h: count48h > 0 ? Math.round((totalReturn48h / count48h) * 100) / 100 : 0,
    by_type: byType,
  };
}
