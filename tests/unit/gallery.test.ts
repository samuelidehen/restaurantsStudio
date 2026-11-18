import { describe, expect, it } from 'vitest';
import { galleryHtml, type GalleryEntry } from '../../scripts/lib/gallery.ts';

const entry = (o: Partial<GalleryEntry>): GalleryEntry => ({
  slug: 'ozias-pizza',
  dir: 'ozias-pizza-kxaegvhf',
  name: 'Ozias Pizza',
  city: 'Otterburn Park',
  cuisine: ['pizza', 'greek'],
  template: 'classic',
  items: 170,
  ...o,
});

describe('galleryHtml (T044)', () => {
  const html = galleryHtml(
    [
      entry({ thumb: 'thumbs/ozias-pizza.webp', status: 'pitched' }),
      entry({ slug: 'a', dir: 'a-x', name: 'Ébène <Pizza>' }),
    ],
    new Date('2026-11-18T23:00:00Z'),
    'Haven Studios',
  );

  it('is noindexed and links each demo in both languages, relative to /gallery/', () => {
    expect(html).toContain('<meta name="robots" content="noindex,nofollow">');
    expect(html).toContain('href="../ozias-pizza-kxaegvhf/fr/"');
    expect(html).toContain('href="../ozias-pizza-kxaegvhf/en/"');
    expect(html).toContain('2 private demos · built 2026-11-18 23:00 UTC');
  });

  it('sorts by name (French collation) and escapes text', () => {
    expect(html.indexOf('Ébène &lt;Pizza&gt;')).toBeLessThan(html.indexOf('<h2>Ozias Pizza'));
    expect(html).not.toContain('<Pizza>');
  });

  it('shows thumbnails and lead status when present', () => {
    expect(html).toContain('src="thumbs/ozias-pizza.webp"');
    expect(html).toContain('<span class="status">pitched</span>');
    expect(html).toContain('class="nothumb"');
  });
});
