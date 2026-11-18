// Removes third-party keys, session tokens and tracking IDs from saved HTML before it is committed.
// The pages are public, but these values belong to the source site, not to us.

export const SECRET_PATTERNS: readonly { name: string; pattern: RegExp; replacement: string }[] = [
  { name: 'Google API key', pattern: /AIza[0-9A-Za-z_-]{35}/g, replacement: 'AIza_REDACTED' },
  {
    name: 'Maps session token',
    pattern: /sessiontoken=[0-9a-f-]{36}/g,
    replacement: 'sessiontoken=REDACTED',
  },
  {
    name: 'CSRF token',
    pattern: /(<meta name="csrf-token" content=")[^"]*(")/g,
    replacement: '$1REDACTED$2',
  },
  {
    name: 'form token',
    pattern: /(name="_token"[^>]*value=")[^"]*(")/g,
    replacement: '$1REDACTED$2',
  },
  {
    name: 'Analytics ID',
    pattern: /\b(?:UA-\d+-\d+|G-[A-Z0-9]{8,}|GTM-[A-Z0-9]+)\b/g,
    replacement: 'ANALYTICS_REDACTED',
  },
];

export function scrub(html: string): string {
  return SECRET_PATTERNS.reduce(
    (out, { pattern, replacement }) => out.replace(pattern, replacement),
    html,
  );
}

/** Names of the patterns that still match unredacted values, for tests that guard committed fixtures. */
export function findSecrets(html: string): string[] {
  return SECRET_PATTERNS.filter(({ pattern }) =>
    [...html.matchAll(pattern)].some((m) => !m[0].includes('REDACTED')),
  ).map(({ name }) => name);
}
