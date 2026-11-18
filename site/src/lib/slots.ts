import type { HoursInterval } from '@rdsf/schema';
import { addDays, localNow, spans, toTime, WEEKDAYS, type Weekday } from './hours.ts';

/** Default preparation times (ADR-023); a real restaurant would set its own. */
export const PREP_MINUTES = { pickup: 20, delivery: 45 } as const;
export const SLOT_STEP_MINUTES = 15;

export interface Slot {
  /** Local date `YYYY-MM-DD` and time `HH:MM` in Montréal. */
  date: string;
  time: string;
  weekday: Weekday;
  /** Days from today (0 = today), for "today" / "tomorrow" labels. */
  inDays: number;
}

export interface SlotPlan {
  /** The kitchen is open and can still make the order before closing. */
  asap: boolean;
  slots: Slot[];
}

export interface SlotOptions {
  fulfilment: 'pickup' | 'delivery';
  prepMinutes?: number;
  step?: number;
  /** How many days with slots to offer (today included when it has any). */
  days?: number;
  closedDates?: string[];
  timeZone?: string;
}

/**
 * Pickup/delivery times from the opening hours: every `step` minutes from `now + prep` (or opening
 * + prep) up to closing, on the next `days` days that have any. Intervals past midnight are kept on
 * the day they started; slots after midnight carry the next date.
 */
export function slotPlan(hours: HoursInterval[], now: Date, opts: SlotOptions): SlotPlan {
  const prep = opts.prepMinutes ?? PREP_MINUTES[opts.fulfilment];
  const step = opts.step ?? SLOT_STEP_MINUTES;
  const closed = new Set(opts.closedDates ?? []);
  const today = localNow(now, opts.timeZone);
  const w = WEEKDAYS.indexOf(today.weekday);
  const earliest = today.minutes + prep; // minutes from the start of today
  const slots: Slot[] = [];
  let asap = false;
  let daysWithSlots = 0;

  // d = -1 covers last night's interval running past midnight into today.
  for (let d = -1; d <= 7 && daysWithSlots < (opts.days ?? 2); d++) {
    const date = addDays(today.date, d);
    if (closed.has(date)) continue;
    const weekday = WEEKDAYS[(((w + d) % 7) + 7) % 7] ?? 'Mon';
    const offset = d * 1440; // this day's minutes, measured from the start of today
    const before = slots.length;
    for (const [start, end] of spans(hours, weekday)) {
      const open = offset + start;
      const close = offset + end;
      if (today.minutes >= open && today.minutes < close && earliest <= close) asap = true;
      const first = Math.max(open + prep, earliest);
      for (let m = Math.ceil(first / step) * step; m <= close; m += step) {
        const dayIndex = Math.floor(m / 1440);
        slots.push({
          date: addDays(today.date, dayIndex),
          time: toTime(((m % 1440) + 1440) % 1440),
          weekday: WEEKDAYS[(((w + dayIndex) % 7) + 7) % 7] ?? 'Mon',
          inDays: dayIndex,
        });
      }
    }
    if (d >= 0 && slots.length > before) daysWithSlots++;
  }
  // Drop duplicates where intervals touch (e.g. 11:00-14:00 and 14:00-22:00).
  const seen = new Set<string>();
  return {
    asap,
    slots: slots.filter((s) => {
      const k = `${s.date} ${s.time}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }),
  };
}
