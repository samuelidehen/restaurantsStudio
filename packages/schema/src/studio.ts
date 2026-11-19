import { z } from 'zod';

/**
 * `content/studio.json`: Haven Studios' own contact details for the pitch kit (spec §7, deferred to
 * the owner). Missing fields print as "to be completed" and mark the PDFs as drafts.
 */
export const Studio = z.strictObject({
  name: z.string().min(1),
  email: z.email().optional(),
  phone: z
    .string()
    .regex(/\d{3}\D*\d{4}$/, 'must be a phone number')
    .optional(),
  website: z.url({ protocol: /^https?$/ }).optional(),
});

export type Studio = z.infer<typeof Studio>;

/** The contact fields still missing; a pitch document is a draft until this is empty. */
export const missingStudioFields = (s: Studio): ('email' | 'phone' | 'website')[] =>
  (['email', 'phone', 'website'] as const).filter((k) => !s[k]);
