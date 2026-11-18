import { describe, expect, it } from 'vitest';
import { formatTime, telHref, weeklyHours } from './format.ts';

describe('formatTime', () => {
  it('uses Québec French and English conventions', () => {
    expect(formatTime('22:00', 'fr')).toBe('22 h');
    expect(formatTime('11:30', 'fr')).toBe('11 h 30');
    expect(formatTime('22:00', 'en')).toBe('10 PM');
    expect(formatTime('11:30', 'en')).toBe('11:30 AM');
    expect(formatTime('00:30', 'en')).toBe('12:30 AM');
    expect(formatTime('00:30', 'fr')).toBe('0 h 30');
    expect(formatTime('12:00', 'en')).toBe('12 PM');
  });

  it('says midnight rather than 0 h / 12 AM', () => {
    expect(formatTime('24:00', 'fr')).toBe('minuit');
    expect(formatTime('00:00', 'fr')).toBe('minuit');
    expect(formatTime('00:00', 'en')).toBe('midnight');
  });
});

describe('weeklyHours', () => {
  it('lists every weekday, with split shifts and closed days', () => {
    const week = weeklyHours(
      [
        { day: 'Tue', opens: '16:00', closes: '20:00' },
        { day: 'Tue', opens: '11:00', closes: '14:00' },
        { day: 'Fri', opens: '11:00', closes: '01:00' },
      ],
      'fr',
    );
    expect(week).toHaveLength(7);
    expect(week.find((d) => d.day === 'Mon')?.ranges).toEqual([]);
    expect(week.find((d) => d.day === 'Tue')?.ranges).toEqual(['11 h – 14 h', '16 h – 20 h']);
    expect(week.find((d) => d.day === 'Fri')?.ranges).toEqual(['11 h – 1 h']);
  });
});

describe('telHref', () => {
  it('builds an E.164 tel: link', () => {
    expect(telHref('(450) 446-0909')).toBe('tel:+14504460909');
  });
});

describe('joinList / formatDate', () => {
  it('joins lists and formats dates per language', async () => {
    const { joinList, formatDate, capitalize } = await import('./format.ts');
    expect(joinList(['pizza', 'poutine', 'pâtes'], 'fr')).toBe('pizza, poutine et pâtes');
    expect(joinList(['pizza', 'poutine', 'pasta'], 'en')).toBe('pizza, poutine and pasta');
    expect(capitalize('pizza')).toBe('Pizza');
    expect(formatDate('2030-03-01T05:00:00-05:00', 'fr')).toBe('1 mars 2030');
    expect(formatDate('2030-03-01T05:00:00-05:00', 'en')).toBe('March 1, 2030');
  });
});

describe('sentenceCase / searchKey', () => {
  it('normalizes section names and search text', async () => {
    const { sentenceCase, searchKey } = await import('./format.ts');
    expect(sentenceCase('PIZZAS 2 POUR 1 PRIX', 'fr')).toBe('Pizzas 2 pour 1 prix');
    expect(sentenceCase('les pâtes', 'fr')).toBe('Les pâtes');
    expect(searchKey('  Pâtes  Spéciales ')).toBe('pates speciales');
    expect(searchKey('CRÈME BRÛLÉE')).toBe('creme brulee');
  });
});
