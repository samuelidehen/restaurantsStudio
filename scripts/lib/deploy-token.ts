import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Deploy, parseOrThrow } from '@rdsf/schema';

const BASE32 = 'abcdefghijklmnopqrstuvwxyz234567';

/** 8 lowercase base32 characters (40 bits), e.g. `k3m7q2xa`. */
export const newToken = (): string => [...randomBytes(8)].map((b) => BASE32[b % 32]).join('');

/** Reads `deploy.json`, creating it once with a fresh token. Never rotates an existing token (ADR-013). */
export function ensureDeployToken(contentDir: string, slug: string): string {
  const file = join(contentDir, slug, 'deploy.json');
  if (existsSync(file)) {
    return parseOrThrow(Deploy, JSON.parse(readFileSync(file, 'utf8')), {
      slug,
      file: 'deploy.json',
    }).token;
  }
  const token = newToken();
  writeFileSync(file, `${JSON.stringify({ token }, null, 2)}\n`);
  return token;
}
