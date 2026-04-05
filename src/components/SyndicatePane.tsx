import React from 'react';
import { Box, Text } from 'ink';
import chalk from 'chalk';

export interface SyndicateDisplay {
	id: string;
	token: string;
	wallets: number;
	chains: string[];
	totalValueUsd: number;
	coordinationScore: number;
	controller: string;
	windowMinutes: number;
}

interface SyndicatePaneProps {
	syndicates: SyndicateDisplay[];
}

function fit(value: string, width: number): string {
	if (value.length <= width) {
		return value.padEnd(width, ' ');
	}
	return `${value.slice(0, Math.max(0, width - 1))}\u2026`;
}

function scoreColor(score: number): (text: string) => string {
	if (score >= 85) return chalk.redBright;
	if (score >= 70) return chalk.hex('#ff6b6b');
	if (score >= 50) return chalk.yellow;
	if (score >= 30) return chalk.hex('#ff9f1c');
	return chalk.gray;
}

function scoreLabel(score: number): string {
	if (score >= 85) return 'EXTREME';
	if (score >= 70) return 'HIGH';
	if (score >= 50) return 'MODERATE';
	if (score >= 30) return 'LOW';
	return 'WEAK';
}

function formatUsd(value: number): string {
	if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
	if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
	return `$${value.toFixed(0)}`;
}

function abbreviateAddr(addr: string): string {
	if (addr.length <= 10) return addr;
	return `${addr.slice(0, 6)}..${addr.slice(-4)}`;
}

export function SyndicatePane({ syndicates }: SyndicatePaneProps): React.JSX.Element {
	const top = syndicates.slice(0, 6);

	return (
		<Box
			borderStyle="round"
			borderColor="red"
			paddingX={1}
			paddingY={0}
			flexDirection="column"
			flexGrow={1}
			minHeight={14}
		>
			<Text bold color="red">
				Syndicate Detection
			</Text>
			<Text dimColor>
				{fit('#', 2)} {fit('TOKEN', 6)} {fit('WALLETS', 7)} {fit('CHAINS', 14)} {fit('VALUE', 8)} {fit('COORD', 9)} {fit('CTRL', 12)}
			</Text>
			{top.length === 0 ? (
				<Text color="gray">Scanning for coordinated wallet groups...</Text>
			) : (
				top.map((syn, i) => {
					const color = scoreColor(syn.coordinationScore);
					const label = scoreLabel(syn.coordinationScore);
					return (
						<Text key={syn.id}>
							{fit(String(i + 1), 2)} {chalk.bold(fit(syn.token, 6))}{' '}
							{fit(`${syn.wallets}w`, 7)}{' '}
							{fit(syn.chains.join(','), 14)}{' '}
							{chalk.green(fit(formatUsd(syn.totalValueUsd), 8))}{' '}
							{color(fit(`${syn.coordinationScore} ${label}`, 9))}{' '}
							{chalk.dim(fit(abbreviateAddr(syn.controller), 12))}
						</Text>
					);
				})
			)}
			{syndicates.length > 0 && (
				<Text dimColor>
					{syndicates.length} syndicate{syndicates.length !== 1 ? 's' : ''} detected | window: {syndicates[0]?.windowMinutes ?? 30}min
				</Text>
			)}
		</Box>
	);
}
