import { describe, expect, it } from 'vitest';
import type { HoursInterval } from '@rdsf/schema';
import { slotPlan } from './slots.ts';

const week = (opens: string, closes: string): HoursInterval[] =>
  (['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const).map((day) => ({
    day,
    opens,
    closes,
  }));
const ozias = week('11:00', '22:00');
// 2026-11-18 is a Wednesday; Montréal is UTC-5.
const at = (local: string) => new Date(`${local}-05:00`);

describe('slotPlan (T027)', () => {
  it('while open: ASAP plus 15-minute slots from now + prep until closing', () => {
    const plan = slotPlan(ozias, at('2026-11-18T15:07:00'), { fulfilment: 'pickup', days: 1 });
    expect(plan.asap).toBe(true);
    expect(plan.slots[0]).toEqual({ date: '2026-11-18', time: '15:30', weekday: 'Wed', inDays: 0 });
    expect(plan.slots.at(-1)?.time).toBe('22:00');
    expect(plan.slots).toHaveLength(27);
  });

  it('delivery needs more lead time', () => {
    const plan = slotPlan(ozias, at('2026-11-18T15:07:00'), { fulfilment: 'delivery', days: 1 });
    expect(plan.slots[0]?.time).toBe('16:00');
  });

  it('before opening: no ASAP, first slot is opening + prep', () => {
    const plan = slotPlan(ozias, at('2026-11-18T08:00:00'), { fulfilment: 'pickup', days: 1 });
    expect(plan.asap).toBe(false);
    expect(plan.slots[0]?.time).toBe('11:30');
  });

  it('after closing: tomorrow’s slots, labelled one day ahead', () => {
    const plan = slotPlan(ozias, at('2026-11-18T23:30:00'), { fulfilment: 'pickup' });
    expect(plan.asap).toBe(false);
    expect(plan.slots[0]).toMatchObject({
      date: '2026-11-19',
      weekday: 'Thu',
      inDays: 1,
      time: '11:30',
    });
    expect(new Set(plan.slots.map((s) => s.date))).toEqual(new Set(['2026-11-19', '2026-11-20']));
  });

  it('too close to closing for ASAP', () => {
    const plan = slotPlan(ozias, at('2026-11-18T21:50:00'), { fulfilment: 'delivery', days: 1 });
    expect(plan.asap).toBe(false);
    expect(plan.slots[0]?.date).toBe('2026-11-19');
  });

  it('handles intervals past midnight', () => {
    const late: HoursInterval[] = [{ day: 'Fri', opens: '18:00', closes: '01:00' }];
    // Saturday 00:10, still in Friday's interval.
    const plan = slotPlan(late, at('2026-11-21T00:10:00'), { fulfilment: 'pickup', days: 1 });
    expect(plan.asap).toBe(true);
    expect(plan.slots.slice(0, 2)).toEqual([
      { date: '2026-11-21', time: '00:30', weekday: 'Sat', inDays: 0 },
      { date: '2026-11-21', time: '00:45', weekday: 'Sat', inDays: 0 },
    ]);
  });

  it('skips closed dates and returns nothing without hours', () => {
    const plan = slotPlan(ozias, at('2026-11-18T08:00:00'), {
      fulfilment: 'pickup',
      days: 1,
      closedDates: ['2026-11-18'],
    });
    expect(plan.slots[0]?.date).toBe('2026-11-19');
    expect(slotPlan([], at('2026-11-18T12:00:00'), { fulfilment: 'pickup' })).toEqual({
      asap: false,
      slots: [],
    });
  });
});
