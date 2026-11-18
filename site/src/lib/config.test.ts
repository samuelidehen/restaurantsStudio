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

  it('production needs an https domain; demos ignore SITE_URL', () => {
    expect(() => readBuildConfig({ SLUG: 'x', SITE_MODE: 'production' })).toThrow(/needs SITE_URL/);
    expect(() =>
      readBuildConfig({ SLUG: 'x', SITE_MODE: 'production', SITE_URL: 'http://a.ca' }),
    ).toThrow();
    expect(
      readBuildConfig({ SLUG: 'x', SITE_MODE: 'production', SITE_URL: 'https://oziaspizza.ca' })
        .siteUrl,
    ).toBe('https://oziaspizza.ca');
    expect(
      readBuildConfig({ SLUG: 'x', SITE_URL: 'https://oziaspizza.ca' }).siteUrl,
    ).toBeUndefined();
  });

  it('publicOrigin: the client domain in production, DEMO_ORIGIN (https only) in demos', () => {
    expect(
      readBuildConfig({ SLUG: 'x', SITE_MODE: 'production', SITE_URL: 'https://a.ca' })
        .publicOrigin,
    ).toBe('https://a.ca');
    expect(readBuildConfig({ SLUG: 'x', DEMO_ORIGIN: 'https://demos.b.ca' }).publicOrigin).toBe(
      'https://demos.b.ca',
    );
    expect(
      readBuildConfig({ SLUG: 'x', DEMO_ORIGIN: 'http://demos.b.ca' }).publicOrigin,
    ).toBeUndefined();
    expect(readBuildConfig({ SLUG: 'x' }).publicOrigin).toBeUndefined();
  });
});
