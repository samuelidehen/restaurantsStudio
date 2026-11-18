import { readFileSync } from 'node:fs';

/** The pilot demo used by e2e and Lighthouse; built by `pnpm demo:build ozias-pizza`. */
export const SLUG = process.env['E2E_SLUG'] ?? 'ozias-pizza';
const { token } = JSON.parse(readFileSync(`content/restaurants/${SLUG}/deploy.json`, 'utf8')) as {
  token: string;
};
export const DEMO = `/${SLUG}-${token}/`;
