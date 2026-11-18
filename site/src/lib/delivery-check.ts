import { fsaOf, haversineKm, inZone, type DeliveryZone, type LatLng } from './geo.ts';

export type DeliveryCheck =
  | { status: 'invalid' }
  | { status: 'unknown'; fsa: string }
  | { status: 'in' | 'out'; fsa: string; distanceKm: number };

/**
 * Is this postal code in the delivery zone? The demo looks the FSA up in a small centroid table
 * instead of geocoding, so the address never leaves the browser (ADR-023). Coarse by design: an FSA
 * we don't know is "unknown" (the restaurant confirms by phone), never a refusal.
 */
export function checkPostal(
  postal: string,
  zone: DeliveryZone,
  origin: LatLng,
  centroids: Record<string, LatLng>,
): DeliveryCheck {
  const fsa = /^\s*[A-Za-z]\d[A-Za-z]\s*\d[A-Za-z]\d\s*$/.test(postal) ? fsaOf(postal) : undefined;
  if (!fsa) return { status: 'invalid' };
  const point = centroids[fsa];
  if (!point) return { status: 'unknown', fsa };
  return {
    status: inZone(point, zone) ? 'in' : 'out',
    fsa,
    distanceKm: Math.round(haversineKm(origin, point) * 10) / 10,
  };
}

/** Only the centroids that could matter for this restaurant, to keep the page small. */
export function nearbyCentroids<T extends LatLng>(
  centroids: Record<string, T>,
  origin: LatLng,
  withinKm: number,
): Record<string, LatLng> {
  return Object.fromEntries(
    Object.entries(centroids)
      .filter(([, c]) => haversineKm(origin, c) <= withinKm)
      .map(([fsa, c]) => [fsa, { lat: c.lat, lng: c.lng }]),
  );
}
