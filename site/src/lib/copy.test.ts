import { describe, expect, it } from 'vitest';
import type { Menu } from '@rdsf/schema';
import { cuisineList, groupSections, homeTitle } from './copy.ts';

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

describe('homeTitle (US-6 AC2)', () => {
  const r = {
    name: 'Ozias Pizza',
    cuisine: ['pizza', 'greek'],
    address: { city: 'Otterburn Park' },
  } as Parameters<typeof homeTitle>[0];
  it('leads with the main cuisine and the city', () => {
    expect(homeTitle(r, 'fr')).toBe('Pizza livraison Otterburn Park | Ozias Pizza');
    expect(homeTitle(r, 'en')).toBe('Pizza delivery in Otterburn Park | Ozias Pizza');
    expect(homeTitle({ ...r, cuisine: [] }, 'fr')).toBe(
      'Commande en ligne à Otterburn Park | Ozias Pizza',
    );
  });
});
