import { describe, expect, it } from 'vitest';
import { leadSummary, parseLeads, serializeLeads, today, updateLead } from './leads.ts';

const HEADER = 'slug,name,city,status,contact,last_touch,notes\n';
const ozias = { slug: 'ozias-pizza', name: 'Ozias Pizza', city: 'Otterburn Park' };

describe('leads tracker (T054)', () => {
  it('adds a row, then appends dated notes as the pitch moves on', () => {
    let rows = updateLead([], { ...ozias, status: 'demo-built' }, '2026-11-19');
    rows = updateLead(
      rows,
      {
        ...ozias,
        status: 'pitched',
        note: 'Owner liked the menu, call Friday',
        contact: 'Marc, 450 446-0909',
      },
      '2026-11-20',
    );
    rows = updateLead(rows, { ...ozias, status: 'follow-up', note: 'Wants pricing' }, '2026-11-24');
    expect(rows).toEqual([
      {
        ...ozias,
        status: 'follow-up',
        lastTouch: '2026-11-24',
        contact: 'Marc, 450 446-0909',
        notes: '2026-11-20: Owner liked the menu, call Friday | 2026-11-24: Wants pricing',
      },
    ]);
  });

  it('rejects an unknown status', () => {
    expect(() => updateLead([], { ...ozias, status: 'maybe' }, '2026-11-19')).toThrow();
  });

  it('round-trips through CSV, quoting commas and quotes', () => {
    const rows = updateLead(
      [],
      { ...ozias, status: 'pitched', note: 'Said "yes, maybe"', contact: 'Marc, owner' },
      '2026-11-19',
    );
    const csv = serializeLeads(rows);
    expect(csv.startsWith(HEADER)).toBe(true);
    expect(csv).toContain('"Marc, owner"');
    expect(csv).toContain('"2026-11-19: Said ""yes, maybe"""');
    expect(parseLeads(csv)).toEqual(rows);
    expect(parseLeads(HEADER)).toEqual([]);
  });

  it('summarizes the pipeline and flags follow-ups gone quiet', () => {
    let rows = updateLead([], { ...ozias, status: 'pitched' }, '2026-11-01');
    rows = updateLead(
      rows,
      { slug: 'ibo-pizza', name: 'Ibo Pizza', city: 'X', status: 'demo-built' },
      '2026-11-01',
    );
    const { counts, stale } = leadSummary(rows, '2026-11-19');
    expect(counts).toContainEqual(['pitched', 1]);
    expect(counts).toContainEqual(['demo-built', 1]);
    expect(counts.map(([s]) => s)).toEqual([
      'not-contacted',
      'demo-built',
      'pitched',
      'follow-up',
      'won',
      'lost',
    ]);
    expect(stale.map((r) => r.slug)).toEqual(['ozias-pizza']);
  });

  it('dates in Montréal time', () => {
    expect(today(new Date('2026-11-20T03:30:00Z'))).toBe('2026-11-19');
  });
});
