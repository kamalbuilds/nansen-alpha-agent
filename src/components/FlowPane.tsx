import React from 'react';
import { Box, Text } from 'ink';
import chalk from 'chalk';
import type { ChainScanResult } from '../lib/scanner.js';

type ChainFlow = ChainScanResult;

interface FlowPaneProps {
	flows: ChainFlow[];
}

interface FlowRow {
	chain: string;
	token: string;
	direction: 'IN' | 'OUT';
	amount: number;
	wallets: number;
}

function formatUsd(value: number): string {
	if (Math.abs(value) >= 1_000_000) {
		return `$${(value / 1_000_000).toFixed(2)}M`;
	}

	if (Math.abs(value) >= 1_000) {
		return `$${(value / 1_000).toFixed(1)}K`;
	}

	return `$${value.toFixed(0)}`;
}

function fit(value: string, width: number): string {
	if (value.length <= width) {
		return value.padEnd(width, ' ');
	}

	return `${value.slice(0, Math.max(0, width - 1))}\u2026`;
}

function toRows(flows: ChainFlow[]): FlowRow[] {
	return flows
		.flatMap((scan) =>
			scan.netflow.map((item) => {
				// Prefer most recent non-zero flow; fall back through timeframes
				const raw24h = Number.parseFloat(String(item.net_flow_24h_usd ?? '0'));
				const raw7d = Number.parseFloat(String(item.net_flow_7d_usd ?? '0'));
				const raw30d = Number.parseFloat(String(item.net_flow_30d_usd ?? '0'));
				const amount = raw24h !== 0 ? raw24h : raw7d !== 0 ? raw7d : raw30d;
				const buyers = Number.parseInt(
					String(item.trader_count ?? item.buyers ?? item.smart_money_count ?? '0'),
					10,
				);

				return {
					chain: scan.chain,
					token: String(item.symbol ?? item.token_symbol ?? item.name ?? 'UNKNOWN').toUpperCase(),
					direction: amount >= 0 ? ('IN' as const) : ('OUT' as const),
					amount,
					wallets: Number.isFinite(buyers) ? buyers : 0,
				};
			}),
		)
		.sort((left, right) => Math.abs(right.amount) - Math.abs(left.amount))
		.slice(0, 8);
}

export function FlowPane({ flows }: FlowPaneProps): React.JSX.Element {
	const rows = toRows(flows);

	return (
		<Box
			borderStyle="round"
			borderColor="cyan"
			paddingX={1}
			paddingY={0}
			flexDirection="column"
			flexGrow={1}
			minHeight={14}
		>
			<Text bold color="cyan">
				Multi-Chain Netflow
			</Text>
			<Text dimColor>
				{fit('CHAIN', 10)} {fit('TOKEN', 8)} {fit('DIR', 5)} {fit('AMOUNT', 12)} {fit('SM', 4)}
			</Text>
			{rows.length === 0 ? (
				<Text color="gray">No flow data from the latest scan.</Text>
			) : (
				rows.map((row, index) => {
					const directionLabel =
						row.direction === 'IN'
							? chalk.green(fit('IN', 5))
							: chalk.red(fit('OUT', 5));
					const amountLabel =
						row.direction === 'IN'
							? chalk.green(fit(formatUsd(row.amount), 12))
							: chalk.red(fit(formatUsd(row.amount), 12));

					return (
						<Text key={`${row.chain}-${row.token}-${index}`}>
							{fit(row.chain, 10)} {fit(row.token, 8)} {directionLabel} {amountLabel}{' '}
							{fit(String(row.wallets), 4)}
						</Text>
					);
				})
			)}
		</Box>
	);
}
