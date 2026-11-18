import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findSecrets, scrub } from '../../scripts/lib/scrub.ts';

const fakeGoogleKey = `AIza${'x'.repeat(35)}`;
const sample = [
  '<meta name="csrf-token" content="qxb4HjYIwT8HrTlECCdAM48lkD6htqjxMyKWlQ1P" />',
  `<script src="https://maps.googleapis.com/maps/api/js?key=${fakeGoogleKey}&sessiontoken=98ee3dfe-e360-4956-a3d7-72609e0bf419"></script>`,
  "<script>ga('create', 'UA-137519503-1');</script>",
  '<input type="hidden" name="_token" value="abc123">',
].join('\n');

describe('scrub', () => {
  it('finds every kind of secret in raw HTML', () => {
    expect(findSecrets(sample)).toEqual([
      'Google API key',
      'Maps session token',
      'CSRF token',
      'form token',
      'Analytics ID',
    ]);
  });

  it('redacts them and is idempotent', () => {
    const once = scrub(sample);
    expect(findSecrets(once)).toEqual([]);
    expect(scrub(once)).toBe(once);
    expect(once).toContain('<meta name="csrf-token" content="REDACTED" />');
  });

  it('leaves committed menu fixtures free of secrets', () => {
    const dir = 'tests/fixtures/menus';
    const files = readdirSync(dir).filter((f) => f.endsWith('.html'));
    expect(files.length).toBeGreaterThanOrEqual(6);
    for (const file of files) {
      expect(findSecrets(readFileSync(`${dir}/${file}`, 'utf8')), file).toEqual([]);
    }
  });
});
