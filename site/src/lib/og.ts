// Open Graph card (US-6 AC3): 1200×630 SVG, rendered to PNG at build time by the og.png endpoint.
// Generic font stacks only: the renderer (librsvg) can't load the site's woff2 fonts.

export const OG_SIZE = { width: 1200, height: 630 } as const;

export interface OgCard {
  name: string;
  subtitle: string;
  cta: string;
  offer?: string | undefined;
  /** "Website concept by Haven Studios" on demos, so a shared link never passes for the official site. */
  footnote?: string | undefined;
  colors: { primary: string; accent: string };
  /** PNG data URI, already fitted into a LOGO_BOX square. */
  logo?: string | undefined;
}

export const LOGO_BOX = 200;

export const escapeXml = (s: string): string =>
  s.replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c] ?? c,
  );

/** Greedy word wrap; the last kept line gets an ellipsis when text is cut. */
export function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= maxChars || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines)
    return lines.map((l) => (l.length > maxChars ? `${l.slice(0, maxChars - 1)}…` : l));
  const kept = lines.slice(0, maxLines);
  const last = kept[maxLines - 1] ?? '';
  kept[maxLines - 1] = `${last.slice(0, maxChars - 1).trimEnd()}…`;
  return kept;
}

const SERIF = "Georgia, 'DejaVu Serif', serif";
const SANS = "'Helvetica Neue', Arial, 'DejaVu Sans', sans-serif";

export function ogSvg(card: OgCard): string {
  const { width, height } = OG_SIZE;
  const x = 80;
  const nameLines = wrapText(card.name, card.logo ? 16 : 20, 2);
  const nameSize = nameLines.length > 1 ? 84 : 104;
  const nameTop = card.offer ? 200 : 230;
  const name = nameLines
    .map(
      (l, i) =>
        `<tspan x="${String(x)}" dy="${i ? String(nameSize * 1.05) : '0'}">${escapeXml(l)}</tspan>`,
    )
    .join('');
  const afterName = nameTop + nameSize * 1.05 * (nameLines.length - 1);
  const offer = card.offer ? wrapText(card.offer, 44, 1)[0] : undefined;
  const ctaWidth = Math.round(card.cta.length * 19 + 72);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}">
<rect width="100%" height="100%" fill="${card.colors.primary}"/>
<rect y="${String(height - 18)}" width="100%" height="18" fill="${card.colors.accent}"/>
${
  card.logo
    ? `<circle cx="${String(width - 80 - LOGO_BOX / 2 - 20)}" cy="${String(height / 2 - 20)}" r="${String(LOGO_BOX / 2 + 30)}" fill="#ffffff"/>
<image x="${String(width - 80 - LOGO_BOX - 20)}" y="${String(height / 2 - 20 - LOGO_BOX / 2)}" width="${String(LOGO_BOX)}" height="${String(LOGO_BOX)}" href="${card.logo}"/>`
    : ''
}
<text x="${String(x)}" y="${String(nameTop)}" font-family="${SERIF}" font-size="${String(nameSize)}" font-weight="700" fill="#ffffff">${name}</text>
<text x="${String(x)}" y="${String(afterName + 70)}" font-family="${SANS}" font-size="40" fill="#ffffff" fill-opacity="0.9">${escapeXml(card.subtitle)}</text>
${offer ? `<text x="${String(x)}" y="${String(afterName + 135)}" font-family="${SANS}" font-size="36" font-weight="700" fill="${card.colors.accent}">${escapeXml(offer)}</text>` : ''}
<rect x="${String(x)}" y="${String(height - 160)}" width="${String(ctaWidth)}" height="72" rx="36" fill="#ffffff"/>
<text x="${String(x + ctaWidth / 2)}" y="${String(height - 113)}" text-anchor="middle" font-family="${SANS}" font-size="32" font-weight="700" fill="${card.colors.primary}">${escapeXml(card.cta)}</text>
${card.footnote ? `<text x="${String(width - 80)}" y="${String(height - 50)}" text-anchor="end" font-family="${SANS}" font-size="24" fill="#ffffff" fill-opacity="0.8">${escapeXml(card.footnote)}</text>` : ''}
</svg>`;
}
