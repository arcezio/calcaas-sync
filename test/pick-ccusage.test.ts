import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS helper used by the update workflow
import { pickCcusage } from '../scripts/pick-ccusage.mjs';

const now = Date.parse('2026-12-23T12:00:00Z');
const registry = (entries: Record<string, [ageDays: number, deprecated?: string]>) => ({
  versions: Object.fromEntries(Object.entries(entries).map(([v, [, deprecated]]) => [v, { deprecated }])),
  time: Object.fromEntries(
    Object.entries(entries).map(([v, [age]]) => [v, new Date(now - age * 86_400_000).toISOString()]),
  ),
});

describe('pickCcusage', () => {
  it('takes the newest settled version by number, not by text', () => {
    const r = registry({ '20.1.4': [30], '20.1.9': [20], '20.1.10': [5], '20.1.11': [1] });
    expect(pickCcusage('20.1.4', r, now)).toEqual({ target: '20.1.10', newerMajor: '' });
  });

  it('skips prereleases, deprecated and older versions', () => {
    const r = registry({ '20.1.3': [40], '20.1.4': [30], '20.1.5': [10, 'broken'], '20.2.0-beta.1': [10] });
    expect(pickCcusage('20.1.4', r, now)).toEqual({ target: '', newerMajor: '' });
  });

  it('reports a new major instead of installing it', () => {
    const r = registry({ '20.1.4': [30], '20.1.5': [10], '21.0.0': [6] });
    expect(pickCcusage('20.1.4', r, now)).toEqual({ target: '20.1.5', newerMajor: '21.0.0' });
  });
});
