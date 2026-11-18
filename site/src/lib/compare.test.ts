import { describe, expect, it } from 'vitest';
import { comparisonRows } from './compare.ts';

describe('comparisonRows (T035)', () => {
  it('states the restaurant’s own terms and names no app', () => {
    const rows = comparisonRows('fr', {
      percentOff: 10,
      deliveryFee: '3,99 $',
      freeOver: '35,00 $',
    });
    expect(rows.map((r) => r.label)).toEqual([
      'Rabais en ligne de 10 %',
      'Frais de service',
      'Frais de livraison',
      "L'argent de votre commande",
    ]);
    expect(rows[2]?.direct).toBe('3,99 $, gratuite dès 35,00 $');
    expect(JSON.stringify(rows)).not.toMatch(/uber|doordash|skip|restomenu/i);
  });

  it('drops the discount row without an offer', () => {
    expect(comparisonRows('en', { deliveryFee: '$3.99', freeOver: '$35.00' })).toHaveLength(3);
  });
});
