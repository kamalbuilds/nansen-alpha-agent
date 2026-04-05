import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const execFile = vi.fn();
const recordCall = vi.fn();
const classifyRole = vi.fn((command: string) => `role:${command}`);
const getMockData = vi.fn();

vi.mock('node:child_process', () => ({
  execFile,
}));

vi.mock('../lib/telemetry.js', () => ({
  recordCall,
  classifyRole,
}));

vi.mock('../lib/mock.js', () => ({
  getMockData,
}));

describe('nansen', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    delete process.env.NANSEN_MOCK;
  });

  afterEach(() => {
    delete process.env.NANSEN_MOCK;
  });

  it('reports mock mode when NANSEN_MOCK=true', async () => {
    process.env.NANSEN_MOCK = 'true';
    const { isMockMode } = await import('../lib/nansen.js');
    expect(isMockMode()).toBe(true);
  });

  it('reports non-mock mode by default', async () => {
    const { isMockMode } = await import('../lib/nansen.js');
    expect(isMockMode()).toBe(false);
  });

  it('returns mock data in mock mode', async () => {
    process.env.NANSEN_MOCK = 'true';
    getMockData.mockReturnValue([{ symbol: 'ETH' }]);
    const { execNansen } = await import('../lib/nansen.js');

    const result = await execNansen('research smart-money netflow', ['--chain', 'ethereum']);
    expect(result).toEqual({ success: true, data: { data: [{ symbol: 'ETH' }] } });
    expect(getMockData).toHaveBeenCalledWith('research smart-money netflow', ['--chain', 'ethereum']);
    expect(execFile).not.toHaveBeenCalled();
  });

  it('records telemetry for mock calls', async () => {
    process.env.NANSEN_MOCK = 'true';
    getMockData.mockReturnValue([]);
    const { execNansen } = await import('../lib/nansen.js');

    await execNansen('research smart-money netflow', ['--chain', 'base']);

    expect(recordCall).toHaveBeenCalledWith(expect.objectContaining({
      endpoint: 'research smart-money netflow',
      status: 'MOCK',
      cache: 'N/A',
      chain: 'base',
    }));
  });

  it('executes the CLI with pretty output in real mode', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(null, JSON.stringify({ success: true, data: { data: [{ symbol: 'ETH' }] } }), '');
    });
    const { execNansen } = await import('../lib/nansen.js');

    const result = await execNansen('research smart-money netflow', ['--chain', 'ethereum', '--limit', '10']);
    expect(result.success).toBe(true);
    expect(execFile).toHaveBeenCalledWith(
      'nansen',
      ['research', 'smart-money', 'netflow', '--chain', 'ethereum', '--limit', '10', '--json'],
      { maxBuffer: 10 * 1024 * 1024, timeout: 30_000 },
      expect.any(Function),
    );
  });

  it('caches successful real responses', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(null, JSON.stringify({ success: true, data: { data: [{ symbol: 'ETH' }] } }), '');
    });
    const { execNansen } = await import('../lib/nansen.js');

    const first = await execNansen('research smart-money netflow', ['--chain', 'ethereum']);
    const second = await execNansen('research smart-money netflow', ['--chain', 'ethereum']);

    expect(first).toEqual(second);
    expect(execFile).toHaveBeenCalledTimes(1);
    expect(recordCall).toHaveBeenLastCalledWith(expect.objectContaining({
      status: 'CACHE',
      cache: 'HIT',
    }));
  });

  it('returns parsed JSON errors from stderr/stdout', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(new Error('failed'), '', JSON.stringify({ error: 'bad request', code: 'BAD_REQ' }));
    });
    const { execNansen } = await import('../lib/nansen.js');

    await expect(execNansen('research token info', ['--chain', 'ethereum'])).resolves.toEqual({
      success: false,
      error: 'bad request',
      code: 'BAD_REQ',
    });
  });

  it('returns fallback execution errors when output is not JSON', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(new Error('exec failed'), '', 'plain stderr');
    });
    const { execNansen } = await import('../lib/nansen.js');

    await expect(execNansen('research token info', ['--chain', 'ethereum'])).resolves.toEqual({
      success: false,
      error: 'plain stderr',
      code: 'EXEC_ERROR',
    });
  });

  it('returns a parse error when success output is invalid JSON', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(null, 'not-json', '');
    });
    const { execNansen } = await import('../lib/nansen.js');

    const result = await execNansen('research token info', ['--chain', 'ethereum']);
    expect(result.success).toBe(false);
    expect(result.code).toBe('PARSE_ERROR');
    expect(result.error).toContain('Failed to parse: not-json');
  });

  it('records telemetry for successful real calls', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(null, JSON.stringify({ success: true, data: { data: [] } }), '');
    });
    const { execNansen } = await import('../lib/nansen.js');

    await execNansen('research token info', ['--chain', 'solana']);

    expect(recordCall).toHaveBeenCalledWith(expect.objectContaining({
      endpoint: 'research token info',
      status: '200',
      cache: 'MISS',
      chain: 'solana',
    }));
  });

  it('extracts the chain argument for telemetry', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(null, JSON.stringify({ success: true, data: { data: [] } }), '');
    });
    const { fetchTokenInfo } = await import('../lib/nansen.js');

    await fetchTokenInfo('base', 'ETH');
    expect(recordCall).toHaveBeenCalledWith(expect.objectContaining({ chain: 'base' }));
  });

  it('exposes the supported chains list', async () => {
    const { SUPPORTED_CHAINS } = await import('../lib/nansen.js');
    expect(SUPPORTED_CHAINS).toEqual([
      'ethereum', 'solana', 'base', 'arbitrum', 'polygon',
      'optimism', 'avalanche', 'bnb',
    ]);
  });

  it('wraps fetchNetflow with the expected command and default limit', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(null, JSON.stringify({ success: true, data: { data: [] } }), '');
    });
    const { fetchNetflow } = await import('../lib/nansen.js');
    await fetchNetflow('ethereum');
    expect(execFile).toHaveBeenCalledWith(
      'nansen',
      ['research', 'smart-money', 'netflow', '--chain', 'ethereum', '--limit', '10', '--json'],
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('wraps fetchTokenScreener with timeframe and limit', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(null, JSON.stringify({ success: true, data: { data: [] } }), '');
    });
    const { fetchTokenScreener } = await import('../lib/nansen.js');
    await fetchTokenScreener('base', '7d', 5);
    expect(execFile).toHaveBeenCalledWith(
      'nansen',
      ['research', 'token', 'screener', '--chain', 'base', '--timeframe', '7d', '--limit', '5', '--json'],
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('wraps fetchTradeQuote with asset arguments', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(null, JSON.stringify({ success: true, data: { data: [] } }), '');
    });
    const { fetchTradeQuote } = await import('../lib/nansen.js');
    await fetchTradeQuote('ethereum', 'ETH', 'USDC', '1');
    expect(execFile).toHaveBeenCalledWith(
      'nansen',
      ['trade', 'quote', '--chain', 'ethereum', '--from', 'ETH', '--to', 'USDC', '--amount', '1', '--json'],
      expect.any(Object),
      expect.any(Function),
    );
  });

  it('wraps fetchAccount without extra args', async () => {
    execFile.mockImplementation((_bin, _args, _opts, cb) => {
      cb(null, JSON.stringify({ success: true, data: { data: [] } }), '');
    });
    const { fetchAccount } = await import('../lib/nansen.js');
    await fetchAccount();
    expect(execFile).toHaveBeenCalledWith(
      'nansen',
      ['account', '--json'],
      expect.any(Object),
      expect.any(Function),
    );
  });
});
