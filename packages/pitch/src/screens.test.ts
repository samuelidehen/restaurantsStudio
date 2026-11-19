import { describe, expect, it } from 'vitest';
import { SCREENS, screenFile, VIEWPORTS } from './screens.ts';

describe('pitch screenshots (T050)', () => {
  it('covers home, menu and cart on a phone and a desktop', () => {
    const files = (Object.keys(VIEWPORTS) as (keyof typeof VIEWPORTS)[]).flatMap((v) =>
      SCREENS.map((s) => screenFile(v, s)),
    );
    expect(files).toEqual([
      'iphone-home.png',
      'iphone-menu.png',
      'iphone-cart.png',
      'desktop-home.png',
      'desktop-menu.png',
      'desktop-cart.png',
    ]);
    expect(VIEWPORTS.iphone.isMobile).toBe(true);
    expect(VIEWPORTS.desktop.viewport.width).toBeGreaterThanOrEqual(1280);
  });
});
