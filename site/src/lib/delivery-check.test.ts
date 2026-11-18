import { describe, expect, it } from 'vitest';
import { buildLookup, checkPostal, zoneReachKm, type Lookup } from './delivery-check.ts';
import type { DeliveryZone } from './geo.ts';

const ozias = { lat: 45.5450824, lng: -73.1861994 };
const zone: DeliveryZone = { kind: 'circle', center: ozias, radiusKm: 10 };
const lookup: Lookup = {
  fsas: {
    J3H: { lat: 45.53, lng: -73.21 }, // Otterburn Park, ~2.4 km
    H2X: { lat: 45.51, lng: -73.57 }, // downtown Montréal, ~30 km
  },
  districts: {
    H3: { lat: 45.49, lng: -73.6 }, // central Montréal, ~33 km
    J3: { lat: 45.55, lng: -73.25 }, // around the restaurant
  },
};

describe('checkPostal (ADR-023)', () => {
  it('is in the zone for a nearby known FSA', () => {
    expect(checkPostal('j3h 2b1', zone, ozias, lookup)).toMatchObject({ status: 'in', fsa: 'J3H' });
  });

  it('is out of the zone for a far known FSA, with the distance', () => {
    const r = checkPostal('H2X 1Y4', zone, ozias, lookup);
    expect(r).toMatchObject({ status: 'out', fsa: 'H2X' });
    expect(r.status === 'out' && r.distanceKm).toBeGreaterThan(25);
  });

  it('refuses an unknown FSA whose district is clearly too far, flagged as an estimate', () => {
    expect(checkPostal('H3A 3G4', zone, ozias, lookup)).toMatchObject({
      status: 'out',
      fsa: 'H3A',
      estimated: true,
    });
  });

  it('never refuses an unknown FSA near the zone: the restaurant confirms by phone', () => {
    expect(checkPostal('J3N 1A1', zone, ozias, lookup)).toEqual({ status: 'unknown', fsa: 'J3N' });
    expect(checkPostal('K1A 0B1', zone, ozias, lookup)).toEqual({ status: 'unknown', fsa: 'K1A' });
  });

  it('needs a complete postal code', () => {
    expect(checkPostal('J3H', zone, ozias, lookup)).toEqual({ status: 'invalid' });
    expect(checkPostal('', zone, ozias, lookup)).toEqual({ status: 'invalid' });
  });
});

describe('zoneReachKm / buildLookup', () => {
  it('measures a polygon by its farthest point', () => {
    const poly: DeliveryZone = {
      kind: 'polygon',
      points: [ozias, { lat: ozias.lat + 0.1, lng: ozias.lng }],
    };
    expect(zoneReachKm(poly, ozias)).toBeCloseTo(11.1, 0);
    expect(zoneReachKm(zone, ozias)).toBe(10);
  });

  it('keeps nearby FSAs and averages every district', () => {
    const l = buildLookup(
      {
        J3H: { lat: 45.5, lng: -73.2 },
        J3G: { lat: 45.6, lng: -73.2 },
        H3E: { lat: 45.46, lng: -73.55 },
      },
      ozias,
      20,
    );
    expect(Object.keys(l.fsas).sort()).toEqual(['J3G', 'J3H']);
    expect(l.districts).toEqual({
      J3: { lat: 45.55, lng: -73.2 },
      H3: { lat: 45.46, lng: -73.55 },
    });
  });
});
