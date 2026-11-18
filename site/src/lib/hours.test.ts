import { describe, expect, it } from 'vitest';
import type { HoursInterval } from '@rdsf/schema';
import { localNow, openStatus } from './hours.ts';

// Ozias Pizza: 11:00-22:00, 23:00 on Fri/Sat.
const ozias: HoursInterval[] = [
  { day: 'Mon', opens: '11:00', closes: '22:00' },
  { day: 'Tue', opens: '11:00', closes: '22:00' },
  { day: 'Wed', opens: '11:00', closes: '22:00' },
  { day: 'Thu', opens: '11:00', closes: '22:00' },
  { day: 'Fri', opens: '11:00', closes: '23:00' },
  { day: 'Sat', opens: '11:00', closes: '23:00' },
  { day: 'Sun', opens: '11:00', closes: '22:00' },
];

// 2026-11-18 is a Wednesday; Montréal is on EST (UTC-5) in November.
const at = (iso: string) => new Date(iso);

describe('localNow', () => {
  it('converts to Montréal wall-clock time across DST', () => {
    expect(localNow(at('2026-11-18T20:00:00Z'))).toEqual({
      date: '2026-11-18',
      weekday: 'Wed',
      minutes: 15 * 60,
    });
    // 2026-03-08: clocks spring forward; noon EDT is 16:00Z, the day before noon EST is 17:00Z.
    expect(localNow(at('2026-03-08T16:00:00Z'))).toMatchObject({
      weekday: 'Sun',
      minutes: 12 * 60,
    });
    expect(localNow(at('2026-03-07T17:00:00Z'))).toMatchObject({
      weekday: 'Sat',
      minutes: 12 * 60,
    });
  });
});

describe('openStatus (spec US-3 AC4)', () => {
  it('is open with the closing time during service', () => {
    expect(openStatus(ozias, at('2026-11-18T20:00:00Z'))).toEqual({
      open: true,
      closesAt: '22:00',
    });
  });

  it('opens later today before service', () => {
    expect(openStatus(ozias, at('2026-11-18T14:00:00Z'))).toEqual({
      open: false,
      next: { inDays: 0, weekday: 'Wed', opensAt: '11:00' },
    });
  });

  it('opens tomorrow after closing', () => {
    expect(openStatus(ozias, at('2026-11-19T04:30:00Z'))).toEqual({
      open: false,
      next: { inDays: 1, weekday: 'Thu', opensAt: '11:00' },
    });
  });

  it("stays open past midnight on the previous day's interval", () => {
    const late: HoursInterval[] = [{ day: 'Fri', opens: '11:00', closes: '01:00' }];
    // Saturday 00:30 local = 05:30Z.
    expect(openStatus(late, at('2026-11-21T05:30:00Z'))).toEqual({ open: true, closesAt: '01:00' });
    expect(openStatus(late, at('2026-11-21T06:30:00Z'))).toMatchObject({
      open: false,
      next: { inDays: 6, weekday: 'Fri' },
    });
  });

  it('handles split shifts', () => {
    const split: HoursInterval[] = [
      { day: 'Wed', opens: '11:00', closes: '14:00' },
      { day: 'Wed', opens: '16:00', closes: '21:00' },
    ];
    expect(openStatus(split, at('2026-11-18T20:00:00Z'))).toEqual({
      open: false,
      next: { inDays: 0, weekday: 'Wed', opensAt: '16:00' },
    });
    expect(openStatus(split, at('2026-11-18T22:00:00Z'))).toEqual({
      open: true,
      closesAt: '21:00',
    });
  });

  it('treats 00:00-00:00 as open around the clock', () => {
    const allDay: HoursInterval[] = [{ day: 'Wed', opens: '00:00', closes: '00:00' }];
    expect(openStatus(allDay, at('2026-11-18T08:00:00Z'))).toEqual({
      open: true,
      closesAt: '00:00',
    });
  });

  it('skips closed dates (holiday hook)', () => {
    expect(openStatus(ozias, at('2026-11-18T20:00:00Z'), { closedDates: ['2026-11-18'] })).toEqual({
      open: false,
      next: { inDays: 1, weekday: 'Thu', opensAt: '11:00' },
    });
  });

  it('works in summer time too', () => {
    // Wednesday 2026-07-15 21:30 EDT = 01:30Z Thursday → still open until 22:00.
    expect(openStatus(ozias, at('2026-07-16T01:30:00Z'))).toEqual({
      open: true,
      closesAt: '22:00',
    });
  });

  it('reports no next opening when there are no hours', () => {
    expect(openStatus([], at('2026-11-18T20:00:00Z'))).toEqual({ open: false });
  });
});
