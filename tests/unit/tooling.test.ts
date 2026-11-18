import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

describe('tooling guards (constitution §6.3)', () => {
  it('keeps TypeScript strict mode on', () => {
    const config = readJson('tsconfig.base.json') as { compilerOptions: Record<string, unknown> };
    expect(config.compilerOptions['strict']).toBe(true);
    expect(config.compilerOptions['noUncheckedIndexedAccess']).toBe(true);
  });

  it('pins every dev dependency to an exact version (workspace links aside)', () => {
    const pkg = readJson('package.json') as { devDependencies: Record<string, string> };
    const loose = Object.entries(pkg.devDependencies).filter(
      ([, v]) => !/^\d+\.\d+\.\d+$/.test(v) && v !== 'workspace:*',
    );
    expect(loose).toEqual([]);
  });
});
