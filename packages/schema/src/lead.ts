import { z } from 'zod';
import { IsoDate, Slug } from './common.ts';

/** Pitch pipeline (US-7 AC4): not-contacted → demo-built → pitched → follow-up → won/lost. */
export const LeadStatus = z.enum([
  'not-contacted',
  'demo-built',
  'pitched',
  'follow-up',
  'won',
  'lost',
]);

export const Lead = z.strictObject({
  slug: Slug,
  status: LeadStatus,
  contact: z.string().min(1).optional(),
  lastTouch: IsoDate.optional(),
  notes: z.string().optional(),
});

export type LeadStatus = z.infer<typeof LeadStatus>;
export type Lead = z.infer<typeof Lead>;
