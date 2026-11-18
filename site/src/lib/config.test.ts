import { describe, expect, it } from 'vitest';
import { parseSiteMode, readBuildConfig } from './config';

describe('SITE_MODE (ADR-012)', () => {
  it('is demo unless exactly "production"', () => {
    expect(parseSiteMode(undefined)).toBe('demo');
    expect(parseSiteMode('')).toBe('demo');
    expect(parseSiteMode('Production')).toBe('demo');
    expect(parseSiteMode('prod')).toBe('demo');
    expect(parseSiteMode('production')).toBe('production');
  });

  it('requires SLUG', () => {
    expect(() => readBuildConfig({})).toThrow(/SLUG is not set/);
    expect(readBuildConfig({ SLUG: 'ozias-pizza' })).toEqual({
      slug: 'ozias-pizza',
      mode: 'demo',
      siteUrl: undefined,
    });
  });
});
