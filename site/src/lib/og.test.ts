import { describe, expect, it } from 'vitest';
import { escapeXml, ogSvg, wrapText } from './og.ts';

const card = {
  name: 'Ozias Pizza',
  subtitle: 'Pizza · Otterburn Park',
  cta: 'Commandez en ligne',
  colors: { primary: '#b3261e', accent: '#f2b705' },
};

describe('OG card (T037)', () => {
  it('wraps long names into at most two lines, with an ellipsis when cut', () => {
    expect(wrapText('Ozias Pizza', 20, 2)).toEqual(['Ozias Pizza']);
    expect(wrapText('Restaurant Pizzeria Chez Georges et Fils de Saint-Hilaire', 20, 2)).toEqual([
      'Restaurant Pizzeria',
      'Chez Georges et Fil…',
    ]);
    expect(wrapText('Supercalifragilisticexpialidocious', 10, 2)).toEqual(['Supercali…']);
  });

  it('escapes text so names like "A&W <Bar>" cannot break the SVG', () => {
    expect(escapeXml(`A&W <"Bar'>`)).toBe('A&amp;W &lt;&quot;Bar&apos;&gt;');
    expect(ogSvg({ ...card, name: 'Chez A&W' })).toContain('Chez A&amp;W');
  });

  it('shows the offer and demo footnote only when given', () => {
    const plain = ogSvg(card);
    expect(plain).toContain('width="1200" height="630"');
    expect(plain).not.toContain('Concept');
    const full = ogSvg({
      ...card,
      offer: '10 % de rabais en ligne',
      footnote: 'Concept de site par Haven Studios',
    });
    expect(full).toContain('10 % de rabais en ligne');
    expect(full).toContain('Concept de site par Haven Studios');
  });
});
