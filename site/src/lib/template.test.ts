import { describe, expect, it } from 'vitest';
import { mainCuisine, siteTemplate } from './template.ts';

const r = (name: string, cuisine: string[]) => ({ name, cuisine });

describe('siteTemplate (Gate 5, ADR-027)', () => {
  it('pizzerias and untagged restaurants get Classic', () => {
    expect(siteTemplate(r('Ozias Pizza', ['pizza', 'greek', 'subs']), {})).toBe('classic');
    expect(siteTemplate(r('Chez Paul', []), {})).toBe('classic');
  });

  it('the name beats the tag list: a sous-marins shop is a sub shop', () => {
    expect(mainCuisine(r('Dominic Sous-Marins', ['pizza', 'subs']))).toBe('subs');
    expect(siteTemplate(r('Dominic Sous-Marins', ['pizza', 'subs']), {})).toBe('modern');
    expect(siteTemplate(r('Burger Royal', ['pizza']), {})).toBe('modern');
  });

  it('lighter cuisines get Fresh Market', () => {
    expect(siteTemplate(r('Taj', ['indian']), {})).toBe('fresh');
    expect(siteTemplate(r('Souvlaki Express', ['pizza']), {})).toBe('fresh');
    expect(siteTemplate(r('Sushi Shop', []), {})).toBe('fresh');
  });

  it('brand.json template always wins', () => {
    expect(siteTemplate(r('Dominic Sous-Marins', ['subs']), { template: 'fresh' })).toBe('fresh');
  });
});
