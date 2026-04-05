import React from 'react';
import { Box, Text } from 'ink';
import chalk from 'chalk';

export interface DivergenceDisplay {
	token: string;
	smartMoneyDirection: 'bullish' | 'bearish';
	smartMoneyConfidence: number;
	polymarketSentiment: number;
	divergenceScore: number;
	marketQuestion: string;
}

interface DivergencePaneProps {
	divergences: DivergenceDisplay[];
}

function fit(value: string, width: number): string {
	if (value.length <= width) {
		return value.padEnd(width, ' ');
	}
	return `${value.slice(0, Math.max(0, width - 1))}\u2026`;
}

function bar(value: number, max: number, width: number, color: (s: string) => string): string {
	const filled = Math.round((value / max) * width);
	const empty = width - filled;
	return color('\u2588'.repeat(filled)) + chalk.gray('\u2591'.repeat(empty));
}

function dirArrow(dir: 'bullish' | 'bearish'): string {
	return dir === 'bullish' ? chalk.green('\u25B2 BULL') : chalk.red('\u25BC BEAR');
}

function divergenceColor(score: number): (text: string) => string {
	if (score >= 70) return chalk.redBright;
	if (score >= 50) return chalk.yellow;
	if (score >= 30) return chalk.hex('#ff9f1c');
	return chalk.gray;
}

export function DivergencePane({ divergences }: DivergencePaneProps): React.JSX.Element {
	const top = divergences.slice(0, 5);

	return (
		<Box
			borderStyle="round"
			borderColor="yellow"
			paddingX={1}
			paddingY={0}
			flexDirection="column"
			flexGrow={1}
			minHeight={14}
		>
			<Text bold color="yellow">
				SM vs Polymarket Divergence
			</Text>
			{top.length === 0 ? (
				<Text color="gray">Fetching prediction market data...</Text>
			) : (
				top.map((d) => {
					const divColor = divergenceColor(d.divergenceScore);
					return (
						<Box key={d.token} flexDirection="column" marginBottom={0}>
							<Text>
								{chalk.bold(fit(d.token, 6))} {dirArrow(d.smartMoneyDirection)} {divColor(`DIV:${d.divergenceScore}`)}{' '}
								{chalk.dim(fit(d.marketQuestion, 40))}
							</Text>
							<Text>
								{'  SM  '}{bar(d.smartMoneyConfidence, 100, 15, d.smartMoneyDirection === 'bullish' ? chalk.green : chalk.red)}{' '}
								{d.smartMoneyConfidence}%{'  '}
								{'POLY '}{bar(d.polymarketSentiment, 100, 15, chalk.blue)}{' '}
								{d.polymarketSentiment}%
							</Text>
						</Box>
					);
				})
			)}
			{divergences.length > 0 && (
				<Text dimColor>
					{divergences.filter((d) => d.divergenceScore >= 50).length} high-divergence signals
				</Text>
			)}
		</Box>
	);
}
