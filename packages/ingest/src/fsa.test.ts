import { describe, expect, it } from 'vitest';
import { fsaCentroids } from './fsa.ts';

describe('fsaCentroids (ADR-023)', () => {
  it('averages listings per FSA and skips rows without coordinates', () => {
    const csv = [
      'name,postal,lat,lng',
      'A,J3H 4A7,45.5,-73.2',
      'B,j3h2b1,45.6,-73.1',
      'C,H1R 1X3,45.58,-73.6',
      'D,H2X 1Y4,,',
      'E,12345,45,-73',
    ].join('\n');
    expect(fsaCentroids(csv)).toEqual({
      H1R: { lat: 45.58, lng: -73.6, n: 1 },
      J3H: { lat: 45.55, lng: -73.15, n: 2 },
    });
  });
});
