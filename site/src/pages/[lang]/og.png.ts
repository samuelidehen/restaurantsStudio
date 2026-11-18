// Per-restaurant Open Graph image (US-6 AC3, T037): built once per language at build time.
import { readFileSync } from 'node:fs';
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { LOCALES, t, type Lang } from '../../i18n/i18n';
import { STUDIO_NAME } from '../../lib/config';
import { cuisineNames } from '../../lib/copy';
import { capitalize } from '../../lib/format';
import { activeOffers, checkoutOffer } from '../../lib/home';
import { LOGO_BOX, OG_SIZE, ogSvg } from '../../lib/og';
import { logoPath } from '../../lib/data';
import { getSite } from '../../lib/site';

export const getStaticPaths = (() =>
  LOCALES.map((lang) => ({ params: { lang } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const lang = params['lang'] as Lang;
  const { restaurant, brand, config } = getSite();
  const [cuisine] = cuisineNames(restaurant, lang, 1);
  const city = restaurant.address.city;
  const file = logoPath(restaurant.slug);
  const logo = file
    ? await sharp(readFileSync(file))
        .resize(LOGO_BOX, LOGO_BOX, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 0 },
        })
        .png()
        .toBuffer()
    : undefined;
  // A percentage offer has a short form; any other offer uses its own (wrapped) title.
  const offerLine = () => {
    const percent = checkoutOffer(restaurant, new Date())?.percentOff;
    return percent
      ? t(lang, 'compare.discount', { percent: percent.toLocaleString(lang) })
      : activeOffers(restaurant, new Date())[0]?.title[lang];
  };
  const svg = ogSvg({
    name: restaurant.name,
    subtitle: cuisine
      ? t(lang, 'og.subtitle', { cuisine: capitalize(cuisine), city })
      : t(lang, 'og.subtitlePlain', { city }),
    cta: t(lang, 'og.cta'),
    offer: offerLine(),
    footnote: config.mode === 'demo' ? t(lang, 'og.demo', { studio: STUDIO_NAME }) : undefined,
    colors: {
      primary: brand.colors?.primary ?? '#b3261e',
      accent: brand.colors?.accent ?? '#f2b705',
    },
    logo: logo ? `data:image/png;base64,${logo.toString('base64')}` : undefined,
  });
  const png = await sharp(Buffer.from(svg)).resize(OG_SIZE.width, OG_SIZE.height).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
