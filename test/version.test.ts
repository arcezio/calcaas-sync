import { afterEach, describe, expect, it, vi } from 'vitest';
import { pushRecords } from '../src/api.js';
import { fetchLatestVersion, installedVersion, isOlder } from '../src/version.js';
import pkg from '../package.json';

afterEach(() => vi.unstubAllGlobals());

const reply = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body)));

describe('version', () => {
  it('compares by number, not by text', () => {
    expect(isOlder('0.3.9', '0.3.10')).toBe(true);
    expect(isOlder('0.3.10', '0.3.9')).toBe(false);
    expect(isOlder('0.3.2', '0.3.2')).toBe(false);
    expect(isOlder('0.9.9', '1.0.0')).toBe(true);
  });

  it('rejects anything but a plain version from npm', async () => {
    vi.stubGlobal('fetch', reply({ latest: '0.4.0' }));
    expect(await fetchLatestVersion()).toBe('0.4.0');
    vi.stubGlobal('fetch', reply({ latest: '0.4.0 & calc' }));
    await expect(fetchLatestVersion()).rejects.toThrow('unexpected version');
  });

  it('is sent with every upload', async () => {
    const fetchMock = reply({ inserted: 0, updated: 1 });
    vi.stubGlobal('fetch', fetchMock);
    await pushRecords([{} as never], { endpoint: 'https://example.test', apiKey: 'k', deviceLabel: 'd' });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body)).cliVersion).toBe(pkg.version);
    expect(installedVersion()).toBe(pkg.version);
  });
});
