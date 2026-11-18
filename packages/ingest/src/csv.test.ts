import { describe, expect, it } from 'vitest';
import { parseCsv, parseCsvRecords } from './csv.ts';

describe('parseCsv', () => {
  it('handles a BOM, quoted commas, doubled quotes and CRLF', () => {
    const text = '\uFEFFa,b,c\r\n1,"x, y","say ""hi"""\r\n2,,"multi\nline"\n';
    expect(parseCsv(text)).toEqual([
      ['a', 'b', 'c'],
      ['1', 'x, y', 'say "hi"'],
      ['2', '', 'multi\nline'],
    ]);
  });

  it('keeps a final row without a trailing newline', () => {
    expect(parseCsv('a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('throws on an unterminated quote', () => {
    expect(() => parseCsv('a\n"oops')).toThrow(/quoted field/);
  });
});

describe('parseCsvRecords', () => {
  it('maps rows to header keys and rejects ragged rows', () => {
    expect(parseCsvRecords('type,slug\nstandalone,ozias-pizza\n')).toEqual([
      { type: 'standalone', slug: 'ozias-pizza' },
    ]);
    expect(() => parseCsvRecords('a,b\n1\n')).toThrow(/line 2: expected 2 columns, got 1/);
  });
});
