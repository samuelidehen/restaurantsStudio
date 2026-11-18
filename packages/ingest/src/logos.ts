import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AssetsManifest, parseOrThrow, type AssetEntry } from '@rdsf/schema';
import { readJsonLd } from './enrich.ts';
import type { AssetResult, MenuFetcher } from './fetch-menu.ts';

/** The JSON-LD `image` URL (the restaurant's logo on the source pages). */
export function logoUrl(html: string): string | undefined {
  const image = readJsonLd(html)?.['image'];
  const url = Array.isArray(image) ? (image[0] as unknown) : image;
  return typeof url === 'string' && url.startsWith('https://') ? url : undefined;
}

/** Adds or replaces the manifest entry for `entry.file`, keeping everything else (idempotent). */
export function upsertAsset(manifestPath: string, entry: AssetEntry, slug: string): void {
  const current = existsSync(manifestPath)
    ? parseOrThrow(AssetsManifest, JSON.parse(readFileSync(manifestPath, 'utf8')), {
        slug,
        file: 'assets/assets.json',
      })
    : { assets: [] };
  const assets = [...current.assets.filter((a) => a.file !== entry.file), entry].sort((a, b) =>
    a.file.localeCompare(b.file),
  );
  writeFileSync(manifestPath, `${JSON.stringify({ assets }, null, 2)}\n`);
}

/** Downloads the logo once into `assets/logo.<ext>` and records its provenance (ADR-006). */
export async function fetchLogo(
  fetcher: MenuFetcher,
  contentDir: string,
  slug: string,
  html: string,
  now: string,
): Promise<AssetResult & { slug: string }> {
  const src = logoUrl(html);
  if (!src) return { slug, status: 'failed', reason: 'no JSON-LD image on the page' };
  const assetsDir = join(contentDir, slug, 'assets');
  const pathExt = /\.(png|jpe?g|webp|svg|gif)$/i.exec(new URL(src).pathname)?.[1]?.toLowerCase();
  // The source URLs end in the real extension (`…/<hash>.png`); default to png if not.
  const guess = `logo.${pathExt === 'jpeg' ? 'jpg' : (pathExt ?? 'png')}`;
  const result = await fetcher.fetchAsset(src, join(assetsDir, guess));
  if (result.status === 'fetched' || result.status === 'cached') {
    const manifest = join(assetsDir, 'assets.json');
    const existing = existsSync(manifest)
      ? (JSON.parse(readFileSync(manifest, 'utf8')) as { assets: AssetEntry[] }).assets.find(
          (a) => a.file === guess,
        )
      : undefined;
    upsertAsset(
      manifest,
      {
        file: guess,
        kind: 'logo',
        origin: 'source-site',
        source: src,
        licence: 'owner-licensed',
        fetchedAt: result.status === 'cached' && existing ? existing.fetchedAt : now,
        notes: 'JSON-LD `image` of the public menu page (ADR-006)',
      },
      slug,
    );
  }
  return { slug, ...result };
}
