import { describe, expect, it } from 'vitest';
import { tableTentHtml, type TentInput } from './flyer.ts';

const tent: TentInput = {
  name: 'Casa & Fils',
  colors: { primary: '#a41e1e', ink: '#251a18', accent: '#f2b705', onAccent: '#251a18' },
  url: 'https://haven-demos.pages.dev/casa-la-pizza-abcdefgh/fr/menu/',
  qrSvg: '<svg id="qr"></svg>',
  studioName: 'Haven Studios',
};

describe('table tent (T053)', () => {
  it('has a French face and an upside-down English face, each with the QR code', () => {
    const html = tableTentHtml({ ...tent, offerPercent: 10 });
    expect(html).toMatch(/class="face flipped" lang="en-CA"/);
    expect(html).toMatch(/class="face" lang="fr-CA"/);
    expect(html.match(/id="qr"/g)).toHaveLength(2);
    expect(html).toContain('10 % de rabais sur votre commande en ligne');
    expect(html).toContain('10% off your online order');
    expect(html).toContain('Concept de site par Haven Studios');
  });

  it('leaves the offer out when there is none, and escapes the name', () => {
    const html = tableTentHtml(tent);
    expect(html).not.toContain('class="offer"');
    expect(html).toContain('Casa &amp; Fils');
  });
});
