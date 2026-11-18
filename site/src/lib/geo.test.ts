import { describe, expect, it } from 'vitest';
import type { Restaurant } from '@rdsf/schema';
import { deliveryZone, fsaOf, haversineKm, inZone, pointInPolygon } from './geo.ts';

const ozias = { lat: 45.5450824, lng: -73.1861994 };
const restaurant = (deliveryArea?: Restaurant['deliveryArea']) =>
  ({ geo: ozias, ...(deliveryArea ? { deliveryArea } : {}) }) as Restaurant;

describe('haversineKm', () => {
  it('measures 0.1° of latitude as about 11.1 km', () => {
    expect(haversineKm({ lat: 45.5, lng: -73.6 }, { lat: 45.6, lng: -73.6 })).toBeCloseTo(11.12, 1);
    expect(haversineKm(ozias, ozias)).toBe(0);
  });
});

describe('pointInPolygon', () => {
  const square = [
    { lat: 0, lng: 0 },
    { lat: 0, lng: 1 },
    { lat: 1, lng: 1 },
    { lat: 1, lng: 0 },
  ];
  it('tells inside from outside', () => {
    expect(pointInPolygon({ lat: 0.5, lng: 0.5 }, square)).toBe(true);
    expect(pointInPolygon({ lat: 1.5, lng: 0.5 }, square)).toBe(false);
  });
});

describe('deliveryZone (ADR-021)', () => {
  it('uses brand.json radius first, then the published area, then 10 km', () => {
    expect(
      deliveryZone(restaurant({ kind: 'circle', radiusKm: 3 }), { deliveryRadiusKm: 6 }),
    ).toMatchObject({
      radiusKm: 6,
    });
    expect(deliveryZone(restaurant({ kind: 'circle', radiusKm: 3 }), {})).toMatchObject({
      radiusKm: 3,
    });
    expect(deliveryZone(restaurant(), {})).toMatchObject({ kind: 'circle', radiusKm: 10 });
  });

  it('checks a point against a circle and a polygon', () => {
    const circle = deliveryZone(restaurant({ kind: 'circle', radiusKm: 10 }), {});
    expect(inZone({ lat: 45.55, lng: -73.2 }, circle)).toBe(true);
    expect(inZone({ lat: 45.5, lng: -73.6 }, circle)).toBe(false); // downtown Montréal, ~32 km

    const poly = deliveryZone(
      restaurant({
        kind: 'polygon',
        points: [
          { lat: 45.5, lng: -73.3 },
          { lat: 45.5, lng: -73.1 },
          { lat: 45.6, lng: -73.1 },
          { lat: 45.6, lng: -73.3 },
        ],
      }),
      {},
    );
    expect(inZone(ozias, poly)).toBe(true);
    expect(inZone({ lat: 45.7, lng: -73.2 }, poly)).toBe(false);
  });
});

describe('fsaOf', () => {
  it('extracts the forward sortation area', () => {
    expect(fsaOf('J3H 4A7')).toBe('J3H');
    expect(fsaOf('h9b2x3')).toBe('H9B');
    expect(fsaOf(' J3H ')).toBe('J3H');
    expect(fsaOf('12345')).toBeUndefined();
  });
});
