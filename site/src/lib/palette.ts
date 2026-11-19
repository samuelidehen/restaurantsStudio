import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { logoPath } from './data.ts';
import { pickBrandColors } from './logo-colors.ts';
import { getSite } from './site.ts';
import { siteTemplate } from './template.ts';
import { brandColors, resolvePalette, type Palette } from './tokens.ts';

let cached: Promise<Palette> | undefined;

/** The colours in a logo file (T043); none when there's no file or the logo is black and white. */
export async function logoColors(
  file: string | undefined,
): Promise<{ primary?: string; accent?: string }> {
  if (!file) return {};
  const raw = await sharp(readFileSync(file))
    .resize(64, 64, { fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer();
  return pickBrandColors(raw);
}

/** brand.json colours, else refined logo colours (T043, ADR-027), else template defaults; AA-guarded (T040). */
export function sitePalette(): Promise<Palette> {
  cached ??= (async () => {
    const { restaurant, brand } = getSite();
    const template = siteTemplate(restaurant, brand);
    const logo = await logoColors(logoPath(restaurant.slug));
    return resolvePalette({ template, colors: brandColors(template, logo, brand.colors) });
  })();
  return cached;
}
