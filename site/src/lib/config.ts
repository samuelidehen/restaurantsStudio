/** Build-time configuration. Everything that changes between demo and production lives here (FR-PROD-1). */

export type SiteMode = 'demo' | 'production';

/** Anything other than exactly "production" builds as a demo (ADR-012). */
export const parseSiteMode = (value: string | undefined): SiteMode =>
  value === 'production' ? 'production' : 'demo';

export const STUDIO_NAME = 'Haven Studios';

export interface BuildConfig {
  slug: string;
  mode: SiteMode;
  /** Canonical origin for production, e.g. https://oziaspizza.ca. Unused in demo mode. */
  siteUrl: string | undefined;
}

export function readBuildConfig(env: Record<string, string | undefined>): BuildConfig {
  const slug = env['SLUG'];
  if (!slug) throw new Error('SLUG is not set. Build with: pnpm demo:build <slug>');
  const mode = parseSiteMode(env['SITE_MODE']);
  const siteUrl = env['SITE_URL'] || undefined;
  // Going live means a real domain: canonical URLs and JSON-LD need it (US-6 AC4).
  if (mode === 'production' && !siteUrl?.startsWith('https://')) {
    throw new Error('SITE_MODE=production needs SITE_URL=https://<client domain>');
  }
  return { slug, mode, siteUrl: mode === 'production' ? siteUrl : undefined };
}
