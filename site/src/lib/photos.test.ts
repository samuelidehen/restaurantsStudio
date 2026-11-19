import { describe, expect, it } from 'vitest';
import { DISHES, normalizeName } from './dishes';
import {
  dishForItem,
  dishForSection,
  hash,
  heroId,
  photoId,
  PIZZA_FALLBACK,
  settingFor,
} from './photos';

describe('dishForItem', () => {
  it.each([
    ['Pizza Toute Garnie', 'Pizzas', 'pizza-all-dressed'],
    ['Pizza Hawaïenne', 'Pizzas', 'pizza-hawaiian'],
    ['Pepperoni et bacon', 'Pizzas', 'pizza-pepperoni-bacon'],
    ['Pepperoni', 'Pizzas', 'pizza-pepperoni'],
    ['Végétarienne', 'Pizza (prix pour 2)', 'pizza-veggie'],
    ['Pizza-ghetti', 'Mets italiens', 'pizza-ghetti'],
    ['Pizza Poutine', 'Pizzas', 'pizza-poutine'],
    ['Spéciale de la maison', 'Pizzas', 'pizza-all-dressed'],
    ['Pizza Napoli', 'Pizzas', PIZZA_FALLBACK],
  ])('%s [%s] → %s', (name, section, dish) => {
    expect(dishForItem(name, section)).toBe(dish);
  });

  it('does not turn a side sold in the pizza section into a pizza', () => {
    expect(dishForItem('Frites', 'Pizzas')).toBe('fries');
    expect(dishForItem('Ailes de poulet (10)', 'Pizzas')).toBe('wings');
    expect(dishForItem('Sauce BBQ', 'Pizzas')).toBeUndefined();
  });

  it('takes the dish named first in a combo', () => {
    expect(dishForItem('Hamburger avec frites + 1 breuvage', 'Super trios')).toBe('burger');
    expect(dishForItem('2 club sandwichs + frites', 'Double régal')).toBe('club');
    expect(dishForItem('1 Sous-marin 10" + Frites', 'Trios')).toBe('sub');
  });

  it('falls back to the section, then to weak hints in the name', () => {
    expect(dishForItem('Classique', 'Poutines')).toBe('poutine');
    expect(dishForItem('Italienne', 'Poutines')).toBe('poutine');
    expect(dishForItem('Italien', 'Sous-marins')).toBe('sub');
    expect(dishForItem('Steak', 'Sous-marins')).toBe('sub-steak');
    expect(dishForItem('Quart cuisse', 'Poulet BBQ')).toBe('bbq-chicken');
  });

  it('shows nothing rather than the wrong dish', () => {
    expect(dishForItem('Sauce tzatziki (4 oz)', 'À-côtés')).toBeUndefined();
    expect(dishForItem('Samosa (4)', 'Casse-croûte')).toBeUndefined();
  });
});

describe('dishForSection', () => {
  it.each([
    ['Pizzas', 'pizza-all-dressed'],
    ['Poutines', 'poutine'],
    ['Sous-marins', 'sub'],
    ['Salades', 'salad'],
    ['Ailes de poulet', 'wings'],
    ['Breuvages', 'drinks'],
    ['Spécial familial', 'family'],
    ['Spécial pizza & frites', 'fries'],
  ])('%s → %s', (section, dish) => {
    expect(dishForSection(section)).toBe(dish);
  });
});

describe('picks', () => {
  it('are stable per restaurant and spread across settings', () => {
    expect(photoId('poutine', 'ozias-pizza')).toBe(photoId('poutine', 'ozias-pizza'));
    expect(photoId('poutine', 'x')).toMatch(/^poutine-[01]$/);
    const slugs = Array.from({ length: 40 }, (_, i) => `resto-${String(i)}`);
    expect(new Set(slugs.map(settingFor)).size).toBe(2);
    expect(new Set(slugs.map((s) => heroId(s, 6))).size).toBeGreaterThan(3);
    expect(hash('abc')).toBe(hash('abc'));
    // The second time a dish shows, it uses the other photo.
    expect(photoId('poutine', 'x', 1)).not.toBe(photoId('poutine', 'x'));
    expect(photoId('poutine', 'x', 2)).toBe(photoId('poutine', 'x'));
  });

  it('every dish id is unique and its regex is accent-free', () => {
    expect(new Set(DISHES.map((d) => d.id)).size).toBe(DISHES.length);
    for (const d of DISHES) expect(d.match.source).toBe(normalizeName(d.match.source));
  });
});
