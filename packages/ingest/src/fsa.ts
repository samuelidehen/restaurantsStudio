import { parseCsvRecords } from './csv.ts';

export interface FsaCentroid {
  lat: number;
  lng: number;
  /** How many listings the centroid averages; 1 is a rough guess. */
  n: number;
}

/**
 * Forward sortation area (first 3 postal characters) → mean lat/lng of the listings in it.
 * The demo's delivery check uses this instead of geocoding, so no address leaves the browser (ADR-023).
 */
export function fsaCentroids(csv: string): Record<string, FsaCentroid> {
  const sums = new Map<string, { lat: number; lng: number; n: number }>();
  for (const row of parseCsvRecords(csv)) {
    const fsa = /^\s*([A-Za-z]\d[A-Za-z])/.exec(row['postal'] ?? '')?.[1]?.toUpperCase();
    const lat = Number(row['lat']);
    const lng = Number(row['lng']);
    if (!fsa || !row['lat'] || !row['lng'] || !Number.isFinite(lat) || !Number.isFinite(lng))
      continue;
    const s = sums.get(fsa) ?? { lat: 0, lng: 0, n: 0 };
    sums.set(fsa, { lat: s.lat + lat, lng: s.lng + lng, n: s.n + 1 });
  }
  const round = (x: number) => Math.round(x * 1e5) / 1e5;
  return Object.fromEntries(
    [...sums.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([fsa, s]) => [fsa, { lat: round(s.lat / s.n), lng: round(s.lng / s.n), n: s.n }]),
  );
}
