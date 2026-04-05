import React from 'react';
import { Box, Text } from 'ink';
import chalk from 'chalk';
import type { PerformanceStats } from '../lib/tracker.js';
import { getTelemetrySummary } from '../lib/telemetry.js';

type AccuracyStats = PerformanceStats;
type TelemetryReceipt = ReturnType<typeof getTelemetrySummary> & {
	creditsUsed: number | null;
};

interface StatsPaneProps {
	accuracy: AccuracyStats;
	telemetry: TelemetryReceipt;
}

function statColor(value: number, positiveThreshold = 0): (text: string) => string {
	if (value > positiveThreshold) return chalk.green;
	if (value === positiveThreshold) return chalk.yellow;
	return chalk.red;
}

function formatPct(value: number): string {
	return `${value.toFixed(1)}%`;
}

function formatCredits(value: number | null): string {
	return value === null ? 'N/A' : String(value);
}

export function StatsPane({ accuracy, telemetry }: StatsPaneProps): React.JSX.Element {
	const avgReturnColor = statColor(accuracy.avgReturn72h);
	const hitRateColor = statColor(accuracy.winRate);

	return (
		<Box
			borderStyle="round"
			borderColor="yellow"
			paddingX={1}
			paddingY={0}
			flexDirection="column"
			flexGrow={1}
			minHeight={16}
		>
			<Text bold color="yellow">
				Performance Dashboard
			</Text>
			<Text>Total signals tracked: {accuracy.totalSignals}</Text>
			<Text>Hit rate: {hitRateColor(formatPct(accuracy.winRate))}</Text>
			<Text>Avg return: {avgReturnColor(formatPct(accuracy.avgReturn72h))}</Text>
			<Text>API calls made: {telemetry.totalCalls}</Text>
			<Text>Credits used: {formatCredits(telemetry.creditsUsed)}</Text>
			<Text dimColor>
				Resolved {accuracy.resolved} | Pending {accuracy.pending} | Avg latency {telemetry.avgLatency}ms
			</Text>
			<Text dimColor>
				Cache hit rate {telemetry.cacheHitRate}% | Uptime {telemetry.uptimeSeconds}s
			</Text>
		</Box>
	);
}
