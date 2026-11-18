import { DELIVERY_DEFAULTS, type Brand, type Restaurant } from '@rdsf/schema';

export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_KM = 6371;
const rad = (deg: number): number => (deg * Math.PI) / 180;

/** Great-circle distance in km. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

/** Ray casting; fine for city-sized polygons where the Earth's curvature doesn't matter. */
export function pointInPolygon(p: LatLng, polygon: LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (!a || !b) continue;
    if (
      a.lat > p.lat !== b.lat > p.lat &&
      p.lng < ((b.lng - a.lng) * (p.lat - a.lat)) / (b.lat - a.lat) + a.lng
    ) {
      inside = !inside;
    }
  }
  return inside;
}

export type DeliveryZone =
  { kind: 'circle'; center: LatLng; radiusKm: number } | { kind: 'polygon'; points: LatLng[] };

/** brand.json radius > published service area (ADR-021) > default 10 km circle. */
export function deliveryZone(
  restaurant: Restaurant,
  brand: Pick<Brand, 'deliveryRadiusKm'>,
): DeliveryZone {
  if (brand.deliveryRadiusKm !== undefined) {
    return { kind: 'circle', center: restaurant.geo, radiusKm: brand.deliveryRadiusKm };
  }
  const area = restaurant.deliveryArea;
  if (area?.kind === 'polygon') return { kind: 'polygon', points: area.points };
  return {
    kind: 'circle',
    center: restaurant.geo,
    radiusKm: area?.kind === 'circle' ? area.radiusKm : DELIVERY_DEFAULTS.deliveryRadiusKm,
  };
}

export function inZone(point: LatLng, zone: DeliveryZone): boolean {
  return zone.kind === 'circle'
    ? haversineKm(zone.center, point) <= zone.radiusKm
    : pointInPolygon(point, zone.points);
}

/** `H9B 2X3` / `h9b2x3` → `H9B` (Canadian forward sortation area), or undefined. */
export function fsaOf(postal: string): string | undefined {
  const m = /^\s*([A-Za-z]\d[A-Za-z])\s*\d?[A-Za-z]?\d?\s*$/.exec(postal);
  return m?.[1]?.toUpperCase();
}
