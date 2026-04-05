import React from 'react';
import { Box, Text } from 'ink';
import chalk from 'chalk';
import type { AlphaSignal } from '../lib/signal-engine.js';

type ScoredSignal = AlphaSignal;

interface SignalPaneProps {
	signals: ScoredSignal[];
}

function fit(value: string, width: number): string {
	if (value.length <= width) {
		return value.padEnd(width, ' ');
	}

	return `${value.slice(0, Math.max(0, width - 1))}\u2026`;
}

function scoreColor(score: number): (text: string) => string {
	if (score >= 80) return chalk.greenBright;
	if (score >= 65) return chalk.green;
	if (score >= 50) return chalk.yellow;
	if (score >= 35) return chalk.hex('#ff9f1c');
	return chalk.red;
}

function trendForSignal(signal: ScoredSignal): string {
	if (signal.classification === 'STRONG_BUY' || signal.classification === 'BUY') {
		return chalk.green('^');
	}

	if (signal.classification === 'WATCH') {
		return chalk.yellow('>');
	}

	return chalk.red('v');
}

export function SignalPane({ signals }: SignalPaneProps): React.JSX.Element {
	const ranked = signals.slice(0, 8);

	return (
		<Box
			borderStyle="round"
			borderColor="magenta"
			paddingX={1}
			paddingY={0}
			flexDirection="column"
			flexGrow={1}
			minHeight={14}
		>
			<Text bold color="magenta">
				Ranked Convergence Signals
			</Text>
			<Text dimColor>
				{fit('RK', 3)} {fit('TOKEN', 8)} {fit('CHAINS', 18)} {fit('CONV', 6)} {fit('AI', 4)} {fit('T', 1)}
			</Text>
			{ranked.length === 0 ? (
				<Text color="gray">No ranked signals in the current cycle.</Text>
			) : (
				ranked.map((signal, index) => {
					const convergence = scoreColor(signal.convergenceScore)(
						fit(String(signal.convergenceScore), 6),
					);
					const aiConviction = scoreColor(signal.aiConviction)(
						fit(String(signal.aiConviction), 4),
					);

					return (
						<Text key={signal.id}>
							{fit(String(index + 1), 3)} {fit(signal.symbol, 8)}{' '}
							{fit(signal.chains.join(','), 18)} {convergence} {aiConviction}{' '}
							{trendForSignal(signal)}
						</Text>
					);
				})
			)}
		</Box>
	);
}
