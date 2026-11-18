/**
 * The subset of robots.txt we need: `Disallow`/`Allow` rules in the `User-agent: *` group,
 * longest match wins. Wildcards are treated literally, which errs on the side of not fetching.
 */
export function robotsAllows(robotsTxt: string, path: string): boolean {
  const rules: { allow: boolean; prefix: string }[] = [];
  let inStarGroup = false;
  let lastWasAgent = false;
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const sep = line.indexOf(':');
    if (sep < 0) continue;
    const key = line.slice(0, sep).trim().toLowerCase();
    const value = line.slice(sep + 1).trim();
    if (key === 'user-agent') {
      inStarGroup = (lastWasAgent && inStarGroup) || value === '*';
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!inStarGroup || (key !== 'allow' && key !== 'disallow') || value === '') continue;
    rules.push({ allow: key === 'allow', prefix: value.replace(/\*$/, '') });
  }
  const match = rules
    .filter((r) => path.startsWith(r.prefix))
    .sort((a, b) => b.prefix.length - a.prefix.length || Number(b.allow) - Number(a.allow))[0];
  return match?.allow ?? true;
}
