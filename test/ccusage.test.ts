import { describe, expect, it } from 'vitest';
import { ccusageEnv } from '../src/ccusage.js';

describe('ccusageEnv', () => {
  it('turns ccusage telemetry off and keeps the rest of the environment', () => {
    expect(ccusageEnv({ PATH: '/bin', CCUSAGE_TELEMETRY_DISABLED: '0' })).toEqual({
      PATH: '/bin',
      CCUSAGE_TELEMETRY_DISABLED: '1',
    });
  });
});
