import React from 'react';
import { Command } from 'commander';
import { render } from 'ink';

const program = new Command();

program
	.name('nansen-alpha')
	.description('AI-powered smart money dashboard')
	.option('--mock', 'Enable mock data mode')
	.option('--chains <chains>', 'Comma-separated chain list')
	.option('--interval <seconds>', 'Scan interval in seconds', '60')
	.option('--no-ai', 'Disable remote AI analysis');

program.parse(process.argv);

const options = program.opts<{
	mock?: boolean;
	chains?: string;
	interval: string;
	ai: boolean;
}>();

if (options.mock || process.env.NANSEN_MOCK === 'true') {
	process.env.NANSEN_MOCK = 'true';
}

const intervalSeconds = Number.parseInt(options.interval, 10);
if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) {
	throw new Error(`Invalid --interval value: ${options.interval}`);
}

const { App } = await import('./app.js');
const { SUPPORTED_CHAINS } = await import('./lib/nansen.js');

const chains = options.chains
	? options.chains
			.split(',')
			.map((chain) => chain.trim())
			.filter((chain) => chain.length > 0)
	: undefined;

if (chains) {
	const invalid = chains.filter(
		(chain) => !SUPPORTED_CHAINS.includes(chain as (typeof SUPPORTED_CHAINS)[number]),
	);
	if (invalid.length > 0) {
		throw new Error(`Unsupported chains: ${invalid.join(', ')}`);
	}
}

const app = render(
	<App
		chains={chains as (typeof SUPPORTED_CHAINS)[number][] | undefined}
		intervalMs={intervalSeconds * 1_000}
		noAI={!options.ai}
	/>,
);

const shutdown = (): void => {
	app.unmount();
	process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
