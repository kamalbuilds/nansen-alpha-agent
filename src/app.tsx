import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Text } from 'ink';
import chalk from 'chalk';
import { AIPane } from './components/AIPane.js';
import { DivergencePane, type DivergenceDisplay } from './components/DivergencePane.js';
import { FlowPane } from './components/FlowPane.js';
import { SignalPane } from './components/SignalPane.js';
import { StatsPane } from './components/StatsPane.js';
import { SyndicatePane, type SyndicateDisplay } from './components/SyndicatePane.js';
import {
	analyzeBatch,
	getMockAnalysis,
	type AIAnalysis,
} from './lib/ai-analyzer.js';
import {
	detectConvergence,
	type ConvergenceSignal,
} from './lib/convergence.js';
import { fetchAccount, isMockMode, type Chain } from './lib/nansen.js';
import {
	detectAccumulations,
	scanAllChains,
	type ChainScanResult,
} from './lib/scanner.js';
import {
	createSignal,
	rankSignals,
	type AlphaSignal,
} from './lib/signal-engine.js';
import {
	checkSignalPerformance,
	getPerformanceStats,
	loadHistory,
	trackSignal,
	type PerformanceStats,
} from './lib/tracker.js';
import {
	getTelemetrySummary,
} from './lib/telemetry.js';

const MOCK_SYNDICATES: SyndicateDisplay[] = [
	{
		id: 'SYN-001',
		token: 'ETH',
		wallets: 12,
		chains: ['ethereum', 'arbitrum', 'base', 'optimism'],
		totalValueUsd: 5_240_000,
		coordinationScore: 92,
		controller: '0x28C6c06298d514Db089934071355E5743bf21d60',
		windowMinutes: 18,
	},
	{
		id: 'SYN-002',
		token: 'LINK',
		wallets: 8,
		chains: ['ethereum', 'arbitrum', 'polygon'],
		totalValueUsd: 1_830_000,
		coordinationScore: 78,
		controller: '0xAb5801a7D398351b8bE11C439e05C5B3259aeC9B',
		windowMinutes: 24,
	},
	{
		id: 'SYN-003',
		token: 'PEPE',
		wallets: 6,
		chains: ['ethereum', 'base'],
		totalValueUsd: 920_000,
		coordinationScore: 65,
		controller: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
		windowMinutes: 12,
	},
	{
		id: 'SYN-004',
		token: 'SOL',
		wallets: 5,
		chains: ['solana'],
		totalValueUsd: 2_100_000,
		coordinationScore: 58,
		controller: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
		windowMinutes: 27,
	},
	{
		id: 'SYN-005',
		token: 'JUP',
		wallets: 4,
		chains: ['solana'],
		totalValueUsd: 680_000,
		coordinationScore: 45,
		controller: 'DYw5HsfYFmNmCPWMqkqPATCB5C9P4q6WaLcmE7bxCJrS',
		windowMinutes: 30,
	},
];

const MOCK_DIVERGENCES: DivergenceDisplay[] = [
	{
		token: 'ETH',
		smartMoneyDirection: 'bullish',
		smartMoneyConfidence: 87,
		polymarketSentiment: 42,
		divergenceScore: 78,
		marketQuestion: 'Will ETH be above $4000 by June 2026?',
	},
	{
		token: 'SOL',
		smartMoneyDirection: 'bullish',
		smartMoneyConfidence: 72,
		polymarketSentiment: 55,
		divergenceScore: 52,
		marketQuestion: 'Will SOL reach $300 by Q3 2026?',
	},
	{
		token: 'BTC',
		smartMoneyDirection: 'bearish',
		smartMoneyConfidence: 61,
		polymarketSentiment: 78,
		divergenceScore: 64,
		marketQuestion: 'Will BTC hit $120K by May 2026?',
	},
	{
		token: 'LINK',
		smartMoneyDirection: 'bullish',
		smartMoneyConfidence: 80,
		polymarketSentiment: 35,
		divergenceScore: 71,
		marketQuestion: 'Will LINK be above $25 by July 2026?',
	},
];

type TelemetryReceipt = ReturnType<typeof getTelemetrySummary> & {
	creditsUsed: number | null;
};

interface AppProps {
	chains?: Chain[];
	intervalMs?: number;
	noAI?: boolean;
}

async function fetchCreditsUsed(
	initialRemainingRef: React.MutableRefObject<number | null>,
): Promise<number | null> {
	try {
		const account = await fetchAccount();
		const remaining = Number.parseInt(
			String((account.data?.data as { credits_remaining?: number } | undefined)?.credits_remaining ?? ''),
			10,
		);

		if (!Number.isFinite(remaining)) {
			return null;
		}

		if (initialRemainingRef.current === null) {
			initialRemainingRef.current = remaining;
		}

		return Math.max(0, initialRemainingRef.current - remaining);
	} catch {
		return null;
	}
}

function formatCountdown(ms: number): string {
	const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;

	return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function App({
	chains,
	intervalMs = 60_000,
	noAI = false,
}: AppProps): React.JSX.Element {
	const [scanResults, setScanResults] = useState<ChainScanResult[]>([]);
	const [convergenceSignals, setConvergenceSignals] = useState<ConvergenceSignal[]>([]);
	const [rankedSignals, setRankedSignals] = useState<AlphaSignal[]>([]);
	const [latestAnalysis, setLatestAnalysis] = useState<AIAnalysis | null>(null);
	const [loadingAnalysis, setLoadingAnalysis] = useState(false);
	const [accuracy, setAccuracy] = useState<PerformanceStats>(getPerformanceStats());
	const [syndicates, setSyndicates] = useState<SyndicateDisplay[]>([]);
	const [divergences, setDivergences] = useState<DivergenceDisplay[]>([]);
	const [telemetry, setTelemetry] = useState<TelemetryReceipt>({
		...getTelemetrySummary(),
		creditsUsed: null,
	});
	const [historyReady, setHistoryReady] = useState(false);
	const [lastScanAt, setLastScanAt] = useState<number | null>(null);
	const [nextScanAt, setNextScanAt] = useState<number>(Date.now());
	const [error, setError] = useState<string | null>(null);
	const [now, setNow] = useState(Date.now());
	const initialCreditsRemainingRef = useRef<number | null>(null);
	const trackedKeysRef = useRef(new Set<string>());

	useEffect(() => {
		let active = true;

		const bootstrap = async (): Promise<void> => {
			await loadHistory();
			if (!active) {
				return;
			}
			setAccuracy(getPerformanceStats());
			setHistoryReady(true);
		};

		void bootstrap();

		return () => {
			active = false;
		};
	}, []);

	useEffect(() => {
		const timer = setInterval(() => {
			setNow(Date.now());
		}, 1_000);

		return () => {
			clearInterval(timer);
		};
	}, []);

	useEffect(() => {
		if (!historyReady) {
			return undefined;
		}

		let active = true;

		const runCycle = async (): Promise<void> => {
			setError(null);
			setLoadingAnalysis(true);

			try {
				const scans = await scanAllChains(chains);
				if (!active) {
					return;
				}

				setScanResults(scans);

				// Load syndicate and divergence data (mock for now, real engine coming)
				if (isMockMode()) {
					setSyndicates(MOCK_SYNDICATES);
					setDivergences(MOCK_DIVERGENCES);
				}

				const accumulations = detectAccumulations(scans);
				const convergence = detectConvergence(accumulations);
				setConvergenceSignals(convergence);

				let analyses: AIAnalysis[] = [];
				if (convergence.length > 0) {
					if (noAI || isMockMode()) {
						analyses = convergence.map((signal) => getMockAnalysis(signal));
					} else {
						analyses = await analyzeBatch(convergence, scans);
					}
				}

				if (!active) {
					return;
				}

				const analysisBySignalId = new Map(
					analyses.map((analysis) => [analysis.signalId, analysis]),
				);
				const createdSignals = convergence
					.map((signal) => {
						const analysis = analysisBySignalId.get(signal.id);
						return analysis ? createSignal(signal, analysis) : null;
					})
					.filter((signal): signal is AlphaSignal => signal !== null);
				const ranked = rankSignals(createdSignals);
				setRankedSignals(ranked);
				setLatestAnalysis(analyses[0] ?? null);

				for (const signal of ranked.slice(0, 5)) {
					const key = `${signal.symbol}:${signal.detectedAt}:${signal.chains.join(',')}`;
					if (trackedKeysRef.current.has(key)) {
						continue;
					}
					trackedKeysRef.current.add(key);
					await trackSignal(signal);
				}

				await checkSignalPerformance();
				const creditsUsed = await fetchCreditsUsed(initialCreditsRemainingRef);

				if (!active) {
					return;
				}

				setAccuracy(getPerformanceStats());
				setTelemetry({
					...getTelemetrySummary(),
					creditsUsed,
				});
				setLastScanAt(Date.now());
				setNextScanAt(Date.now() + intervalMs);
			} catch (scanError) {
				if (!active) {
					return;
				}

				const message =
					scanError instanceof Error ? scanError.message : 'Unknown scan pipeline failure';
				setError(message);
				setTelemetry((current) => ({
					...getTelemetrySummary(),
					creditsUsed: current.creditsUsed,
				}));
			} finally {
				if (active) {
					setLoadingAnalysis(false);
				}
			}
		};

		void runCycle();
		const interval = setInterval(() => {
			void runCycle();
		}, intervalMs);

		return () => {
			active = false;
			clearInterval(interval);
		};
	}, [chains, historyReady, intervalMs, noAI]);

	const countdown = useMemo(
		() => formatCountdown(nextScanAt - now),
		[nextScanAt, now],
	);

	return (
		<Box flexDirection="column" paddingX={1}>
			<Box justifyContent="space-between">
				<Text bold color="cyan">
					{chalk.bold('nansen-alpha-agent')}
				</Text>
				<Text color="yellow">Next scan in {countdown}</Text>
			</Box>
			<Box justifyContent="space-between" marginBottom={1}>
				<Text dimColor>
					Chains {(chains ?? []).length > 0 ? chains?.join(', ') : 'all supported'} | Signals{' '}
					{rankedSignals.length} | Convergence {convergenceSignals.length} | Syndicates{' '}
					{syndicates.length} | Divergences {divergences.filter((d) => d.divergenceScore >= 50).length}
				</Text>
				<Text dimColor>
					{lastScanAt ? `Last scan ${new Date(lastScanAt).toLocaleTimeString()}` : 'Bootstrapping'}
				</Text>
			</Box>
			{error ? (
				<Box marginBottom={1}>
					<Text color="red">Pipeline error: {error}</Text>
				</Box>
			) : null}
			<Box flexDirection="row" marginBottom={1}>
				<Box flexGrow={1} marginRight={1}>
					<FlowPane flows={scanResults} />
				</Box>
				<Box flexGrow={1}>
					<SyndicatePane syndicates={syndicates} />
				</Box>
			</Box>
			<Box flexDirection="row" marginBottom={1}>
				<Box flexGrow={1} marginRight={1}>
					<SignalPane signals={rankedSignals} />
				</Box>
				<Box flexGrow={1}>
					<DivergencePane divergences={divergences} />
				</Box>
			</Box>
			<Box flexDirection="row">
				<Box flexGrow={1} marginRight={1}>
					<AIPane analysis={latestAnalysis} loading={loadingAnalysis} />
				</Box>
				<Box flexGrow={1}>
					<StatsPane accuracy={accuracy} telemetry={telemetry} />
				</Box>
			</Box>
		</Box>
	);
}
