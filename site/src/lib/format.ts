import type { HoursInterval } from '@rdsf/schema';
import type { Lang } from '../i18n/i18n.ts';

/** `22:00` → `22 h` (FR, Québec style) or `10 PM` (EN); minutes are shown only when non-zero. */
export function formatTime(hhmm: string, lang: Lang): string {
  const h = Number(hhmm.slice(0, 2)) % 24;
  const m = hhmm.slice(3, 5);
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
