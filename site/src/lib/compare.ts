import { t, type Lang } from '../i18n/i18n.ts';

export interface ComparisonRow {
  label: string;
  direct: string;
  apps: string;
}

/**
 * "Order direct & save" rows (US-5 AC6). Only the restaurant's own terms are stated as facts; the
 * app column stays qualitative and names no app (constitution: no implied affiliation).
 */
export function comparisonRows(
  lang: Lang,
  opts: { percentOff?: number | undefined; deliveryFee: string; freeOver: string },
): ComparisonRow[] {
  return [
    ...(opts.percentOff
      ? [
          {
            label: t(lang, 'compare.discount', { percent: opts.percentOff.toLocaleString(lang) }),
            direct: t(lang, 'compare.yes'),
            apps: t(lang, 'compare.varies'),
          },
        ]
      : []),
    {
      label: t(lang, 'compare.serviceFees'),
      direct: t(lang, 'compare.none'),
      apps: t(lang, 'compare.extra'),
    },
    {
      label: t(lang, 'compare.delivery'),
      direct: t(lang, 'compare.deliveryDirect', {
        fee: opts.deliveryFee,
        threshold: opts.freeOver,
      }),
      apps: t(lang, 'compare.varies'),
    },
    {
      label: t(lang, 'compare.money'),
      direct: t(lang, 'compare.stays'),
      apps: t(lang, 'compare.commission'),
    },
  ];
}
