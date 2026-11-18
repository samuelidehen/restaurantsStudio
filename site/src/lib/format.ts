import type { HoursInterval } from '@rdsf/schema';
import type { Lang } from '../i18n/i18n.ts';

/** `22:00` → `22 h` (FR, Québec style) or `10 PM` (EN); minutes are shown only when non-zero. */
export function formatTime(hhmm: string, lang: Lang): string {
  const h = Number(hhmm.slice(0, 2)) % 24;
  const m = hhmm.slice(3, 5);
  // "ferme à minuit", not "ferme à 0 h" (00:00 and 24:00 both mean midnight).
  if (h === 0 && m === '00') return lang === 'fr' ? 'minuit' : 'midnight';
  if (lang === 'fr') return m === '00' ? `${String(h)} h` : `${String(h)} h ${m}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12)}${m === '00' ? '' : `:${m}`} ${h < 12 ? 'AM' : 'PM'}`;
}

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** One line per weekday, e.g. `{ day: 'Mon', ranges: ['11 h – 22 h'] }`; no range = closed. */
export function weeklyHours(
  hours: HoursInterval[],
  lang: Lang,
): { day: (typeof WEEKDAYS)[number]; ranges: string[] }[] {
  return WEEKDAYS.map((day) => ({
    day,
    ranges: hours
      .filter((h) => h.day === day)
      .sort((a, b) => a.opens.localeCompare(b.opens))
      .map((h) => `${formatTime(h.opens, lang)} – ${formatTime(h.closes, lang)}`),
  }));
}

/** `(450) 446-0909` → `tel:+14504460909`. */
export const telHref = (phone: string): string => `tel:+1${phone.replace(/\D/g, '').slice(-10)}`;

/** `['pizza', 'greek food', 'poutine']` → `pizza, greek food and poutine` (FR: `… et …`). */
export const joinList = (items: string[], lang: Lang): string =>
  new Intl.ListFormat(lang === 'fr' ? 'fr-CA' : 'en-CA', { type: 'conjunction' }).format(items);

export const capitalize = (s: string): string => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/** A date in Montréal time: `1 mars 2030` / `March 1, 2030`. */
export const formatDate = (iso: string, lang: Lang): string =>
  new Intl.DateTimeFormat(lang === 'fr' ? 'fr-CA' : 'en-CA', {
    dateStyle: 'long',
    timeZone: 'America/Toronto',
  }).format(new Date(iso));

/** Section names arrive as `PIZZAS 2 POUR 1 PRIX` or `les pâtes`; show them in sentence case. */
export const sentenceCase = (s: string, lang: Lang): string =>
  capitalize(s.toLocaleLowerCase(lang === 'fr' ? 'fr-CA' : 'en-CA'));

/** Lower-case, accent-free text for search: `Pâtes` and `pates` match. */
export const searchKey = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
