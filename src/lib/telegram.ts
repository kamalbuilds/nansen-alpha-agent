/**
 * Telegram Bot for Nansen Alpha Agent
 *
 * Sends alerts when high-conviction divergences or syndicates are detected.
 * Commands: /start, /subscribe, /status, /scan
 */

import TelegramBot from 'node-telegram-bot-api';

export interface AlertMessage {
  type: 'syndicate' | 'divergence' | 'convergence';
  title: string;
  body: string;
  conviction: number;
  tokens: string[];
  chains: string[];
}

// In-memory subscriber store
const subscribers = new Set<string>();
let lastScanTime: number | null = null;
let lastSignalSummary: string | null = null;
let bot: TelegramBot | null = null;
let scanHandler: (() => Promise<void>) | null = null;

const IS_MOCK = process.env.NANSEN_MOCK === 'true';

/**
 * Format an AlertMessage into Telegram MarkdownV2 format.
 */
export function formatAlert(alert: AlertMessage): string {
  const emoji =
    alert.type === 'syndicate'
      ? '\u{1F6A8}'   // 🚨
      : alert.type === 'divergence'
        ? '\u{26A0}\u{FE0F}' // ⚠️
        : '\u{2705}';  // ✅

  const convictionBar = buildConvictionBar(alert.conviction);
  const tokenList = alert.tokens.join(', ');
  const chainList = alert.chains.join(', ');

  // Using Telegram Markdown (parse_mode: Markdown)
  const lines = [
    `${emoji} *${escapeMarkdown(alert.title)}*`,
    '',
    escapeMarkdown(alert.body),
    '',
    `*Conviction:* ${convictionBar} ${alert.conviction}/100`,
    `*Tokens:* ${escapeMarkdown(tokenList)}`,
    `*Chains:* ${escapeMarkdown(chainList)}`,
    '',
    `_Nansen Alpha Agent_`,
  ];

  return lines.join('\n');
}

function buildConvictionBar(conviction: number): string {
  const filled = Math.round(conviction / 10);
  const empty = 10 - filled;
  return '\u{2588}'.repeat(filled) + '\u{2591}'.repeat(empty);
}

function escapeMarkdown(text: string): string {
  // Escape special Markdown characters for Telegram's Markdown mode
  return text.replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, '\\$1');
}

/**
 * Send an alert to a specific chat ID.
 */
export async function sendAlert(chatId: string, alert: AlertMessage): Promise<void> {
  const formatted = formatAlert(alert);

  if (IS_MOCK || !bot) {
    console.log(`[TELEGRAM] Alert to ${chatId}:\n${formatted}\n`);
    return;
  }

  await bot.sendMessage(chatId, formatted, { parse_mode: 'MarkdownV2' });
}

/**
 * Broadcast an alert to all subscribers.
 */
export async function broadcastAlert(alert: AlertMessage): Promise<number> {
  const formatted = formatAlert(alert);
  let sent = 0;

  for (const chatId of subscribers) {
    try {
      if (IS_MOCK || !bot) {
        console.log(`[TELEGRAM] Broadcast to ${chatId}:\n${formatted}\n`);
        sent++;
        continue;
      }
      await bot.sendMessage(chatId, formatted, { parse_mode: 'MarkdownV2' });
      sent++;
    } catch (err) {
      console.error(`[TELEGRAM] Failed to send to ${chatId}:`, err);
      // Remove dead subscribers
      subscribers.delete(chatId);
    }
  }

  return sent;
}

/**
 * Register a scan handler that /scan command will trigger.
 */
export function onScanRequest(handler: () => Promise<void>): void {
  scanHandler = handler;
}

/**
 * Update the last scan metadata (called by the scanner after each run).
 */
export function updateScanStatus(summary: string): void {
  lastScanTime = Date.now();
  lastSignalSummary = summary;
}

/**
 * Get current subscriber count.
 */
export function getSubscriberCount(): number {
  return subscribers.size;
}

/**
 * Get subscriber chat IDs (for testing/debugging).
 */
export function getSubscribers(): string[] {
  return Array.from(subscribers);
}

/**
 * Start the Telegram bot and register command handlers.
 */
export function startBot(): void {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    console.warn('[TELEGRAM] TELEGRAM_BOT_TOKEN not set. Bot disabled. Set it to enable Telegram alerts.');
    return;
  }

  if (IS_MOCK) {
    console.log('[TELEGRAM] Mock mode: bot initialized but not polling.');
    return;
  }

  bot = new TelegramBot(token, { polling: true });

  bot.onText(/\/start/, (msg) => {
    const chatId = String(msg.chat.id);
    const welcome = [
      '*Nansen Alpha Agent* \u{1F9E0}',
      '',
      'I detect when smart money on\\-chain activity diverges from prediction market sentiment\\.',
      '',
      '*Commands:*',
      '/subscribe \\- Get alerts when divergences are detected',
      '/status \\- See current scan status and last signal',
      '/scan \\- Trigger a manual scan now',
      '',
      'Smart money moves first\\. I help you see it\\.',
    ].join('\n');

    bot!.sendMessage(chatId, welcome, { parse_mode: 'MarkdownV2' });
  });

  bot.onText(/\/subscribe/, (msg) => {
    const chatId = String(msg.chat.id);
    const wasNew = !subscribers.has(chatId);
    subscribers.add(chatId);

    const text = wasNew
      ? '\u{2705} Subscribed\\! You\u{2019}ll receive alerts when high\\-conviction divergences are detected\\.'
      : '\u{2139}\u{FE0F} You\u{2019}re already subscribed\\. Use /status to check latest signals\\.';

    bot!.sendMessage(chatId, text, { parse_mode: 'MarkdownV2' });
  });

  bot.onText(/\/status/, (msg) => {
    const chatId = String(msg.chat.id);
    const isSubscribed = subscribers.has(chatId);
    const scanAge = lastScanTime
      ? `${Math.round((Date.now() - lastScanTime) / 60_000)}min ago`
      : 'Never';

    const lines = [
      '*Nansen Alpha Agent Status*',
      '',
      `*Last scan:* ${escapeMarkdown(scanAge)}`,
      `*Subscribers:* ${subscribers.size}`,
      `*Your subscription:* ${isSubscribed ? 'Active' : 'Inactive'}`,
      '',
      lastSignalSummary
        ? `*Last signal:*\n${escapeMarkdown(lastSignalSummary)}`
        : '*Last signal:* None yet',
    ];

    bot!.sendMessage(chatId, lines.join('\n'), { parse_mode: 'MarkdownV2' });
  });

  bot.onText(/\/scan/, async (msg) => {
    const chatId = String(msg.chat.id);

    if (!scanHandler) {
      bot!.sendMessage(chatId, 'Scan handler not registered\\. Try again later\\.', {
        parse_mode: 'MarkdownV2',
      });
      return;
    }

    bot!.sendMessage(chatId, '\u{1F50D} Scanning all chains\\.\\.\\. This may take a moment\\.', {
      parse_mode: 'MarkdownV2',
    });

    try {
      await scanHandler();
      bot!.sendMessage(chatId, '\u{2705} Scan complete\\. Check /status for results\\.', {
        parse_mode: 'MarkdownV2',
      });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      bot!.sendMessage(
        chatId,
        `\u{274C} Scan failed: ${escapeMarkdown(errorMsg)}`,
        { parse_mode: 'MarkdownV2' },
      );
    }
  });

  console.log('[TELEGRAM] Bot started and listening for commands.');
}

/**
 * Stop the bot gracefully.
 */
export function stopBot(): void {
  if (bot) {
    bot.stopPolling();
    bot = null;
    console.log('[TELEGRAM] Bot stopped.');
  }
}
