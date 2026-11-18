import { z } from 'zod';
import { Cents, Localized } from './common.ts';
import { ItemTag, OptionGroup } from './menu.ts';

/**
 * `menu-overrides.json`: hand-written corrections applied by `data:parse` after parsing
 * (spec US-2 AC5, ADR-022). Tooling never writes it. Keys are item ids / section ids.
 */
export const MenuOverrides = z.strictObject({
  sections: z
    .record(
      z.string().min(1),
      z.strictObject({
        hidden: z.boolean().optional(),
        name: Localized.optional(),
        // Replaces the options of every item in the section (e.g. the real pizza sizes).
        options: z.array(OptionGroup).optional(),
      }),
    )
    .optional(),
  items: z
    .record(
      z.string().min(1),
      z.strictObject({
        hidden: z.boolean().optional(),
        name: Localized.optional(),
        description: Localized.optional(),
        priceCents: Cents.optional(),
        options: z.array(OptionGroup).optional(),
        tags: z.array(ItemTag).optional(),
      }),
    )
    .optional(),
});

export type MenuOverrides = z.infer<typeof MenuOverrides>;
