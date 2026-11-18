import { fsaOf, haversineKm, inZone, type DeliveryZone, type LatLng } from './geo.ts';

export type DeliveryCheck =
  | { status: 'invalid' }
  | { status: 'unknown'; fsa: string }
  | { status: 'in' | 'out'; fsa: string; distanceKm: number; estimated?: true };

/** An estimate from the postal district is only trusted when it's clearly outside the zone. */
export const ESTIMATE_MARGIN_KM = 10;

/** How far the zone reaches from the restaurant: the radius, or the farthest polygon point. */
export const zoneReachKm = (zone: DeliveryZone, origin: LatLng): number =>
  zone.kind === 'circle'
    ? zone.radiusKm
    : Math.max(0, ...zone.points.map((p) => haversineKm(origin, p)));

export interface Lookup {
  /** FSA (`J3H`) → centroid, for FSAs near the restaurant. */
  fsas: Record<string, LatLng>;
  /** Postal district (`H3`) → centroid of all its known FSAs, for FSAs we have no data for. */
  districts: Record<string, LatLng>;
}

/**
 * Is this postal code in the delivery zone? The demo looks the FSA up in a small centroid table
 * instead of geocoding, so the address never leaves the browser (ADR-023):
 * - a known FSA is checked against the zone;
 * - an unknown FSA is estimated from its postal district and refused only when that estimate is
 *   farther than the zone's reach plus a safety margin; otherwise the restaurant confirms by phone.
 */
export function checkPostal(
  postal: string,
  zone: DeliveryZone,
  origin: LatLng,
  lookup: Lookup,
): DeliveryCheck {
  const fsa = /^\s*[A-Za-z]\d[A-Za-z]\s*\d[A-Za-z]\d\s*$/.test(postal) ? fsaOf(postal) : undefined;
  if (!fsa) return { status: 'invalid' };
  const point = lookup.fsas[fsa];
  if (point) {
    return {
      status: inZone(point, zone) ? 'in' : 'out',
      fsa,
      distanceKm: roundKm(haversineKm(origin, point)),
    };
  }
  const district = lookup.districts[fsa.slice(0, 2)];
  if (district) {
    const distanceKm = haversineKm(origin, district);
    if (distanceKm > zoneReachKm(zone, origin) + ESTIMATE_MARGIN_KM) {
      return { status: 'out', fsa, distanceKm: roundKm(distanceKm), estimated: true };
    }
  }
  return { status: 'unknown', fsa };
}

const roundKm = (km: number): number => Math.round(km * 10) / 10;

/** Builds the page's lookup: nearby FSAs in full, every postal district as one averaged point. */
export function buildLookup(
  centroids: Record<string, LatLng>,
  origin: LatLng,
  withinKm: number,
): Lookup {
  const sums = new Map<string, { lat: number; lng: number; n: number }>();
  const fsas: Record<string, LatLng> = {};
  for (const [fsa, c] of Object.entries(centroids)) {
    if (haversineKm(origin, c) <= withinKm) fsas[fsa] = { lat: c.lat, lng: c.lng };
    const key = fsa.slice(0, 2);
    const s = sums.get(key) ?? { lat: 0, lng: 0, n: 0 };
    sums.set(key, { lat: s.lat + c.lat, lng: s.lng + c.lng, n: s.n + 1 });
  }
  const round = (x: number) => Math.round(x * 1e4) / 1e4;
  const districts = Object.fromEntries(
    [...sums.entries()].map(([k, s]) => [k, { lat: round(s.lat / s.n), lng: round(s.lng / s.n) }]),
  );
  return { fsas, districts };
}
