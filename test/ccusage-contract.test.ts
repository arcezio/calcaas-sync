import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fetchDailyRaw } from '../src/ccusage.js';
import { normalizeCcusageDaily } from '../src/normalize.js';

// Runs the real bundled ccusage on a small log, so an update that changes its
// command line or JSON shape fails here instead of uploading wrong numbers.
const saved = process.env.CLAUDE_CONFIG_DIR;
let dir = '';

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'calcaas-sync-'));
  const project = path.join(dir, 'projects', 'demo');
  fs.mkdirSync(project, { recursive: true });
  const line = (n: number, usage: Record<string, number>) =>
    JSON.stringify({
      type: 'assistant',
      uuid: `u${n}`,
      requestId: `req_${n}`,
      sessionId: 'demo',
      timestamp: `2026-06-0${n}T12:00:00.000Z`,
      version: '2.0.0',
      cwd: '/demo',
      message: { id: `msg_${n}`, type: 'message', role: 'assistant', model: 'claude-opus-4-8', content: [], usage },
    });
  fs.writeFileSync(
    path.join(project, 'demo.jsonl'),
    [
      line(1, { input_tokens: 100, output_tokens: 20, cache_creation_input_tokens: 300, cache_read_input_tokens: 4000 }),
      line(2, { input_tokens: 7, output_tokens: 5, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }),
    ].join('\n') + '\n',
  );
  process.env.CLAUDE_CONFIG_DIR = dir;
});

afterAll(() => {
  if (saved === undefined) delete process.env.CLAUDE_CONFIG_DIR;
  else process.env.CLAUDE_CONFIG_DIR = saved;
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('bundled ccusage', () => {
  it('reports the tokens and a price for each day', async () => {
    const records = normalizeCcusageDaily(await fetchDailyRaw({ tool: 'claude' }));
    expect(records).toHaveLength(2);
    expect(records.find((r) => r.usage_date === '2026-06-01')).toMatchObject({
      tool: 'claude-code',
      model: 'claude-opus-4-8',
      input_tokens: 100,
      output_tokens: 20,
      cache_creation_tokens: 300,
      cache_read_tokens: 4000,
      total_tokens: 4420,
    });
    expect(records.find((r) => r.usage_date === '2026-06-02')?.total_tokens).toBe(12);
    for (const r of records) expect(r.reported_cost_usd).toBeGreaterThan(0);
  }, 30_000);
});
