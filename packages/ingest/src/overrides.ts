import {
  Menu,
  parseOrThrow,
  type Item,
  type Menu as MenuT,
  type MenuOverrides,
} from '@rdsf/schema';
import type { ReviewNote } from './parse-menu.ts';

/** Flags that follow from the item's data, recomputed after an override changes it. */
function withDerivedFlags(item: Item, touchedText: boolean): Item {
  const flags = new Set(item.flags);
  if (item.priceCents === null) flags.add('missing-price');
  else flags.delete('missing-price');
  if (item.options.some((g) => g.source === 'assumed')) flags.add('assumed-options');
  else flags.delete('assumed-options');
  if (touchedText) flags.delete('needs-review');
  return { ...item, flags: [...flags] };
}

/** Parser notes for items the owner has since overridden are resolved, so they drop out of review.md. */
export const unresolvedNotes = (notes: ReviewNote[], overrides: MenuOverrides): ReviewNote[] =>
  notes.filter((n) => !n.itemId || !overrides.items?.[n.itemId]);

/** Applies `menu-overrides.json` to a parsed menu (ADR-022). Unknown ids become review notes. */
export function applyOverrides(
  menu: MenuT,
  overrides: MenuOverrides,
): { menu: MenuT; notes: ReviewNote[] } {
  const notes: ReviewNote[] = [];
  const sectionOv = overrides.sections ?? {};
  const itemOv = overrides.items ?? {};
  const sectionIds = new Set(menu.sections.map((s) => s.id));
  const itemIds = new Set(menu.sections.flatMap((s) => s.items.map((i) => i.id)));
  for (const id of Object.keys(sectionOv)) {
    if (!sectionIds.has(id))
      notes.push({ sectionId: id, name: id, note: 'override for an unknown section; ignored' });
  }
  for (const id of Object.keys(itemOv)) {
    if (!itemIds.has(id))
      notes.push({ itemId: id, name: `#${id}`, note: 'override for an unknown item; ignored' });
  }

  let applied = 0;
  const sections = menu.sections.flatMap((section) => {
    const so = sectionOv[section.id];
    if (so?.hidden) {
      applied++;
      return [];
    }
    const items = section.items.flatMap((original) => {
      const io = itemOv[original.id];
      if (io?.hidden) {
        applied++;
        return [];
      }
      if (!so?.options && !io) return [original];
      applied++;
      const options = io?.options ?? so?.options ?? original.options;
      const item: Item = {
        ...original,
        ...(io?.name ? { name: io.name } : {}),
        ...(io?.description ? { description: io.description } : {}),
        ...(io?.priceCents === undefined ? {} : { priceCents: io.priceCents }),
        ...(io?.tags ? { tags: io.tags } : {}),
        options,
        priceIsFrom: options.length > 0,
      };
      return [withDerivedFlags(item, Boolean(io?.name ?? io?.description))];
    });
    return [{ ...section, ...(so?.name ? { name: so.name } : {}), items }];
  });

  if (applied)
    notes.push({ name: 'menu-overrides.json', note: `${String(applied)} override(s) applied` });
  return {
    menu: parseOrThrow(
      Menu,
      { ...menu, sections },
      { slug: menu.slug, file: 'menu.json (after overrides)' },
    ),
    notes,
  };
}
