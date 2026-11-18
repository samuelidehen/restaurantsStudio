import { z } from 'zod';
import { AssetPath, Cents, DeltaCents, IsoDateTime, Localized, Slug } from './common.ts';

export const OptionChoice = z.strictObject({
  id: z.string().min(1),
  name: Localized,
  priceDeltaCents: DeltaCents,
});

/** Sizes, toppings… Not in the public HTML, so most groups are `assumed` (US-2 AC4). */
export const OptionGroup = z
  .strictObject({
    id: z.string().min(1),
    name: Localized,
    min: z.number().int().nonnegative(),
    max: z.number().int().positive(),
    source: z.enum(['scraped', 'assumed', 'manual']),
    choices: z.array(OptionChoice).min(1),
  })
  .refine((g) => g.max >= g.min, { message: 'max must be ≥ min', path: ['max'] })
  .refine((g) => g.min <= g.choices.length, {
    message: 'min cannot exceed the number of choices',
    path: ['min'],
  });

export const ItemTag = z.enum(['popular', 'spicy', 'vegetarian', 'new']);
export const ItemFlag = z.enum(['missing-price', 'assumed-options', 'needs-review']);

export const Item = z
  .strictObject({
    id: z.string().min(1),
    name: Localized,
    description: Localized.optional(),
    priceCents: Cents.nullable(),
    priceIsFrom: z.boolean(),
    options: z.array(OptionGroup),
    tags: z.array(ItemTag),
    flags: z.array(ItemFlag),
  })
  .refine((i) => i.priceCents !== null || i.flags.includes('missing-price'), {
    message: "an item without a price must be flagged 'missing-price' (US-2 AC3)",
    path: ['flags'],
  })
  .refine(
    (i) => !i.options.some((g) => g.source === 'assumed') || i.flags.includes('assumed-options'),
    {
      message: "an item with assumed options must be flagged 'assumed-options'",
      path: ['flags'],
    },
  );

export const Section = z.strictObject({
  id: z.string().min(1),
  name: Localized,
  description: Localized.optional(),
  imageRef: AssetPath.optional(),
  items: z.array(Item),
});

export const Menu = z
  .strictObject({
    slug: Slug,
    fetchedAt: IsoDateTime,
    currency: z.enum(['CAD', 'USD']),
    sections: z.array(Section).min(1),
  })
  .superRefine((menu, ctx) => {
    const seen = new Set<string>();
    menu.sections.forEach((section, s) => {
      section.items.forEach((item, i) => {
        if (seen.has(item.id)) {
          ctx.addIssue({
            code: 'custom',
            message: `duplicate item id "${item.id}"`,
            path: ['sections', s, 'items', i, 'id'],
          });
        }
        seen.add(item.id);
      });
    });
  });

export type OptionChoice = z.infer<typeof OptionChoice>;
export type OptionGroup = z.infer<typeof OptionGroup>;
export type ItemTag = z.infer<typeof ItemTag>;
export type ItemFlag = z.infer<typeof ItemFlag>;
export type Item = z.infer<typeof Item>;
export type Section = z.infer<typeof Section>;
export type Menu = z.infer<typeof Menu>;
