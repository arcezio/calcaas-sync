// Decides which ccusage version calcaas-sync should move to.
// Prints GITHUB_OUTPUT lines: target=<version or empty>, newer_major=<version or empty>.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// A compromised or broken npm release is usually pulled within days, and this
// update ships without a human review, so let new versions settle first.
export const MIN_AGE_DAYS = 3;

const parse = (v) => (/^\d+\.\d+\.\d+$/.test(v) ? v.split('.').map(Number) : null);
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/**
 * @param {string} current installed version
 * @param {{ versions: Record<string, { deprecated?: unknown }>, time: Record<string, string> }} registry
 */
export function pickCcusage(current, registry, now = Date.now()) {
  const cur = parse(current);
  if (!cur) throw new Error(`Unexpected ccusage version: ${current}`);
  const settled = Object.keys(registry.versions)
    .filter((v) => {
      const age = now - Date.parse(registry.time[v]);
      return parse(v) && !registry.versions[v].deprecated && age >= MIN_AGE_DAYS * 86_400_000;
    })
    .map((v) => ({ v, n: parse(v) }))
    .filter(({ n }) => compare(n, cur) > 0)
    .sort((a, b) => compare(a.n, b.n));
  return {
    target: settled.filter(({ n }) => n[0] === cur[0]).at(-1)?.v ?? '',
    newerMajor: settled.filter(({ n }) => n[0] > cur[0]).at(-1)?.v ?? '',
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const current = lock.packages['node_modules/ccusage'].version;
  const res = await fetch('https://registry.npmjs.org/ccusage');
  if (!res.ok) throw new Error(`npm registry answered ${res.status}`);
  const { target, newerMajor } = pickCcusage(current, await res.json());
  console.error(`ccusage ${current} -> ${target || 'no update'}`);
  console.log(`target=${target}\nnewer_major=${newerMajor}`);
}
