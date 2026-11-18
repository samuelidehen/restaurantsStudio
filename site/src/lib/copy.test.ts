import { describe, expect, it } from 'vitest';
import type { Menu } from '@rdsf/schema';
import { cuisineList, groupSections } from './copy.ts';

describe('cuisineList', () => {
  it('names the top 3 known cuisines', () => {
    expect(cuisineList({ cuisine: ['pizza', 'klingon', 'greek', 'poutine', 'pasta'] }, 'fr')).toBe(
      'pizza, cuisine grecque et poutine',
    );
    expect(cuisineList({ cuisine: ['pizza', 'greek'] }, 'en')).toBe('pizza and Greek food');
    expect(cuisineList({ cuisine: [] }, 'en')).toBeUndefined();
  });
});

describe('groupSections', () => {
  it('picks family, combo and platter sections', () => {
    const s = (id: string, fr: string, en: string) => ({ id, name: { fr, en }, items: [] });
    const menu = {
      sections: [
        s('pizza', 'Pizza', 'Pizza'),
        s('fam', 'spécial familial', 'family special'),
        s('combo', 'COMBO PIZZA & FRITES', 'COMBO PIZZA & FRIES'),
        s('plat', 'LES ASSIETTES', 'PLATTERS'),
        s('salads', 'SALADES', 'SALADS'),
      ],
    } as unknown as Menu;
    expect(groupSections(menu).map((x) => x.id)).toEqual(['fam', 'combo', 'plat']);
  });
});
