import { readBuildConfig, type BuildConfig } from './config.ts';
import { loadSiteData, type SiteData } from './data.ts';

let cached: (SiteData & { config: BuildConfig }) | undefined;

/** The restaurant being built (from SLUG), loaded and validated once per build. */
export function getSite(): SiteData & { config: BuildConfig } {
  if (!cached) {
    const config = readBuildConfig(process.env);
    cached = { ...loadSiteData(config.slug), config };
  }
  return cached;
}
