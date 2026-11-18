import type { HoursInterval } from '@rdsf/schema';

/** Restaurants are in Québec; every status is computed on Montréal wall-clock time (constitution §4). */
export const TIMEZONE = 'America/Toronto';

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

const toMinutes = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const toTime = (m: number): string =>
  `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export interface LocalNow {
  /** `YYYY-MM-DD` in the restaurant's timezone. */
  date: string;
  weekday: Weekday;
  minutes: number;
}

/** Wall-clock date, weekday and minute-of-day in `timeZone`; DST is handled by Intl. */
export function localNow(now: Date, timeZone = TIMEZONE): LocalNow {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts['year'] ?? ''}-${parts['month'] ?? ''}-${parts['day'] ?? ''}`,
    weekday: parts['weekday'] as Weekday,
    minutes: Number(parts['hour']) * 60 + Number(parts['minute']),
  };
}

export const addDays = (date: string, days: number): string => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Minutes from the start of `day`; the end may pass 1440 when it closes after midnight. */
export function spans(hours: HoursInterval[], day: Weekday): [number, number][] {
  return hours
    .filter((h) => h.day === day)
    .map((h) => {
      const start = toMinutes(h.opens);
      let end = toMinutes(h.closes);
      if (end <= start) end += 1440; // past midnight; 00:00-00:00 means open 24 h
      return [start, end] as [number, number];
    })
    .sort((a, b) => a[0] - b[0]);
}

export type OpenStatus =
  | { open: true; closesAt: string }
  | { open: false; next?: { inDays: number; weekday: Weekday; opensAt: string } };

export interface StatusOptions {
  /** Local dates (`YYYY-MM-DD`) the restaurant is closed, e.g. holidays (plan §6 hook). */
  closedDates?: string[];
  timeZone?: string;
}

/** "Open · closes at 22:00" or "Closed · opens tomorrow at 11:00" (spec US-3 AC4). */
export function openStatus(
  hours: HoursInterval[],
  now: Date,
  opts: StatusOptions = {},
): OpenStatus {
  const closed = new Set(opts.closedDates ?? []);
  const { date, weekday, minutes } = localNow(now, opts.timeZone);
  const w = WEEKDAYS.indexOf(weekday);
  const dayAt = (offset: number): Weekday => WEEKDAYS[(((w + offset) % 7) + 7) % 7] ?? 'Mon';

  // Still open from last night's past-midnight interval?
  if (!closed.has(addDays(date, -1))) {
    for (const [, end] of spans(hours, dayAt(-1))) {
      if (end > 1440 && minutes < end - 1440) return { open: true, closesAt: toTime(end) };
    }
  }
  if (!closed.has(date)) {
    for (const [start, end] of spans(hours, weekday)) {
      if (minutes >= start && minutes < end) return { open: true, closesAt: toTime(end) };
    }
  }
  for (let d = 0; d <= 7; d++) {
    if (closed.has(addDays(date, d))) continue;
    const next = spans(hours, dayAt(d)).find(([start]) => d > 0 || start > minutes);
    if (next)
      return { open: false, next: { inDays: d, weekday: dayAt(d), opensAt: toTime(next[0]) } };
  }
  return { open: false };
}
