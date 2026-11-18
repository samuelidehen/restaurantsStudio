import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Deploy } from '@rdsf/schema';
import { ensureDeployToken, newToken } from '../../scripts/lib/deploy-token.ts';

describe('deploy tokens (ADR-013)', () => {
  it('are 8 lowercase base32 characters and random', () => {
    const tokens = new Set(Array.from({ length: 200 }, newToken));
    for (const token of tokens) expect(Deploy.safeParse({ token }).success).toBe(true);
    expect(tokens.size).toBe(200);
  });

  it('are created once and never rotated', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rdsf-token-'));
    mkdirSync(join(dir, 'ozias-pizza'));
    const first = ensureDeployToken(dir, 'ozias-pizza');
    expect(ensureDeployToken(dir, 'ozias-pizza')).toBe(first);
    expect(JSON.parse(readFileSync(join(dir, 'ozias-pizza', 'deploy.json'), 'utf8'))).toEqual({
      token: first,
    });
  });
});
