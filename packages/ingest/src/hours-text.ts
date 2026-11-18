import { Weekday, type HoursInterval } from '@rdsf/schema';

const INTERVAL = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d{2}:\d{2})-(\d{2}:\d{2})$/;

const minutes = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

/**
 * The source writes a late close as two intervals: `Thu 11:00-24:00; Fri 00:00-01:00`.
 * Merge them into one past-midnight interval, `Thu 11:00-01:00`, wrapping Sun → Mon.
 */
export function mergeMidnightContinuations(hours: HoursInterval[]): HoursInterval[] {
  const days = Weekday.options;
  const out = hours.map((h) => ({ ...h }));
  const drop = new Set<HoursInterval>();
  for (const late of out) {
    if (late.closes !== '24:00') continue;
    const next = days[(days.indexOf(late.day) + 1) % 7];
    const early = out.find(
      (h) =>
        h.day === next &&
        h.opens === '00:00' &&
        h.closes !== '00:00' &&
        h.closes !== '24:00' &&
        !drop.has(h),
    );
    if (!early) continue;
    late.closes = early.closes;
    drop.add(early);
  }
  return out.filter((h) => !drop.has(h));
}

export interface ParsedHours {
  hours: HoursInterval[];
  /** Human-readable doubts for the import report; the hours are still imported. */
  warnings: string[];
}

/** Parses the CSV hours text, e.g. `Mon 11:00-22:00; Tue 11:00-15:00; Tue 16:00-20:00`. */
export function parseHoursText(text: string): ParsedHours {
  const raw: HoursInterval[] = [];
  const warnings: string[] = [];
  const parts = text
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean);
  for (const part of parts) {
    const m = INTERVAL.exec(part);
    if (!m) {
      warnings.push(`unreadable hours "${part}"`);
      continue;
    }
    const [, day = '', opens = '', closes = ''] = m;
    raw.push({ day: Weekday.parse(day), opens, closes });
  }

  const hours = mergeMidnightContinuations(raw);
  for (const { day, opens, closes } of hours) {
    const span = (minutes(closes) - minutes(opens) + 1440) % 1440;
    if (span === 0) warnings.push(`${day} opens and closes at ${opens}`);
    else if (span > 20 * 60) warnings.push(`${day} ${opens}-${closes} is open over 20 hours`);
    if (minutes(opens) > 0 && minutes(opens) < 6 * 60 && minutes(closes) > minutes(opens)) {
      warnings.push(`${day} opens at ${opens}, which looks wrong`);
    }
  }
  if (hours.length === 0) warnings.push('no opening hours');
  return { hours, warnings };
}
