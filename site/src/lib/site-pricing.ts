// Build-time only: reads the site data, so it must not be imported by islands.
import { t, type Lang } from '../i18n/i18n';
import type { TotalsMessages } from '../islands/TotalsList';
import { activeOffers, deliveryTerms } from './home';
import type { Pricing } from './pricing';
import { getSite } from './site';
import { TAX_RATES } from './tax';

export function sitePricing(lang: Lang): Pricing {
  const { restaurant, brand } = getSite();
  const offer = activeOffers(restaurant, new Date()).find((o) => o.percentOff !== undefined);
  const terms = deliveryTerms(brand);
  const region = restaurant.address.province;
  const percent = (p: number) =>
    p.toLocaleString(lang === 'fr' ? 'fr-CA' : 'en-CA', { maximumFractionDigits: 3 });
  return {
    ...(offer?.percentOff === undefined ? {} : { percentOff: offer.percentOff }),
    deliveryFeeCents: terms.feeCents,
    freeDeliveryOverCents: terms.freeOverCents,
    region,
    taxLabels: Object.fromEntries(
      (TAX_RATES[region] ?? []).map((r) => [r.id, `${r.label[lang]} (${percent(r.percent)} %)`]),
    ),
  };
}

export const totalsMessages = (lang: Lang): TotalsMessages => ({
  subtotal: t(lang, 'cart.subtotal'),
  discount: t(lang, 'cart.discount', { percent: '{percent}' }),
  deliveryFee: t(lang, 'cart.deliveryFee'),
  free: t(lang, 'cart.free'),
  tip: t(lang, 'checkout.tipLine'),
  total: t(lang, 'cart.total'),
});
