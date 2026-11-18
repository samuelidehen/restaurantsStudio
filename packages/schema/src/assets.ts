import { z } from 'zod';
import { AssetPath, IsoDateTime } from './common.ts';

/**
 * `content/restaurants/<slug>/assets/assets.json`: provenance for every image a demo uses
 * (constitution §2.4, ADR-006, ADR-008). `file` is relative to the `assets/` folder.
 */
export const AssetEntry = z.strictObject({
  file: AssetPath,
  kind: z.enum(['logo', 'hero', 'food', 'section']),
  origin: z.enum(['source-site', 'restaurant-supplied', 'stock', 'ai-generated']),
  source: z.string().min(1),
  licence: z.enum(['owner-licensed', 'restaurant-supplied', 'stock-licensed', 'ai-generated']),
  fetchedAt: IsoDateTime,
  notes: z.string().optional(),
});

export const AssetsManifest = z
  .strictObject({ assets: z.array(AssetEntry) })
  .refine((m) => new Set(m.assets.map((a) => a.file)).size === m.assets.length, {
    message: 'each file may appear only once',
    path: ['assets'],
  });

export type AssetEntry = z.infer<typeof AssetEntry>;
export type AssetsManifest = z.infer<typeof AssetsManifest>;
