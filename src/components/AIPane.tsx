import React, { useEffect, useState } from 'react';
import { Box, Text } from 'ink';
import chalk from 'chalk';
import type { AIAnalysis } from '../lib/ai-analyzer.js';

interface AIPaneProps {
	analysis: AIAnalysis | null;
	loading: boolean;
}

const FRAMES = ['|', '/', '-', '\\'];

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

function convictionBar(conviction: number): string {
	const normalized = clamp(Math.round(conviction), 0, 100);
	const filled = Math.round(normalized / 10);
	const empty = 10 - filled;
	const bar = `${'█'.repeat(filled)}${'░'.repeat(empty)}`;

	if (normalized >= 80) return chalk.green(bar);
	if (normalized >= 60) return chalk.yellow(bar);
	return chalk.red(bar);
}

export function AIPane({ analysis, loading }: AIPaneProps): React.JSX.Element {
	const [frameIndex, setFrameIndex] = useState(0);

	useEffect(() => {
		if (!loading) {
			return undefined;
		}

		const timer = setInterval(() => {
			setFrameIndex((current) => (current + 1) % FRAMES.length);
		}, 90);

		return () => {
			clearInterval(timer);
		};
	}, [loading]);

	return (
		<Box
			borderStyle="round"
			borderColor="green"
			paddingX={1}
			paddingY={0}
			flexDirection="column"
			flexGrow={1}
			minHeight={16}
		>
			<Text bold color="green">
				AI Trade Thesis
			</Text>
			{loading ? (
				<Text color="yellow">
					{FRAMES[frameIndex]} Generating cross-chain thesis...
				</Text>
			) : analysis ? (
				<>
					<Text wrap="wrap">{analysis.thesis}</Text>
					<Text>
						Conviction {analysis.conviction}/100 {convictionBar(analysis.conviction)}
					</Text>
					<Text dimColor>Horizon: {analysis.timeHorizon}</Text>
					<Text color="cyan">Catalysts</Text>
					{analysis.catalysts.length === 0 ? (
						<Text color="gray">None surfaced by the model.</Text>
					) : (
						analysis.catalysts.slice(0, 3).map((factor, index) => (
							<Text key={`catalyst-${index}`}>- {factor}</Text>
						))
					)}
					<Text color="red">Risks</Text>
					{analysis.risks.length === 0 ? (
						<Text color="gray">No explicit risks captured.</Text>
					) : (
						analysis.risks.slice(0, 3).map((risk, index) => (
							<Text key={`risk-${index}`}>- {risk}</Text>
						))
					)}
				</>
			) : (
				<Text color="gray">No AI analysis available for the latest scan.</Text>
			)}
		</Box>
	);
}
