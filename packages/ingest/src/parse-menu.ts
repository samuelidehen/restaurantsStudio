import { load, type CheerioAPI } from 'cheerio';
import { Menu, parseOrThrow, type Item, type Localized, type Menu as MenuT } from '@rdsf/schema';
import { assumedPizzaOptions, isPizzaSection } from './assumed-options.ts';
import { parsePriceCents } from './price.ts';
import { tidyCase } from './tidy-case.ts';

interface RawItem {
  id: string;
  sectionKey: string;
  name: string;
  description: string;
  priceText: string;
}

interface RawSection {
  key: string;
  anchor: string;
  name: string;
  description: string;
}

interface RawPage {
  sections: RawSection[];
  items: RawItem[];
}

export interface ReviewNote {
  itemId?: string;
  sectionId?: string;
  name: string;
  note: string;
}

export interface ParsedMenu {
  menu: MenuT;
  review: ReviewNote[];
}

const text = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** Reads sections and items from one language's page (structure: plan §5). */
export function readPage($: CheerioAPI): RawPage {
  const sections: RawSection[] = [];
  const items: RawItem[] = [];
  $('#main_menu .anchor[id]').each((_, anchorEl) => {
    const anchor = $(anchorEl);
    const first = anchor.find('.menu-item[data-section]').first();
    const key = first.attr('data-section') ?? `anchor:${anchor.attr('id') ?? ''}`;
    sections.push({
      key,
      anchor: anchor.attr('id') ?? key,
      name: tidyCase(text(anchor.find('.section-wrap h3').first().text())),
      description: tidyCase(text(anchor.find('.section-wrap p').first().text())),
    });
    anchor.find('.menu-item[data-item]').each((__, itemEl) => {
      const item = $(itemEl);
      const dts = item.find('dl > dt');
      items.push({
        id: item.attr('data-item') ?? '',
        sectionKey: item.attr('data-section') ?? key,
        name: tidyCase(text(dts.first().text())),
        description: tidyCase(text(item.find('dl > dd').first().text())),
        priceText: dts.length > 1 ? text(dts.last().text()) : '',
      });
    });
  });
  return { sections, items };
}

/** Both languages, falling back to whichever exists; `undefined` if neither does. */
function pair(
  fr: string | undefined,
  en: string | undefined,
): { value?: Localized; fellBack: boolean } {
  const f = fr ?? '';
  const e = en ?? '';
  if (!f && !e) return { fellBack: false };
  return { value: { fr: f || e, en: e || f }, fellBack: !f || !e };
}

/** The page lists no items at all, typically a listing marked "Currently Unavailable". */
export class NoMenuError extends Error {
  override readonly name = 'NoMenuError';

  constructor(
    readonly slug: string,
    readonly unavailable: boolean,
  ) {
    super(
      `${slug}: the page has no menu items` +
        (unavailable ? ' (the listing says it is not accepting online orders)' : ''),
    );
  }
}

export interface ParseInput {
  slug: string;
  frHtml: string;
  enHtml: string;
  fetchedAt: string;
  currency: 'CAD' | 'USD';
}

/** Pairs the FR and EN pages by `data-section` / `data-item` into a validated `Menu` (US-2). */
export function parseMenu(input: ParseInput): ParsedMenu {
  const fr = readPage(load(input.frHtml));
  const en = readPage(load(input.enHtml));
  if (fr.items.length === 0 && en.items.length === 0) {
    throw new NoMenuError(
      input.slug,
      /not accepting online orders|n'accepte pas/i.test(input.enHtml + input.frHtml),
    );
  }
  const review: ReviewNote[] = [];
  const enSections = new Map(en.sections.map((s) => [s.key, s]));
  const enItems = new Map(en.items.map((i) => [i.id, i]));
  const frItemIds = new Set(fr.items.map((i) => i.id));

  for (const i of en.items) {
    if (!frItemIds.has(i.id))
      review.push({ itemId: i.id, name: i.name, note: 'only on the English page; skipped' });
  }

  const sections: MenuT['sections'] = [];
  for (const s of fr.sections) {
    const e = enSections.get(s.key);
    const name = pair(s.name, e?.name);
    if (!name.value) {
      review.push({ sectionId: s.anchor, name: s.anchor, note: 'section has no name; skipped' });
      continue;
    }
    const description = pair(s.description, e?.description);
    const pizza = isPizzaSection(name.value.fr, name.value.en);

    const items: Item[] = [];
    for (const f of fr.items.filter((i) => i.sectionKey === s.key)) {
      const ei = enItems.get(f.id);
      const itemName = pair(f.name, ei?.name);
      if (!itemName.value) {
        review.push({ itemId: f.id, name: `#${f.id}`, note: 'item has no name; skipped' });
        continue;
      }
      const flags = new Set<Item['flags'][number]>();
      if (!ei)
        review.push({
          itemId: f.id,
          name: f.name,
          note: 'missing on the English page; French used',
        });
      if (itemName.fellBack) flags.add('needs-review');

      const cents = parsePriceCents(f.priceText || ei?.priceText || '');
      const priceCents = cents === 0 ? null : cents;
      if (priceCents === null) {
        flags.add('missing-price');
        review.push({
          itemId: f.id,
          name: itemName.value.fr,
          note:
            cents === 0
              ? 'listed at $0.00 (price depends on options)'
              : `no readable price ("${f.priceText}")`,
        });
      }
      const itemDescription = pair(f.description, ei?.description);
      if (itemDescription.fellBack) flags.add('needs-review');

      const options = pizza ? assumedPizzaOptions() : [];
      if (options.length) flags.add('assumed-options');

      items.push({
        id: f.id,
        name: itemName.value,
        ...(itemDescription.value ? { description: itemDescription.value } : {}),
        priceCents,
        priceIsFrom: options.length > 0,
        options,
        tags: [],
        flags: [...flags],
      });
    }
    if (items.length === 0)
      review.push({ sectionId: s.anchor, name: name.value.fr, note: 'section has no items' });
    sections.push({
      id: s.anchor,
      name: name.value,
      ...(description.value ? { description: description.value } : {}),
      items,
    });
  }

  const menu = parseOrThrow(
    Menu,
    { slug: input.slug, fetchedAt: input.fetchedAt, currency: input.currency, sections },
    { slug: input.slug, file: 'menu.json' },
  );
  return { menu, review };
}
