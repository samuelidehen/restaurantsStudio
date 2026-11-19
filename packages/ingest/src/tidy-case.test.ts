import { describe, expect, it } from 'vitest';
import { tidyCase } from './tidy-case.ts';

describe('tidyCase', () => {
  it('turns shouted names into sentence case', () => {
    expect(tidyCase('SOUS-MARINS')).toBe('Sous-marins');
    expect(tidyCase('COMBO PIZZA & FRITES')).toBe('Combo pizza & frites');
    expect(tidyCase('PIZZA BŒUF ET FROMAGE')).toBe('Pizza bœuf et fromage');
    expect(tidyCase('SPÉCIAL DU JOUR')).toBe('Spécial du jour');
  });

  it('keeps numbers, sizes and food acronyms', () => {
    expect(tidyCase('1 PIZZA 16"')).toBe('1 Pizza 16"');
    expect(tidyCase('#13- BÂTONNETS MOZZARELLA (6)')).toBe('#13- Bâtonnets mozzarella (6)');
    expect(tidyCase('5) TOUT GARNI')).toBe('5) Tout garni');
    expect(tidyCase('POULET BBQ 2LT')).toBe('Poulet BBQ 2LT');
    expect(tidyCase('BBQ CHICKEN')).toBe('BBQ chicken');
  });

  it('leaves names that already use lowercase alone', () => {
    expect(tidyCase('La Spéciale PARAGON')).toBe('La Spéciale PARAGON');
    expect(tidyCase('Pizza Nature')).toBe('Pizza Nature');
    expect(tidyCase('BLT')).toBe('BLT');
    expect(tidyCase('A')).toBe('A');
  });
});
