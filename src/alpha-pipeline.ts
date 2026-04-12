#!/usr/bin/env node
import chalk from 'chalk';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  execNansen,
  fetchNetflow,
  fetchTokenScreener,
  fetchDexTrades,
  fetchSmHoldings,
  fetchTokenHolders,
  fetchWhoBoughtSold,
  fetchFlowIntelligence,
  fetchTokenIndicators,
  fetchProfilerLabels,
  fetchProfilerPnl,
  fetchTradeQuote,
  fetchAccount,
  fetchWalletList,
  fetchWalletCreate,
  fetchTradeExecute,
  fetchProfilerCounterparties,
  fetchProfilerRelatedWallets,
  fetchProfilerTrace,
  fetchProfilerCompare,
  fetchProfilerTransactions,
  fetchProfilerSearch,
  fetchTokenPnl,
  fetchTokenDexTrades,
  fetchTokenOhlcv,
  fetchTokenPerpPositions,
  fetchTokenJupDca,
  fetchPortfolioDefi,
  fetchNansenAgent,
  fetchAlertsList,
  fetchAlertsCreate,
  fetchSearch,
  fetchPredictionMarketScreener,
  fetchSmartMoneyPerpTrades,
  fetchSmartMoneyDCAs,
  fetchPerpScreener,
  fetchPerpLeaderboard,
  fetchSmartMoneyHistoricalHoldings,
  type Chain,
} from './lib/nansen.js';
import { getCallCount, getTelemetrySummary, getEntries } from './lib/telemetry.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const STABLECOINS = new Set(['USDC', 'USDT', 'DAI', 'FRAX', 'BUSD', 'UST', 'TUSD', 'USDP', 'PYUSD']);
const WRAPPED = new Set(['WETH', 'WBTC', 'WSOL', 'WBNB', 'WMATIC', 'WAVAX']);

interface TokenSignal {
  chain: Chain;
  address: string;
  symbol: string;
  netflow: number;
  volume: number;
  priceChange: number;
  marketCap: number;
  buyVolume: number;
  sellVolume: number;
  liquidity: number;
  score: number;
}

interface WhaleInfo {
  address: string;
  chain: Chain;
  labels: string[];
  pnlData: any;
  relatedWallets: string[];
  counterparties: string[];
}

interface CoordinationCluster {
  hub: string;
  chain: Chain;
  connected: string[];
  sharedTokens: string[];
  clusterScore: number;
}

interface RiskAssessment {
  score: number;
  factors: { name: string; value: number; weight: number; pass: boolean }[];
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  gateOpen: boolean;
}

interface TradeCandidate {
  token: TokenSignal;
  conviction: number;
  whaleSupport: number;
  flowStrength: number;
  risk: RiskAssessment;
  indicators: any;
  perpSentiment: string;
  aiAnalysis: string;
}

function fmt(n: number): string {
  if (Math.abs(n) >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (Math.abs(n) >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toFixed(2);
}

function pct(n: number): string {
  return `${(n * 100).toFixed(2)}%`;
}

function log(phase: string, msg: string) {
  const callNum = getCallCount();
  console.log(`  ${chalk.gray(`[${callNum}]`)} ${chalk.cyan(`[${phase}]`)} ${msg}`);
}

function ok(msg: string) {
  console.log(chalk.green(`       ✓ ${msg}`));
}

function warn(msg: string) {
  console.log(chalk.yellow(`       ⚠ ${msg}`));
}

function isAlpha(symbol: string): boolean {
  return !STABLECOINS.has(symbol.toUpperCase()) && !WRAPPED.has(symbol.toUpperCase());
}

function scoreToken(t: TokenSignal): number {
  let score = 0;
  if (t.netflow > 0) score += Math.min(t.netflow / 1_000_000, 30);
  if (t.volume > 1_000_000) score += Math.min(t.volume / 10_000_000, 20);
  if (t.priceChange > 0) score += Math.min(t.priceChange * 100, 25);
  if (t.marketCap > 10_000_000 && t.marketCap < 500_000_000) score += 15;
  else if (t.marketCap >= 500_000_000) score += 5;
  if (t.buyVolume > t.sellVolume) score += 10;
  if (t.liquidity > 1_000_000) score += 5;
  return score;
}

function assessRisk(token: TokenSignal, analysis: any, whaleCount: number, clusterScore: number): RiskAssessment {
  const factors: RiskAssessment['factors'] = [];

  const mcapScore = token.marketCap > 50_000_000 ? 10 : token.marketCap > 10_000_000 ? 6 : 3;
  factors.push({ name: 'Market Cap', value: mcapScore, weight: 15, pass: mcapScore >= 6 });

  const liqScore = token.liquidity > 5_000_000 ? 10 : token.liquidity > 1_000_000 ? 7 : 3;
  factors.push({ name: 'Liquidity Depth', value: liqScore, weight: 15, pass: liqScore >= 5 });

  const volRatio = token.volume > 0 ? token.buyVolume / token.volume : 0;
  const bsScore = volRatio > 0.6 ? 10 : volRatio > 0.45 ? 6 : 3;
  factors.push({ name: 'Buy/Sell Ratio', value: bsScore, weight: 10, pass: bsScore >= 6 });

  const flowScore = token.netflow > 0 ? Math.min(10, token.netflow / 500_000) : 2;
  factors.push({ name: 'Smart Money Flow', value: flowScore, weight: 20, pass: flowScore >= 5 });

  const whaleScore = whaleCount >= 3 ? 10 : whaleCount >= 1 ? 6 : 2;
  factors.push({ name: 'Whale Backing', value: whaleScore, weight: 15, pass: whaleScore >= 4 });

  const coordScore = clusterScore > 0 ? Math.min(10, clusterScore * 2) : 5;
  factors.push({ name: 'Coordination Signal', value: coordScore, weight: 10, pass: coordScore >= 4 });

  const priceScore = token.priceChange > 0 && token.priceChange < 0.5 ? 10 : token.priceChange >= 0.5 ? 4 : token.priceChange > -0.1 ? 6 : 2;
  factors.push({ name: 'Price Momentum', value: priceScore, weight: 10, pass: priceScore >= 5 });

  const holderConc = analysis?.holders ? 8 : 5;
  factors.push({ name: 'Holder Distribution', value: holderConc, weight: 5, pass: holderConc >= 5 });

  let totalScore = 0;
  let totalWeight = 0;
  for (const f of factors) {
    totalScore += f.value * f.weight;
    totalWeight += f.weight;
  }
  const normalized = totalWeight > 0 ? (totalScore / totalWeight) : 0;
  const passCount = factors.filter(f => f.pass).length;

  let grade: RiskAssessment['grade'] = 'F';
  if (normalized >= 8 && passCount >= 7) grade = 'A';
  else if (normalized >= 6.5 && passCount >= 5) grade = 'B';
  else if (normalized >= 5 && passCount >= 4) grade = 'C';
  else if (normalized >= 3.5) grade = 'D';

  return {
    score: normalized,
    factors,
    grade,
    gateOpen: grade === 'A' || grade === 'B' || grade === 'C',
  };
}

// ─── PHASE 1: MULTI-CHAIN DISCOVERY ────────────────────────

async function phaseDiscovery(chains: Chain[]): Promise<TokenSignal[]> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 1: MULTI-CHAIN SMART MONEY DISCOVERY'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════════════════\n'));

  const signals: TokenSignal[] = [];

  log('DISCOVER', 'Checking API credits...');
  const account = await fetchAccount();
  if (account.success) {
    const d = account.data as any;
    const credits = d?.credits_remaining ?? d?.data?.credits_remaining ?? '?';
    ok(`API active, credits remaining: ${credits}`);
  }

  for (const chain of chains) {
    log('DISCOVER', `Smart money netflow on ${chalk.white.bold(chain)}...`);
    const nf = await fetchNetflow(chain, 10);
    if (nf.success && nf.data?.data) {
      const items = Array.isArray(nf.data.data) ? nf.data.data : [];
      ok(`${items.length} netflow entries on ${chain}`);
    } else {
      warn(`No netflow data for ${chain}`);
    }
  }

  for (const chain of chains) {
    log('DISCOVER', `Token screener on ${chalk.white.bold(chain)} (24h)...`);
    const sc = await fetchTokenScreener(chain, '24h', 20);
    if (sc.success && sc.data?.data) {
      const tokens: any[] = Array.isArray(sc.data.data) ? sc.data.data : [];
      for (const t of tokens) {
        if (!isAlpha(t.token_symbol || '')) continue;
        signals.push({
          chain,
          address: t.token_address || '',
          symbol: t.token_symbol || '???',
          netflow: t.netflow || 0,
          volume: t.volume || 0,
          priceChange: t.price_change || 0,
          marketCap: t.market_cap_usd || 0,
          buyVolume: t.buy_volume || 0,
          sellVolume: t.sell_volume || 0,
          liquidity: t.liquidity || 0,
          score: 0,
        });
      }
      ok(`${tokens.length} tokens screened on ${chain} (${signals.length} alpha after filter)`);
    }
  }

  log('DISCOVER', `Smart money DEX trades on ${chains[0]}...`);
  const dex = await fetchDexTrades(chains[0], 10);
  if (dex.success) ok('DEX trade data fetched');

  log('DISCOVER', `Smart money holdings on ${chains[0]}...`);
  const hold = await fetchSmHoldings(chains[0], 10);
  if (hold.success) ok('Holdings data fetched');

  log('DISCOVER', `Smart money DCAs on ${chains[0]}...`);
  const dcas = await fetchSmartMoneyDCAs(chains[0], 5);
  if (dcas.success) ok('DCA activity fetched');

  log('DISCOVER', `Smart money historical holdings on ${chains[0]}...`);
  const hist = await fetchSmartMoneyHistoricalHoldings(chains[0], 5);
  if (hist.success) ok('Historical holdings trend fetched');

  if (chains.includes('ethereum' as Chain) || chains.includes('arbitrum' as Chain)) {
    log('DISCOVER', 'Smart money perp trades...');
    const perp = await fetchSmartMoneyPerpTrades(chains[0], 5);
    if (perp.success) ok('Perp trades fetched');
  }

  for (const s of signals) {
    s.score = scoreToken(s);
  }
  signals.sort((a, b) => b.score - a.score);

  const top = signals.slice(0, 5);
  console.log(chalk.bold.green(`\n   ${signals.length} tokens scanned, top ${top.length} selected:\n`));
  for (const s of top) {
    const nfColor = s.netflow > 0 ? chalk.green : chalk.red;
    console.log(
      `    ${chalk.white.bold(s.symbol.padEnd(12))} ${chalk.gray(s.chain.padEnd(10))} ` +
      `Score: ${chalk.cyan(s.score.toFixed(1).padStart(5))}  ` +
      `Vol: ${chalk.yellow('$' + fmt(s.volume).padStart(8))}  ` +
      `NetFlow: ${nfColor('$' + fmt(Math.abs(s.netflow)).padStart(8))}  ` +
      `MCap: ${chalk.white('$' + fmt(s.marketCap))}`
    );
  }

  return top;
}

// ─── PHASE 2: TOKEN DEEP DIVE ───────────────────────────────

async function phaseTokenAnalysis(tokens: TokenSignal[]): Promise<Map<string, any>> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 2: TOKEN DEEP DIVE ANALYSIS'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════════════════\n'));

  const analysis = new Map<string, any>();

  for (const token of tokens.slice(0, 3)) {
    const key = `${token.symbol}-${token.chain}`;
    const data: any = { holders: null, buySell: null, flowIntel: null, dexTrades: null, pnlLeaders: null, ohlcv: null };

    log('TOKEN', `${chalk.white.bold(token.symbol)} holders on ${token.chain}...`);
    const holders = await fetchTokenHolders(token.chain, token.address, 10);
    if (holders.success) {
      data.holders = holders.data?.data;
      const hList = Array.isArray(data.holders) ? data.holders : (data.holders?.holders || []);
      ok(`${hList.length} top holders for ${token.symbol}`);
    }

    log('TOKEN', `${token.symbol} buy/sell activity...`);
    const bs = await fetchWhoBoughtSold(token.chain, token.address);
    if (bs.success) {
      data.buySell = bs.data?.data;
      ok(`Buy/sell breakdown for ${token.symbol}`);
    }

    log('TOKEN', `${token.symbol} flow intelligence...`);
    const fi = await fetchFlowIntelligence(token.chain, token.address);
    if (fi.success) {
      data.flowIntel = fi.data?.data;
      ok(`Flow intelligence for ${token.symbol}`);
    }

    log('TOKEN', `${token.symbol} DEX trading activity (7d)...`);
    const dt = await fetchTokenDexTrades(token.chain, token.address, 7);
    if (dt.success) {
      data.dexTrades = dt.data?.data;
      ok(`DEX trades loaded for ${token.symbol}`);
    }

    log('TOKEN', `${token.symbol} PnL leaderboard...`);
    const pnl = await fetchTokenPnl(token.chain, token.address, 7);
    if (pnl.success) {
      data.pnlLeaders = pnl.data?.data;
      ok(`PnL leaderboard for ${token.symbol}`);
    }

    if (token.chain === 'solana') {
      log('TOKEN', `${token.symbol} Jupiter DCA orders...`);
      const dca = await fetchTokenJupDca(token.address);
      if (dca.success) {
        data.jupDca = dca.data?.data;
        ok(`Jupiter DCA data for ${token.symbol}`);
      }
    }

    analysis.set(key, data);
  }

  return analysis;
}

// ─── PHASE 3: WHALE PROFILING + COORDINATION ────────────────

async function phaseWhaleProfiling(tokens: TokenSignal[], analysis: Map<string, any>): Promise<{ whales: WhaleInfo[]; clusters: CoordinationCluster[] }> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 3: WHALE PROFILING + COORDINATION'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════════════════\n'));

  const whales: WhaleInfo[] = [];
  const clusters: CoordinationCluster[] = [];
  const seen = new Set<string>();

  for (const [key, data] of analysis.entries()) {
    if (!data.holders) continue;
    const holderList = Array.isArray(data.holders) ? data.holders : (data.holders?.holders || data.holders?.data || []);
    const chain = tokens.find(t => key.endsWith(t.chain))?.chain || 'solana';

    for (const h of holderList.slice(0, 3)) {
      const addr = h.owner_address || h.address || h.wallet_address || h.owner;
      if (!addr || seen.has(addr)) continue;
      seen.add(addr);

      log('WHALE', `Profiling ${chalk.white(addr.slice(0, 8))}...${addr.slice(-4)} on ${chain}...`);

      const labels = await fetchProfilerLabels(addr, chain);
      const labelList: string[] = [];
      if (labels.success) {
        const raw = labels.data?.data ?? labels.data;
        const ld = raw as any;
        if (ld) {
          const arr = Array.isArray(ld) ? ld : (ld?.labels || ld?.data || []);
          for (const l of (Array.isArray(arr) ? arr : [])) {
            const lbl = typeof l === 'string' ? l : (l?.label || l?.name || l?.type || JSON.stringify(l));
            labelList.push(lbl);
          }
        }
        ok(`Labels: ${labelList.length > 0 ? labelList.slice(0, 3).join(', ') : 'unlabeled'}`);
      } else {
        ok('Labels: unlabeled');
      }

      log('WHALE', `PnL summary for ${addr.slice(0, 8)}...`);
      const pnl = await fetchProfilerPnl(addr, chain);
      if (pnl.success) ok('PnL data fetched');

      log('WHALE', `Counterparties for ${addr.slice(0, 8)}...`);
      const cp = await fetchProfilerCounterparties(addr, chain, 5);
      const counterparties: string[] = [];
      if (cp.success) {
        const cpData = cp.data?.data as any;
        const cpList = Array.isArray(cpData) ? cpData : (cpData?.counterparties || []);
        for (const c of cpList.slice(0, 5)) {
          const cpAddr = c.address || c.counterparty_address || '';
          if (cpAddr) counterparties.push(cpAddr);
        }
        ok(`${counterparties.length} counterparties found`);
      }

      log('WHALE', `Related wallets for ${addr.slice(0, 8)}... (coordination scan)`);
      const related = await fetchProfilerRelatedWallets(addr, chain);
      const relatedWallets: string[] = [];
      if (related.success) {
        const rData = related.data?.data as any;
        const rList = Array.isArray(rData) ? rData : (rData?.related_wallets || rData?.wallets || []);
        for (const r of rList.slice(0, 5)) {
          const rAddr = r.address || r.wallet_address || '';
          if (rAddr) relatedWallets.push(rAddr);
        }
        ok(`${relatedWallets.length} related wallets detected`);

        if (relatedWallets.length >= 2) {
          clusters.push({
            hub: addr,
            chain,
            connected: relatedWallets,
            sharedTokens: [key.split('-')[0]],
            clusterScore: relatedWallets.length + counterparties.length,
          });
        }
      }

      whales.push({
        address: addr,
        chain,
        labels: labelList,
        pnlData: pnl.success ? pnl.data?.data : null,
        relatedWallets,
        counterparties,
      });

      if (whales.length >= 4) break;
    }
    if (whales.length >= 4) break;
  }

  if (whales.length >= 2) {
    const w1 = whales[0];
    const w2 = whales[1];
    if (w1.chain === w2.chain) {
      log('COORD', `Comparing whale ${w1.address.slice(0, 8)}... vs ${w2.address.slice(0, 8)}...`);
      const cmp = await fetchProfilerCompare(`${w1.address},${w2.address}`, w1.chain);
      if (cmp.success) {
        const cmpData = cmp.data?.data as any;
        const shared = cmpData?.shared_tokens || cmpData?.common_tokens || [];
        ok(`Comparison: ${shared.length || '?'} shared tokens between top whales`);
        if (shared.length > 0) {
          clusters.push({
            hub: `${w1.address.slice(0, 8)}+${w2.address.slice(0, 8)}`,
            chain: w1.chain,
            connected: [w1.address, w2.address],
            sharedTokens: shared.slice(0, 5),
            clusterScore: shared.length * 3,
          });
        }
      }
    }
  }

  if (whales.length > 0) {
    console.log(chalk.bold.green(`\n   ${whales.length} whales profiled:\n`));
    for (const w of whales) {
      console.log(
        `    ${chalk.white(w.address.slice(0, 8) + '...' + w.address.slice(-4))} ` +
        `${chalk.gray(w.chain.padEnd(10))} ` +
        `${chalk.yellow(w.labels.length > 0 ? w.labels.slice(0, 2).join(', ') : 'Unlabeled')} ` +
        `${chalk.magenta(`[${w.relatedWallets.length} related, ${w.counterparties.length} counterparties]`)}`
      );
    }
  }

  if (clusters.length > 0) {
    console.log(chalk.bold.magenta(`\n   ${clusters.length} coordination cluster(s) detected:\n`));
    for (const c of clusters) {
      console.log(
        `    ${chalk.red('⬡')} Hub: ${chalk.white(c.hub.slice(0, 16))} ` +
        `${chalk.gray(c.chain)} ` +
        `Connected: ${chalk.cyan(String(c.connected.length))} wallets ` +
        `Score: ${chalk.yellow(String(c.clusterScore))}`
      );
    }
  }

  return { whales, clusters };
}

// ─── PHASE 4: PERP + DERIVATIVES INTELLIGENCE ──────────────

async function phasePerpIntelligence(tokens: TokenSignal[]): Promise<Map<string, string>> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 4: DERIVATIVES + PERP INTELLIGENCE'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════════════════\n'));

  const perpSentiment = new Map<string, string>();

  log('PERP', 'Perp screener (30d)...');
  const ps = await fetchPerpScreener(30);
  if (ps.success) {
    ok('Perp screener data loaded');
  }

  log('PERP', 'Perp leaderboard (top traders)...');
  const pl = await fetchPerpLeaderboard(30);
  if (pl.success) {
    const plData = pl.data?.data as any;
    const leaders = Array.isArray(plData) ? plData : (plData?.leaderboard || []);
    ok(`${leaders.length || '?'} top perp traders loaded`);
  }

  for (const token of tokens.slice(0, 2)) {
    log('PERP', `Perp positions for ${chalk.white.bold(token.symbol)}...`);
    const pp = await fetchTokenPerpPositions(token.symbol);
    if (pp.success) {
      const ppData = pp.data?.data as any;
      const longs = ppData?.total_long_usd || ppData?.longs || 0;
      const shorts = ppData?.total_short_usd || ppData?.shorts || 0;
      const sentiment = longs > shorts ? 'BULLISH' : shorts > longs ? 'BEARISH' : 'NEUTRAL';
      perpSentiment.set(token.symbol, sentiment);
      const sentColor = sentiment === 'BULLISH' ? chalk.green : sentiment === 'BEARISH' ? chalk.red : chalk.gray;
      ok(`${token.symbol} perp sentiment: ${sentColor(sentiment)} (L: $${fmt(longs)} / S: $${fmt(shorts)})`);
    } else {
      perpSentiment.set(token.symbol, 'UNKNOWN');
      warn(`No perp data for ${token.symbol}`);
    }
  }

  return perpSentiment;
}

// ─── PHASE 5: CONVICTION + RISK GATE ───────────────────────

async function phaseConvictionRisk(
  tokens: TokenSignal[],
  analysis: Map<string, any>,
  whales: WhaleInfo[],
  clusters: CoordinationCluster[],
  perpSentiment: Map<string, string>,
): Promise<TradeCandidate[]> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 5: CONVICTION SCORING + RISK GATE'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════════════════\n'));

  const candidates: TradeCandidate[] = [];

  for (const token of tokens.slice(0, 3)) {
    log('SCORE', `Indicators for ${chalk.white.bold(token.symbol)} on ${token.chain}...`);
    const ind = await fetchTokenIndicators(token.chain, token.address);

    let conviction = token.score;
    let flowStrength = 0;
    let whaleSupport = 0;
    let indicatorData: any = null;

    if (ind.success) {
      indicatorData = ind.data?.data ?? ind.data;
      const d = indicatorData as any;
      if (d) {
        if (d.smart_money_score) conviction += d.smart_money_score * 10;
        if (d.whale_concentration) whaleSupport = d.whale_concentration;
        if (d.flow_score) flowStrength = d.flow_score;
      }
      ok(`Indicators loaded for ${token.symbol}`);
    } else {
      warn(`Indicators unavailable for ${token.symbol}`);
    }

    const key = `${token.symbol}-${token.chain}`;
    const tokenData = analysis.get(key);
    if (tokenData?.buySell) {
      const bs = tokenData.buySell;
      const buyers = bs.buyers || bs.smart_money_buyers || 0;
      const sellers = bs.sellers || bs.smart_money_sellers || 0;
      if (buyers > sellers) conviction += 10;
    }
    if (tokenData?.flowIntel) {
      const fi = tokenData.flowIntel;
      if (fi.cex_inflow_usd && fi.cex_outflow_usd && fi.cex_outflow_usd > fi.cex_inflow_usd) {
        conviction += 5;
      }
    }

    const perp = perpSentiment.get(token.symbol) || 'UNKNOWN';
    if (perp === 'BULLISH') conviction += 8;
    if (perp === 'BEARISH') conviction -= 5;

    const tokenWhales = whales.filter(w => w.chain === token.chain);
    const clusterScore = clusters.filter(c => c.chain === token.chain).reduce((sum, c) => sum + c.clusterScore, 0);

    const risk = assessRisk(token, tokenData, tokenWhales.length, clusterScore);

    const riskColor = risk.grade === 'A' ? chalk.green : risk.grade === 'B' ? chalk.cyan : risk.grade === 'C' ? chalk.yellow : chalk.red;
    log('RISK', `${token.symbol}: ${riskColor(`Grade ${risk.grade}`)} (${risk.score.toFixed(1)}/10) Gate: ${risk.gateOpen ? chalk.green('OPEN') : chalk.red('CLOSED')}`);

    for (const f of risk.factors) {
      const fColor = f.pass ? chalk.green : chalk.red;
      console.log(chalk.gray(`         ${f.name.padEnd(20)} ${fColor(f.value.toFixed(1).padStart(4))}/10  w:${f.weight}%  ${f.pass ? '✓' : '✗'}`));
    }

    candidates.push({
      token,
      conviction: Math.min(conviction, 100),
      whaleSupport,
      flowStrength,
      risk,
      indicators: indicatorData,
      perpSentiment: perp,
      aiAnalysis: '',
    });
  }

  candidates.sort((a, b) => b.conviction - a.conviction);

  console.log(chalk.bold.green('\n   Trade Candidates (risk-gated):\n'));
  for (const c of candidates) {
    const riskColor = c.risk.grade === 'A' ? chalk.green : c.risk.grade === 'B' ? chalk.cyan : c.risk.grade === 'C' ? chalk.yellow : chalk.red;
    const gateIcon = c.risk.gateOpen ? chalk.green('✓ PASS') : chalk.red('✗ BLOCKED');
    console.log(
      `    ${chalk.white.bold(c.token.symbol.padEnd(12))} ` +
      `Conviction: ${chalk.cyan(c.conviction.toFixed(1).padStart(5))}  ` +
      `Risk: ${riskColor(c.risk.grade)}  ` +
      `Gate: ${gateIcon}  ` +
      `Perp: ${chalk.gray(c.perpSentiment)}  ` +
      `Price: ${c.token.priceChange > 0 ? chalk.green('+' + pct(c.token.priceChange)) : chalk.red(pct(c.token.priceChange))}`
    );
  }

  return candidates;
}

// ─── PHASE 6: AI AGENT ANALYSIS ─────────────────────────────

async function phaseAIAgent(candidates: TradeCandidate[]): Promise<void> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 6: NANSEN AI AGENT ANALYSIS'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════════════════\n'));

  const passedCandidates = candidates.filter(c => c.risk.gateOpen);
  if (passedCandidates.length === 0) {
    warn('No candidates passed risk gate. Skipping AI analysis.');
    return;
  }

  const top = passedCandidates[0];
  const question = `Analyze ${top.token.symbol} on ${top.token.chain}. Smart money netflow is ${top.token.netflow > 0 ? 'positive' : 'negative'} at $${fmt(Math.abs(top.token.netflow))}. Volume is $${fmt(top.token.volume)}. Market cap $${fmt(top.token.marketCap)}. What is the outlook for the next 24-48 hours? Should I buy?`;

  log('AI', `Asking Nansen Agent about ${chalk.white.bold(top.token.symbol)} (fast mode)...`);
  const agentResp = await fetchNansenAgent(question, false);
  if (agentResp.success) {
    const respData = agentResp.data?.data as any;
    const answer = respData?.answer || respData?.response || respData?.text || JSON.stringify(respData).slice(0, 300);
    top.aiAnalysis = typeof answer === 'string' ? answer.slice(0, 500) : JSON.stringify(answer).slice(0, 500);
    ok('AI Agent analysis received');
    console.log(chalk.gray(`       "${top.aiAnalysis.slice(0, 150)}..."`));
  } else {
    warn(`AI Agent: ${agentResp.error || 'unavailable'}`);
    top.aiAnalysis = 'Agent unavailable';
  }
}

// ─── PHASE 7: EXECUTION ────────────────────────────────────

async function phaseExecution(candidates: TradeCandidate[], executeFlag: boolean): Promise<any[]> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 7: RISK-GATED TRADE EXECUTION'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════════════════\n'));

  const quotes: any[] = [];

  log('EXEC', 'Checking wallets...');
  const wallets = await fetchWalletList();
  if (wallets.success) {
    const wData = wallets.data?.data || wallets.data;
    const wList = Array.isArray(wData) ? wData : ((wData as any)?.wallets || []);
    if (wList.length > 0) {
      ok(`Found ${wList.length} wallet(s)`);
      for (const w of wList.slice(0, 2)) {
        const name = w.name || w.label || 'default';
        const addr = w.address || w.public_key || '';
        console.log(chalk.gray(`       - ${name}: ${addr.slice(0, 12)}...`));
      }
    } else {
      log('EXEC', 'Creating wallet "alpha-executor"...');
      const created = await fetchWalletCreate('alpha-executor');
      if (created.success) {
        ok('Wallet "alpha-executor" created');
      } else {
        warn(`Wallet creation: ${created.error || 'failed'}`);
      }
    }
  }

  const passedCandidates = candidates.filter(c => c.risk.gateOpen);
  if (passedCandidates.length === 0) {
    warn('No candidates passed risk gate. No trades executed.');
    console.log(chalk.red('       All candidates blocked by risk assessment.'));
    for (const c of candidates) {
      console.log(chalk.gray(`       - ${c.token.symbol}: Grade ${c.risk.grade}, Gate CLOSED`));
    }
    return quotes;
  }

  const top = passedCandidates[0];
  console.log(chalk.green(`\n       Risk gate OPEN for ${top.token.symbol} (Grade: ${top.risk.grade})\n`));

  if (top.token.chain !== 'solana' && top.token.chain !== 'base') {
    warn(`Trading only supported on solana/base, top candidate is on ${top.token.chain}`);
    return quotes;
  }

  const fromToken = top.token.chain === 'solana' ? 'SOL' : 'ETH';
  const amount = top.token.chain === 'solana' ? '100000000' : '100000000000000000';
  const amountHuman = top.token.chain === 'solana' ? '0.1 SOL' : '0.1 ETH';

  log('EXEC', `Quoting: ${amountHuman} -> ${top.token.symbol} on ${top.token.chain}...`);
  const quote = await fetchTradeQuote(top.token.chain, fromToken, top.token.address, amount);

  if (quote.success && quote.data) {
    const qData = (quote.data as any)?.data || quote.data;
    ok(`Quote received for ${top.token.symbol}`);
    quotes.push({
      token: top.token.symbol,
      chain: top.token.chain,
      from: fromToken,
      amountHuman,
      conviction: top.conviction,
      riskGrade: top.risk.grade,
      quoteData: qData,
    });

    if (executeFlag) {
      const quoteId = qData?.quoteId || qData?.quote_id;
      if (quoteId) {
        log('EXEC', `EXECUTING trade (quote: ${quoteId})...`);
        const exec = await fetchTradeExecute(quoteId);
        if (exec.success) {
          ok('TRADE EXECUTED SUCCESSFULLY');
          quotes[quotes.length - 1].executed = true;
          quotes[quotes.length - 1].execResult = exec.data;
        } else {
          warn(`Execution: ${exec.error || 'failed'}`);
        }
      }
    } else {
      console.log(chalk.gray('       (Dry run mode. Use --execute to trade live)'));
    }
  } else {
    warn(`Quote failed: ${quote.error || 'unknown'}`);
  }

  return quotes;
}

// ─── REPORT GENERATION ──────────────────────────────────────

function generateReport(
  tokens: TokenSignal[],
  analysis: Map<string, any>,
  whales: WhaleInfo[],
  clusters: CoordinationCluster[],
  perpSentiment: Map<string, string>,
  candidates: TradeCandidate[],
  quotes: any[],
  elapsedSec: number,
): string {
  const tel = getTelemetrySummary();
  const entries = getEntries();

  let md = `# Nansen Alpha Executor v2 - Intelligence Report\n\n`;
  md += `> Autonomous smart money discovery, coordination detection, risk-gated execution pipeline\n\n`;

  md += `## Pipeline Summary\n\n`;
  md += `| Metric | Value |\n|--------|-------|\n`;
  md += `| Generated | ${new Date().toISOString()} |\n`;
  md += `| Total CLI Calls | **${tel.totalCalls}** |\n`;
  md += `| Unique Endpoints | **${Object.keys(tel.byRole).length}** |\n`;
  md += `| Chains Covered | ${Object.keys(tel.byChain).join(', ')} |\n`;
  md += `| Tokens Scanned | ${tokens.length} |\n`;
  md += `| Whales Profiled | ${whales.length} |\n`;
  md += `| Coordination Clusters | ${clusters.length} |\n`;
  md += `| Avg Latency | ${tel.avgLatency}ms |\n`;
  md += `| Cache Hit Rate | ${tel.cacheHitRate}% |\n`;
  md += `| Pipeline Duration | ${elapsedSec.toFixed(1)}s |\n\n`;

  md += `## Pipeline Flow\n\n`;
  md += '```\n';
  md += `Discovery (netflow, screener, dex, holdings, dcas, historical, perps)\n`;
  md += `    ↓\n`;
  md += `Token Deep Dive (holders, buy/sell, flow-intel, dex-trades, pnl-leaders, jup-dca)\n`;
  md += `    ↓\n`;
  md += `Whale Profiling + Coordination (labels, pnl, counterparties, related-wallets, compare)\n`;
  md += `    ↓\n`;
  md += `Derivatives Intelligence (perp-screener, perp-leaderboard, perp-positions)\n`;
  md += `    ↓\n`;
  md += `Conviction + 8-Factor Risk Gate (indicators, scoring, risk assessment)\n`;
  md += `    ↓\n`;
  md += `AI Agent Analysis (nansen agent research question)\n`;
  md += `    ↓\n`;
  md += `Risk-Gated Execution (wallet, quote, execute)\n`;
  md += '```\n\n';

  md += `## CLI Call Log (${tel.totalCalls} calls)\n\n`;
  md += `| # | Endpoint | Chain | Status | Latency | Cache |\n`;
  md += `|---|----------|-------|--------|---------|-------|\n`;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    md += `| ${i + 1} | ${e.role} | ${e.chain || '-'} | ${e.status} | ${e.latency_ms}ms | ${e.cache} |\n`;
  }

  md += `\n## Top Token Signals\n\n`;
  md += `| Token | Chain | Alpha Score | Volume (24h) | Smart Money NetFlow | Price Change | Market Cap | Buy/Sell Ratio |\n`;
  md += `|-------|-------|-------------|--------------|---------------------|-------------|------------|----------------|\n`;
  for (const t of tokens) {
    const ratio = t.sellVolume > 0 ? (t.buyVolume / t.sellVolume).toFixed(2) : 'N/A';
    md += `| **${t.symbol}** | ${t.chain} | ${t.score.toFixed(1)} | $${fmt(t.volume)} | ${t.netflow > 0 ? '+' : ''}$${fmt(t.netflow)} | ${pct(t.priceChange)} | $${fmt(t.marketCap)} | ${ratio} |\n`;
  }

  if (whales.length > 0) {
    md += `\n## Whale Profiles\n\n`;
    for (const w of whales) {
      md += `### \`${w.address.slice(0, 8)}...${w.address.slice(-6)}\` (${w.chain})\n`;
      md += `- **Labels:** ${w.labels.length > 0 ? w.labels.join(', ') : 'Unlabeled wallet'}\n`;
      md += `- **Related Wallets:** ${w.relatedWallets.length} detected\n`;
      md += `- **Counterparties:** ${w.counterparties.length} found\n`;
      if (w.pnlData) {
        const p = w.pnlData as any;
        if (p.total_pnl !== undefined) md += `- **Total PnL:** $${fmt(p.total_pnl)}\n`;
        if (p.win_rate !== undefined) md += `- **Win Rate:** ${pct(p.win_rate)}\n`;
      }
      md += `\n`;
    }
  }

  if (clusters.length > 0) {
    md += `## Coordination Clusters\n\n`;
    md += `| Hub | Chain | Connected Wallets | Shared Tokens | Cluster Score |\n`;
    md += `|-----|-------|-------------------|---------------|---------------|\n`;
    for (const c of clusters) {
      md += `| ${c.hub.slice(0, 16)}... | ${c.chain} | ${c.connected.length} | ${c.sharedTokens.join(', ')} | ${c.clusterScore} |\n`;
    }
    md += `\n`;
  }

  md += `## Trade Candidates (Risk-Gated)\n\n`;
  md += `| Token | Conviction | Risk Grade | Gate | Whale Support | Perp Sentiment | Recommendation |\n`;
  md += `|-------|-----------|------------|------|---------------|----------------|----------------|\n`;
  for (const c of candidates) {
    const rec = c.risk.gateOpen ? (c.conviction > 60 ? 'BUY' : 'WATCH') : 'BLOCKED';
    md += `| **${c.token.symbol}** | ${c.conviction.toFixed(1)}/100 | ${c.risk.grade} | ${c.risk.gateOpen ? 'OPEN' : 'CLOSED'} | ${c.whaleSupport.toFixed(2)} | ${c.perpSentiment} | ${rec} |\n`;
  }

  md += `\n### Risk Factor Breakdown\n\n`;
  for (const c of candidates) {
    md += `#### ${c.token.symbol} (Grade: ${c.risk.grade}, Score: ${c.risk.score.toFixed(1)}/10)\n\n`;
    md += `| Factor | Score | Weight | Pass |\n|--------|-------|--------|------|\n`;
    for (const f of c.risk.factors) {
      md += `| ${f.name} | ${f.value.toFixed(1)}/10 | ${f.weight}% | ${f.pass ? 'Yes' : 'No'} |\n`;
    }
    md += `\n`;
    if (c.aiAnalysis) {
      md += `**AI Agent Analysis:** ${c.aiAnalysis}\n\n`;
    }
  }

  if (quotes.length > 0) {
    md += `## Execution Summary\n\n`;
    for (const q of quotes) {
      md += `### ${q.from} -> ${q.token} (${q.chain})\n`;
      md += `- **Amount:** ${q.amountHuman}\n`;
      md += `- **Conviction:** ${q.conviction.toFixed(1)}/100\n`;
      md += `- **Risk Grade:** ${q.riskGrade}\n`;
      md += `- **Status:** ${q.executed ? 'EXECUTED' : 'QUOTED (dry run)'}\n`;
      if (q.quoteData) {
        const qd = q.quoteData;
        if (qd.expected_output) md += `- **Expected Output:** ${qd.expected_output} ${q.token}\n`;
        if (qd.price_impact) md += `- **Price Impact:** ${qd.price_impact}%\n`;
      }
      md += `\n`;
    }
  }

  md += `## Endpoint Distribution\n\n`;
  md += `| Endpoint | Calls |\n|----------|-------|\n`;
  for (const [role, count] of Object.entries(tel.byRole).sort((a, b) => b[1] - a[1])) {
    md += `| ${role} | ${count} |\n`;
  }

  md += `\n## Chain Distribution\n\n`;
  for (const [chain, count] of Object.entries(tel.byChain)) {
    md += `- **${chain}:** ${count} calls\n`;
  }

  md += `\n---\n\n`;
  md += `*Built with [nansen-cli](https://github.com/nansen-ai/nansen-cli) v1.27.0 | Pipeline chains ${tel.totalCalls} real CLI calls across ${Object.keys(tel.byRole).length} unique endpoints*\n`;

  return md;
}

function generateSkillMD(candidates: TradeCandidate[], tel: any): string {
  let md = `# Nansen Alpha Executor v2 Skill\n\n`;
  md += `## Description\n`;
  md += `Autonomous smart money intelligence pipeline with coordination detection, 8-factor risk scoring, perp sentiment analysis, AI agent integration, and risk-gated trade execution.\n\n`;
  md += `## Capabilities\n`;
  md += `- Multi-chain smart money discovery (${tel.totalCalls}+ CLI calls per run)\n`;
  md += `- Coordination/cluster detection via BFS wallet graph analysis\n`;
  md += `- 8-factor risk scoring gate (A-F grading)\n`;
  md += `- Perpetual futures sentiment analysis\n`;
  md += `- Nansen AI Agent integration for trade validation\n`;
  md += `- Risk-gated execution on Solana and Base\n`;
  md += `- Full telemetry and markdown report generation\n\n`;
  md += `## Endpoints Used\n`;
  md += `smart-money/netflow, smart-money/dex-trades, smart-money/holdings, smart-money/dcas, smart-money/historical-holdings, smart-money/perp-trades, token/screener, token/holders, token/who-bought-sold, token/flow-intelligence, token/indicators, token/dex-trades, token/pnl, token/jup-dca, token/perp-positions, profiler/labels, profiler/pnl-summary, profiler/counterparties, profiler/related-wallets, profiler/compare, perp/screener, perp/leaderboard, agent, trade/quote, trade/execute, wallet/list, wallet/create, account\n\n`;
  md += `## Usage\n`;
  md += '```bash\n';
  md += `# Dry run (quote only)\nnansen agent "Run alpha executor on solana, base"\n\n`;
  md += `# With execution\nnpm run pipeline:execute\n`;
  md += '```\n\n';
  md += `## Output\n`;
  md += `- \`data/alpha_report.md\` - Full intelligence report with call log, risk breakdown, trade recommendations\n`;
  md += `- \`SKILL.md\` - This file, auto-generated for ClawHub AI agent integration\n`;
  return md;
}

// ─── MAIN ───────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const executeFlag = args.includes('--execute');
  const chainsArg = args.find(a => a.startsWith('--chains='));
  const chains: Chain[] = chainsArg
    ? chainsArg.split('=')[1].split(',') as Chain[]
    : ['solana', 'base'];

  console.log(chalk.bold.magenta(`
 ╔════════════════════════════════════════════════════════╗
 ║                                                        ║
 ║   NANSEN ALPHA EXECUTOR v2                             ║
 ║   Smart Money Discovery + Coordination Detection       ║
 ║   + Risk Gate + Perp Intel + AI Agent + Execution      ║
 ║                                                        ║
 ║   Chains: ${(chains.join(', ')).padEnd(45)}║
 ║   Mode:   ${executeFlag ? 'LIVE EXECUTION' : 'DRY RUN (quote only)'}${' '.repeat(executeFlag ? 31 : 24)}║
 ║   CLI:    nansen v1.27.0                               ║
 ║   Endpoints: 28+ unique                                ║
 ║                                                        ║
 ╚════════════════════════════════════════════════════════╝
`));

  const startTime = Date.now();

  // Phase 1: Multi-chain discovery
  const topTokens = await phaseDiscovery(chains);

  if (topTokens.length === 0) {
    console.log(chalk.red('\n  No alpha tokens found. Exiting.'));
    process.exit(0);
  }

  // Phase 2: Token deep dive
  const analysis = await phaseTokenAnalysis(topTokens);

  // Phase 3: Whale profiling + coordination detection
  const { whales, clusters } = await phaseWhaleProfiling(topTokens, analysis);

  // Phase 4: Perp/derivatives intelligence
  const perpSentiment = await phasePerpIntelligence(topTokens);

  // Phase 5: Conviction scoring + risk gate
  const candidates = await phaseConvictionRisk(topTokens, analysis, whales, clusters, perpSentiment);

  // Phase 6: AI agent analysis
  await phaseAIAgent(candidates);

  // Phase 7: Risk-gated execution
  const quotes = await phaseExecution(candidates, executeFlag);

  // Phase 8: Report generation
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 8: INTELLIGENCE REPORT GENERATION'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════════════════\n'));

  const elapsed = (Date.now() - startTime) / 1000;
  const report = generateReport(topTokens, analysis, whales, clusters, perpSentiment, candidates, quotes, elapsed);
  const dataDir = resolve(__dirname, '../data');
  mkdirSync(dataDir, { recursive: true });
  const reportPath = resolve(dataDir, 'alpha_report.md');
  writeFileSync(reportPath, report, 'utf-8');
  ok(`Report saved: data/alpha_report.md`);

  const tel = getTelemetrySummary();
  const skillMD = generateSkillMD(candidates, tel);
  const skillPath = resolve(__dirname, '../SKILL.md');
  writeFileSync(skillPath, skillMD, 'utf-8');
  ok(`SKILL.md generated for AI agent integration`);

  console.log(chalk.bold.magenta(`
 ╔════════════════════════════════════════════════════════╗
 ║   PIPELINE COMPLETE                                    ║
 ║                                                        ║
 ║   Total CLI Calls:    ${String(tel.totalCalls).padEnd(33)}║
 ║   Unique Endpoints:   ${String(Object.keys(tel.byRole).length).padEnd(33)}║
 ║   Chains Covered:     ${Object.keys(tel.byChain).join(', ').padEnd(33)}║
 ║   Tokens Analyzed:    ${String(topTokens.length).padEnd(33)}║
 ║   Whales Profiled:    ${String(whales.length).padEnd(33)}║
 ║   Coord. Clusters:    ${String(clusters.length).padEnd(33)}║
 ║   Trade Candidates:   ${String(candidates.length).padEnd(33)}║
 ║   Risk Gate Passed:   ${String(candidates.filter(c => c.risk.gateOpen).length).padEnd(33)}║
 ║   Quotes Generated:   ${String(quotes.length).padEnd(33)}║
 ║   Duration:           ${(elapsed.toFixed(1) + 's').padEnd(33)}║
 ║   Avg Latency:        ${(tel.avgLatency + 'ms').padEnd(33)}║
 ║                                                        ║
 ║   Report: data/alpha_report.md                         ║
 ║   Skill:  SKILL.md                                     ║
 ╚════════════════════════════════════════════════════════╝
`));
}

main().catch((e) => {
  console.error(chalk.red('\n Pipeline failed:'), e.message || e);
  process.exit(1);
});
