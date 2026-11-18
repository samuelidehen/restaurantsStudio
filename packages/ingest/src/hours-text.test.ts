import { describe, expect, it } from 'vitest';
import { parseHoursText } from './hours-text.ts';

describe('parseHoursText', () => {
  it('parses a normal week', () => {
    const { hours, warnings } = parseHoursText('Mon 11:00-22:00; Fri 11:00-23:00');
    expect(hours).toEqual([
      { day: 'Mon', opens: '11:00', closes: '22:00' },
      { day: 'Fri', opens: '11:00', closes: '23:00' },
    ]);
    expect(warnings).toEqual([]);
  });

  it('keeps split shifts and past-midnight closing without warnings', () => {
    const { hours, warnings } = parseHoursText('Tue 11:00-15:00; Tue 16:00-20:00; Sat 17:00-02:00');
    expect(hours).toHaveLength(3);
    expect(warnings).toEqual([]);
  });

  it('merges the source\'s "24:00 + next day 00:00" late closes, wrapping Sun → Mon', () => {
    const { hours, warnings } = parseHoursText(
      'Mon 00:00-01:00; Mon 11:00-23:00; Thu 11:00-24:00; Fri 00:00-01:00; Fri 11:00-22:00; Sun 11:00-24:00',
    );
    expect(hours).toEqual([
      { day: 'Mon', opens: '11:00', closes: '23:00' },
      { day: 'Thu', opens: '11:00', closes: '01:00' },
      { day: 'Fri', opens: '11:00', closes: '22:00' },
      { day: 'Sun', opens: '11:00', closes: '01:00' },
    ]);
    expect(warnings).toEqual([]);
  });

  it('keeps a 24:00 close when the next day has no early interval', () => {
    expect(parseHoursText('Thu 11:00-24:00; Fri 11:00-22:00').hours[0]).toEqual({
      day: 'Thu',
      opens: '11:00',
      closes: '24:00',
    });
  });

  it('flags suspicious values but still imports them', () => {
    const { hours, warnings } = parseHoursText(
      'Tue 03:00-22:00; Wed 11:00-11:00; Thu 06:00-05:00; Fri 11h-22h',
    );
    expect(hours).toHaveLength(3);
    expect(warnings).toEqual([
      'unreadable hours "Fri 11h-22h"',
      'Tue opens at 03:00, which looks wrong',
      'Wed opens and closes at 11:00',
      'Thu 06:00-05:00 is open over 20 hours',
    ]);
  });

  it('warns when there are no hours at all', () => {
    expect(parseHoursText('').warnings).toEqual(['no opening hours']);
  });
});
