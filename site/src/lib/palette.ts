import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { logoPath } from './data.ts';
import { pickBrandColors } from './logo-colors.ts';
import { getSite } from './site.ts';
import { resolvePalette, type Palette } from './tokens.ts';

let cached: Promise<Palette> | undefined;

/** brand.json colours, else logo colours (T043), else template defaults; AA-guarded (T040). */
export function sitePalette(): Promise<Palette> {
  cached ??= (async () => {
    const { restaurant, brand } = getSite();
    const file = logoPath(restaurant.slug);
    const logo = file
      ? pickBrandColors(
          await sharp(readFileSync(file))
            .resize(64, 64, { fit: 'inside' })
            .ensureAlpha()
            .raw()
            .toBuffer(),
        )
      : {};
    return resolvePalette({ template: brand.template, colors: { ...logo, ...brand.colors } });
  })();
  return cached;
}
