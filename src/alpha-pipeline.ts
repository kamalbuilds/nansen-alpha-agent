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
}

interface TradeCandidate {
  token: TokenSignal;
  conviction: number;
  whaleSupport: number;
  flowStrength: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  indicators: any;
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

// ─── PHASE 1: DISCOVERY ───────────────────────────────────

async function phaseDiscovery(chains: Chain[]): Promise<TokenSignal[]> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 1: SMART MONEY DISCOVERY'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════\n'));

  const signals: TokenSignal[] = [];

  log('DISCOVERY', 'Checking API credits...');
  const account = await fetchAccount();
  if (account.success) {
    const d = account.data as any;
    ok(`API active, plan: ${d?.plan || d?.data?.plan || 'free'}`);
  }

  for (const chain of chains) {
    log('DISCOVERY', `Smart money netflow on ${chain}...`);
    const nf = await fetchNetflow(chain, 5);
    if (nf.success && nf.data?.data) {
      const items = Array.isArray(nf.data.data) ? nf.data.data : [];
      ok(`${items.length} netflow entries on ${chain}`);
    } else {
      warn(`No netflow data for ${chain}: ${nf.error || ''}`);
    }
  }

  for (const chain of chains) {
    log('DISCOVERY', `Token screener on ${chain} (24h)...`);
    const sc = await fetchTokenScreener(chain, '24h', 15);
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

  log('DISCOVERY', `Smart money DEX trades on ${chains[0]}...`);
  const dex = await fetchDexTrades(chains[0], 5);
  if (dex.success) ok('DEX trade data fetched');

  log('DISCOVERY', `Smart money holdings on ${chains[0]}...`);
  const hold = await fetchSmHoldings(chains[0], 5);
  if (hold.success) ok('Holdings data fetched');

  for (const s of signals) {
    s.score = scoreToken(s);
  }
  signals.sort((a, b) => b.score - a.score);

  const top = signals.slice(0, 4);
  console.log(chalk.bold.green(`\n   ${signals.length} tokens scanned, top ${top.length} selected:\n`));
  for (const s of top) {
    const nfColor = s.netflow > 0 ? chalk.green : chalk.red;
    console.log(
      `    ${chalk.white.bold(s.symbol.padEnd(10))} ${chalk.gray(s.chain.padEnd(8))} ` +
      `Score: ${chalk.cyan(s.score.toFixed(1).padStart(5))}  ` +
      `Vol: ${chalk.yellow('$' + fmt(s.volume).padStart(8))}  ` +
      `NetFlow: ${nfColor('$' + fmt(Math.abs(s.netflow)).padStart(8))}  ` +
      `MCap: ${chalk.white('$' + fmt(s.marketCap))}`
    );
  }

  return top;
}

// ─── PHASE 2: TOKEN DEEP DIVE ─────────────────────────────

async function phaseTokenAnalysis(tokens: TokenSignal[]): Promise<Map<string, any>> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 2: TOKEN DEEP DIVE'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════\n'));

  const analysis = new Map<string, any>();

  for (const token of tokens.slice(0, 3)) {
    const key = `${token.symbol}-${token.chain}`;
    const data: any = { holders: null, buySell: null, flowIntel: null };

    log('TOKEN', `${token.symbol} holders on ${token.chain}...`);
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

    analysis.set(key, data);
  }

  return analysis;
}

// ─── PHASE 3: WHALE PROFILING ─────────────────────────────

async function phaseWhaleProfiling(tokens: TokenSignal[], analysis: Map<string, any>): Promise<WhaleInfo[]> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 3: WHALE PROFILING'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════\n'));

  const whales: WhaleInfo[] = [];
  const seen = new Set<string>();

  for (const [key, data] of analysis.entries()) {
    if (!data.holders) continue;
    const holderList = Array.isArray(data.holders) ? data.holders : (data.holders?.holders || data.holders?.data || []);
    const chain = tokens.find(t => key.endsWith(t.chain))?.chain || 'solana';

    for (const h of holderList.slice(0, 3)) {
      const addr = h.owner_address || h.address || h.wallet_address || h.owner;
      if (!addr || seen.has(addr)) continue;
      seen.add(addr);

      log('WHALE', `Labels for ${addr.slice(0, 8)}...${addr.slice(-4)} on ${chain}...`);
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

      log('WHALE', `PnL for ${addr.slice(0, 8)}...${addr.slice(-4)}...`);
      const pnl = await fetchProfilerPnl(addr, chain);
      if (pnl.success) ok('PnL data fetched');

      whales.push({ address: addr, chain, labels: labelList, pnlData: pnl.success ? pnl.data?.data : null });
      if (whales.length >= 3) break;
    }
    if (whales.length >= 3) break;
  }

  if (whales.length > 0) {
    console.log(chalk.bold.green(`\n   ${whales.length} whales profiled:\n`));
    for (const w of whales) {
      console.log(
        `    ${chalk.white(w.address.slice(0, 8) + '...' + w.address.slice(-4))} ` +
        `${chalk.gray(w.chain.padEnd(8))} ` +
        `${chalk.yellow(w.labels.length > 0 ? w.labels.slice(0, 2).join(', ') : 'Unlabeled')}`
      );
    }
  } else {
    warn('No whale addresses extracted from holders data');
  }

  return whales;
}

// ─── PHASE 4: CONVICTION SCORING ──────────────────────────

async function phaseConviction(tokens: TokenSignal[], analysis: Map<string, any>): Promise<TradeCandidate[]> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 4: CONVICTION SCORING'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════\n'));

  const candidates: TradeCandidate[] = [];

  for (const token of tokens.slice(0, 2)) {
    log('SCORE', `Indicators for ${token.symbol} on ${token.chain}...`);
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

    let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'MEDIUM';
    if (token.marketCap > 1_000_000_000) riskLevel = 'LOW';
    if (token.marketCap < 50_000_000) riskLevel = 'HIGH';

    candidates.push({
      token,
      conviction: Math.min(conviction, 100),
      whaleSupport,
      flowStrength,
      riskLevel,
      indicators: indicatorData,
    });
  }

  candidates.sort((a, b) => b.conviction - a.conviction);

  console.log(chalk.bold.green('\n   Trade Candidates:\n'));
  for (const c of candidates) {
    const riskColor = c.riskLevel === 'LOW' ? chalk.green : c.riskLevel === 'HIGH' ? chalk.red : chalk.yellow;
    console.log(
      `    ${chalk.white.bold(c.token.symbol.padEnd(10))} ` +
      `Conviction: ${chalk.cyan(c.conviction.toFixed(1).padStart(5))}  ` +
      `Risk: ${riskColor(c.riskLevel.padEnd(6))}  ` +
      `Price: ${c.token.priceChange > 0 ? chalk.green('+' + pct(c.token.priceChange)) : chalk.red(pct(c.token.priceChange))}`
    );
  }

  return candidates;
}

// ─── PHASE 5: EXECUTION ──────────────────────────────────

async function phaseExecution(candidates: TradeCandidate[], executeFlag: boolean): Promise<any[]> {
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 5: TRADE EXECUTION'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════\n'));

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

  const top = candidates[0];
  if (!top) {
    warn('No trade candidates available');
    return quotes;
  }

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
      } else {
        warn('No quote ID returned, cannot execute');
      }
    } else {
      console.log(chalk.gray('       (Dry run mode. Use --execute to trade live)'));
    }
  } else {
    warn(`Quote failed: ${quote.error || 'unknown'}`);
  }

  return quotes;
}

// ─── REPORT GENERATION ────────────────────────────────────

function generateReport(
  tokens: TokenSignal[],
  analysis: Map<string, any>,
  whales: WhaleInfo[],
  candidates: TradeCandidate[],
  quotes: any[],
  elapsedSec: number,
): string {
  const tel = getTelemetrySummary();
  const entries = getEntries();

  let md = `# Nansen Alpha Executor - Pipeline Report\n\n`;
  md += `> Autonomous smart money discovery, analysis, and trade execution pipeline\n\n`;
  md += `| Metric | Value |\n|--------|-------|\n`;
  md += `| Generated | ${new Date().toISOString()} |\n`;
  md += `| Total CLI Calls | **${tel.totalCalls}** |\n`;
  md += `| Chains Covered | ${Object.keys(tel.byChain).join(', ')} |\n`;
  md += `| Tokens Scanned | ${tokens.length} |\n`;
  md += `| Whales Profiled | ${whales.length} |\n`;
  md += `| Avg Latency | ${tel.avgLatency}ms |\n`;
  md += `| Cache Hit Rate | ${tel.cacheHitRate}% |\n`;
  md += `| Pipeline Duration | ${elapsedSec.toFixed(1)}s |\n\n`;

  md += `## Pipeline: Discovery -> Analysis -> Profiling -> Conviction -> Execution\n\n`;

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
      if (w.pnlData) {
        const p = w.pnlData as any;
        if (p.total_pnl !== undefined) md += `- **Total PnL:** $${fmt(p.total_pnl)}\n`;
        if (p.win_rate !== undefined) md += `- **Win Rate:** ${pct(p.win_rate)}\n`;
        if (p.avg_trade_size !== undefined) md += `- **Avg Trade Size:** $${fmt(p.avg_trade_size)}\n`;
      }
      md += `\n`;
    }
  }

  md += `## Trade Candidates\n\n`;
  md += `| Token | Conviction Score | Risk Level | Whale Support | Flow Strength | Recommendation |\n`;
  md += `|-------|-----------------|------------|---------------|---------------|----------------|\n`;
  for (const c of candidates) {
    const rec = c.conviction > 60 ? 'BUY' : c.conviction > 40 ? 'WATCH' : 'SKIP';
    md += `| **${c.token.symbol}** | ${c.conviction.toFixed(1)}/100 | ${c.riskLevel} | ${c.whaleSupport.toFixed(2)} | ${c.flowStrength.toFixed(2)} | ${rec} |\n`;
  }

  if (quotes.length > 0) {
    md += `\n## Execution Summary\n\n`;
    for (const q of quotes) {
      md += `### ${q.from} -> ${q.token} (${q.chain})\n`;
      md += `- **Amount:** ${q.amountHuman}\n`;
      md += `- **Conviction:** ${q.conviction.toFixed(1)}/100\n`;
      md += `- **Status:** ${q.executed ? 'EXECUTED' : 'QUOTED (dry run)'}\n`;
      if (q.quoteData) {
        const qd = q.quoteData;
        if (qd.expected_output) md += `- **Expected Output:** ${qd.expected_output} ${q.token}\n`;
        if (qd.price_impact) md += `- **Price Impact:** ${qd.price_impact}%\n`;
        if (qd.route) md += `- **Route:** ${JSON.stringify(qd.route).slice(0, 200)}\n`;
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
  md += `*Built with [nansen-cli](https://github.com/nansen-ai/nansen-cli) v1.27.0 | Pipeline chains ${tel.totalCalls} real CLI calls*\n`;

  return md;
}

// ─── MAIN ─────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const executeFlag = args.includes('--execute');
  const chainsArg = args.find(a => a.startsWith('--chains='));
  const chains: Chain[] = chainsArg
    ? chainsArg.split('=')[1].split(',') as Chain[]
    : ['solana', 'base'];

  console.log(chalk.bold.magenta(`
 ╔══════════════════════════════════════════════════╗
 ║                                                  ║
 ║   NANSEN ALPHA EXECUTOR                          ║
 ║   Autonomous Smart Money Pipeline                ║
 ║                                                  ║
 ║   Chains: ${(chains.join(', ')).padEnd(39)}║
 ║   Mode:   ${executeFlag ? 'LIVE EXECUTION' : 'DRY RUN (quote only)'}${' '.repeat(executeFlag ? 25 : 18)}║
 ║   CLI:    nansen v1.27.0                         ║
 ║                                                  ║
 ╚══════════════════════════════════════════════════╝
`));

  const startTime = Date.now();

  const topTokens = await phaseDiscovery(chains);

  if (topTokens.length === 0) {
    console.log(chalk.red('\n  No alpha tokens found. Exiting.'));
    process.exit(0);
  }

  const analysis = await phaseTokenAnalysis(topTokens);
  const whales = await phaseWhaleProfiling(topTokens, analysis);
  const candidates = await phaseConviction(topTokens, analysis);
  const quotes = await phaseExecution(candidates, executeFlag);

  // Report
  console.log(chalk.bold.cyan('\n ══════════════════════════════════════'));
  console.log(chalk.bold.cyan('   PHASE 6: REPORT GENERATION'));
  console.log(chalk.bold.cyan(' ══════════════════════════════════════\n'));

  const elapsed = (Date.now() - startTime) / 1000;
  const report = generateReport(topTokens, analysis, whales, candidates, quotes, elapsed);
  const dataDir = resolve(__dirname, '../data');
  mkdirSync(dataDir, { recursive: true });
  const reportPath = resolve(dataDir, 'alpha_report.md');
  writeFileSync(reportPath, report, 'utf-8');
  ok(`Report saved: data/alpha_report.md`);

  const tel = getTelemetrySummary();

  console.log(chalk.bold.magenta(`
 ╔══════════════════════════════════════════════════╗
 ║   PIPELINE COMPLETE                              ║
 ║                                                  ║
 ║   Total CLI Calls:  ${String(tel.totalCalls).padEnd(29)}║
 ║   Chains Covered:   ${Object.keys(tel.byChain).join(', ').padEnd(29)}║
 ║   Tokens Analyzed:  ${String(topTokens.length).padEnd(29)}║
 ║   Whales Profiled:  ${String(whales.length).padEnd(29)}║
 ║   Trade Candidates: ${String(candidates.length).padEnd(29)}║
 ║   Quotes Generated: ${String(quotes.length).padEnd(29)}║
 ║   Duration:         ${(elapsed.toFixed(1) + 's').padEnd(29)}║
 ║   Avg Latency:      ${(tel.avgLatency + 'ms').padEnd(29)}║
 ║                                                  ║
 ║   Report: data/alpha_report.md                   ║
 ╚══════════════════════════════════════════════════╝
`));
}

main().catch((e) => {
  console.error(chalk.red('\n Pipeline failed:'), e.message || e);
  process.exit(1);
});
