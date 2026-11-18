import { z } from 'zod';

/** `deploy.json`: generated once per restaurant and never rotated by tooling (ADR-013). */
export const Deploy = z.strictObject({
  token: z.string().regex(/^[a-z2-7]{8}$/, 'must be 8 lowercase base32 characters'),
});

export type Deploy = z.infer<typeof Deploy>;
