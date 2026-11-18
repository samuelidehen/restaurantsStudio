// pnpm data:fsa → site/src/data/fsa-centroids.json, the demo's postal-code lookup (ADR-023).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fsaCentroids } from '../fsa.ts';

const OUT = 'site/src/data/fsa-centroids.json';
const centroids = fsaCentroids(readFileSync('data/raw/restomenu_restaurants.csv', 'utf8'));
mkdirSync('site/src/data', { recursive: true });
writeFileSync(OUT, `${JSON.stringify(centroids, null, 2)}\n`);
console.log(`✓ ${String(Object.keys(centroids).length)} FSAs → ${OUT}`);
