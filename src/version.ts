import { readFileSync } from 'node:fs';

const LATEST_URL = 'https://registry.npmjs.org/-/package/calcaas-sync/dist-tags';

/** Version in this copy's package.json. Read on each call: `update` replaces the file. */
export function installedVersion(): string {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    version: string;
  };
  return pkg.version;
}

/** Newest published version. Only plain x.y.z is accepted, because it ends up in a shell command. */
export async function fetchLatestVersion(): Promise<string> {
  const res = await fetch(LATEST_URL, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`npm answered HTTP ${res.status}`);
  const { latest } = (await res.json()) as { latest?: unknown };
  if (typeof latest !== 'string' || !/^\d+\.\d+\.\d+$/.test(latest)) {
    throw new Error('npm returned an unexpected version.');
  }
  return latest;
}

/** True when `version` is lower than `latest` (both x.y.z). */
export function isOlder(version: string, latest: string): boolean {
  const a = version.split('.').map(Number);
  const b = latest.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] < b[i];
  }
  return false;
}
