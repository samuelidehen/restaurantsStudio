import { describe, expect, it } from 'vitest';
import { checkPostal, nearbyCentroids } from './delivery-check.ts';
import type { DeliveryZone } from './geo.ts';

const ozias = { lat: 45.5450824, lng: -73.1861994 };
const zone: DeliveryZone = { kind: 'circle', center: ozias, radiusKm: 10 };
const centroids = {
  J3H: { lat: 45.53, lng: -73.21 }, // Otterburn Park, ~2.4 km
  H2X: { lat: 45.51, lng: -73.57 }, // downtown Montréal, ~30 km
};

describe('checkPostal (ADR-023)', () => {
  it('is in the zone for a nearby FSA', () => {
    expect(checkPostal('j3h 2b1', zone, ozias, centroids)).toMatchObject({
      status: 'in',
      fsa: 'J3H',
    });
  });

  it('is out of the zone for a far FSA, with the distance', () => {
    const r = checkPostal('H2X 1Y4', zone, ozias, centroids);
    expect(r.status).toBe('out');
    expect(r.status === 'out' && r.distanceKm).toBeGreaterThan(25);
  });

  it('is unknown, not refused, for an FSA without data', () => {
    expect(checkPostal('J0L 1A0', zone, ozias, centroids)).toEqual({
      status: 'unknown',
      fsa: 'J0L',
    });
  });

  it('needs a complete postal code', () => {
    expect(checkPostal('J3H', zone, ozias, centroids)).toEqual({ status: 'invalid' });
    expect(checkPostal('', zone, ozias, centroids)).toEqual({ status: 'invalid' });
  });
});

describe('nearbyCentroids', () => {
  it('keeps only centroids within range and drops extra fields', () => {
    expect(
      nearbyCentroids(
        { J3H: { ...centroids.J3H, n: 5 }, H2X: { ...centroids.H2X, n: 9 } },
        ozias,
        20,
      ),
    ).toEqual({
      J3H: centroids.J3H,
    });
  });
});
