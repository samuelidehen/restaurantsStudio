// Before/after one-pager (T052, US-7 AC2): HTML for one Letter page per language, printed to PDF
// by Playwright. Inputs are plain data so the layout is testable without a browser.
import type { Audit, SiteChecks, Studio } from '@rdsf/schema';
import { missingStudioFields } from '@rdsf/schema';
import { COPY, type PitchLang } from './copy.ts';

export interface PitchInput {
  name: string;
  city: string;
  audit: Audit;
  /** data: URIs */
  phoneShot: string;
  logo?: string | undefined;
  font?: string | undefined;
  /** QR code as SVG markup, linking to the demo. */
  qrSvg: string;
  colors: { primary: string; ink: string; accent: string; onAccent: string };
  studio: Studio;
  offerPercent?: number | undefined;
}

export const esc = (s: string): string =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

type Cell = { text: string; good: boolean | undefined };

/** The comparison rows: [label, today, with the demo]. */
export function comparisonRows(lang: PitchLang, audit: Audit): [string, Cell, Cell][] {
  const c = COPY[lang];
  const before = audit.current.checks;
  const lhBefore = audit.current.lighthouse;
  const lhAfter = audit.demo.lighthouse;
  const unknown: Cell = {
    text: audit.current.url ? c.notChecked : '—',
    good: undefined,
  };
  const yesNo = (v: boolean | undefined): Cell =>
    v === undefined ? unknown : { text: v ? c.yes : c.no, good: v };
  const score = (n: number | undefined): Cell =>
    n === undefined ? unknown : { text: `${String(n)}/100`, good: n >= 90 };
  const pick = (k: keyof SiteChecks) => (before ? (before[k] as boolean) : undefined);
  const orderingBefore: Cell = before
    ? { text: c.ordering[before.ordering], good: before.ordering === 'direct' }
    : unknown;
  return [
    [c.rows.speed, score(lhBefore?.performance), score(lhAfter?.performance)],
    [c.rows.accessibility, score(lhBefore?.accessibility), score(lhAfter?.accessibility)],
    [c.rows.ordering, orderingBefore, { text: c.orderingAfter, good: true }],
    [c.rows.french, yesNo(pick('french')), yesNo(audit.demo.checks.french)],
    [c.rows.schema, yesNo(pick('schema')), yesNo(audit.demo.checks.schema)],
    [c.rows.https, yesNo(pick('https')), yesNo(audit.demo.checks.https)],
  ];
}

const cell = ({ text, good }: Cell) =>
  `<td class="${good === undefined ? 'na' : good ? 'ok' : 'ko'}"><span class="mark" aria-hidden="true">${good === undefined ? '' : good ? '✓' : '✕'}</span>${esc(text)}</td>`;

export function studioLine(lang: PitchLang, studio: Studio): string {
  const missing = `<span class="missing">[${COPY[lang].missing}]</span>`;
  const parts = [
    `<strong>${esc(studio.name)}</strong>`,
    studio.email ? esc(studio.email) : missing,
    studio.phone ? esc(studio.phone) : missing,
    studio.website ? esc(studio.website.replace(/^https?:\/\//, '').replace(/\/$/, '')) : missing,
  ];
  return parts.join(' · ');
}

/** Shared document head: page size, fonts and the restaurant's colours. */
export function documentHead(
  p: Pick<PitchInput, 'font' | 'colors' | 'name'>,
  title: string,
  size: string,
): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
${p.font ? `@font-face{font-family:Display;src:url(${p.font}) format('woff2');font-weight:300 900}` : ''}
@page{size:${size};margin:0}
:root{--primary:${p.colors.primary};--ink:${p.colors.ink};--accent:${p.colors.accent};--on-accent:${p.colors.onAccent}}
*{box-sizing:border-box}
body{margin:0;font:10.5pt/1.45 -apple-system,'Helvetica Neue',Arial,sans-serif;color:#1d1d1f;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,.display{font-family:Display,Georgia,serif;font-weight:650;letter-spacing:-.01em}
.page{position:relative;overflow:hidden;page-break-after:always;break-after:page}
.page:last-child{page-break-after:auto;break-after:auto}
.draft{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;font:700 110pt/1 Arial,sans-serif;color:rgba(200,0,0,.07);transform:rotate(-28deg)}
.missing{color:#b00020;font-weight:600}
</style>`;
}

function page(lang: PitchLang, p: PitchInput, draft: boolean): string {
  const c = COPY[lang];
  const rows = comparisonRows(lang, p.audit);
  const current = p.audit.current.url
    ? esc(p.audit.current.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))
    : c.noSite;
  return `<section class="page onepager" lang="${lang === 'fr' ? 'fr-CA' : 'en-CA'}">
${draft ? `<div class="draft">${c.draft}</div>` : ''}
<header class="band">
  ${p.logo ? `<img class="logo" src="${p.logo}" alt="">` : ''}
  <div><p class="kicker">${c.kicker}</p><h1>${esc(p.name)}</h1></div>
</header>
<div class="body">
  <figure class="phone"><img src="${p.phoneShot}" alt=""></figure>
  <div class="main">
    <p class="intro">${esc(c.intro(p.name, p.city))}</p>
    <table>
      <thead><tr><th></th><th>${c.today}<small>${current}</small></th><th>${c.withUs}</th></tr></thead>
      <tbody>${rows.map(([label, before, after]) => `<tr><th scope="row">${esc(label)}</th>${cell(before)}${cell(after)}</tr>`).join('')}</tbody>
    </table>
    <p class="note">${c.scoreNote}</p>
    <h2>${c.benefits}</h2>
    <ul>${c
      .points(p.offerPercent)
      .map((t) => `<li>${esc(t)}</li>`)
      .join('')}</ul>
  </div>
</div>
<footer>
  <div class="qr">${p.qrSvg}</div>
  <div><p class="scan display">${c.scan}</p><p class="url">${esc(p.audit.demo.url.replace(/^https:\/\//, ''))}</p><p class="small">${c.demoNote}</p></div>
  <p class="studio">${studioLine(lang, p.studio)}</p>
</footer>
</section>`;
}

/** Two Letter pages, French then English. Marked as a draft while studio contact details are missing. */
export function onePagerHtml(p: PitchInput): string {
  const draft = missingStudioFields(p.studio).length > 0;
  return `${documentHead(p, `${p.name}: before/after`, 'letter')}<style>
.onepager{width:8.5in;height:11in;display:flex;flex-direction:column}
.band{display:flex;align-items:center;gap:.3in;padding:.4in .6in .3in;background:var(--ink);color:#fff;border-bottom:.08in solid var(--primary)}
.band .logo{width:.95in;height:.95in;object-fit:contain;background:#fff;border-radius:.18in;padding:.06in}
.kicker{margin:0;font-size:11pt;letter-spacing:.06em;text-transform:uppercase;opacity:.85}
.band h1{margin:.04in 0 0;font-size:34pt;line-height:1.05}
.body{flex:1;display:flex;gap:.4in;padding:.32in .6in .1in}
.phone{margin:0;flex:0 0 2.35in}
.phone img{width:100%;border-radius:.28in;border:.07in solid #111;box-shadow:0 .06in .2in rgba(0,0,0,.18)}
.main{flex:1;min-width:0}
.intro{margin:0 0 .18in;font-size:11.5pt}
table{width:100%;border-collapse:collapse;font-size:10pt}
thead th{text-align:left;font-size:9.5pt;text-transform:uppercase;letter-spacing:.04em;color:#555;padding:0 .08in .06in}
thead th small{display:block;text-transform:none;letter-spacing:0;font-weight:400;color:#777;overflow-wrap:anywhere}
thead th:last-child{color:var(--primary)}
tbody th{text-align:left;font-weight:600;padding:.08in;width:36%}
tbody tr{border-top:1px solid #e5e5e5}
td{padding:.08in;vertical-align:top}
.mark{display:inline-block;width:1.2em;font-weight:700}
td.ok .mark{color:#1e7b34}td.ko .mark{color:#b00020}td.ko{color:#6b1d1d}td.na{color:#777}
td:last-child{font-weight:600}
.note{font-size:8pt;color:#777;margin:.06in 0 .16in}
h2{font-size:15pt;margin:0 0 .08in;color:var(--primary)}
ul{margin:0;padding-left:1.1em}li{margin:.04in 0}
footer{display:grid;grid-template-columns:1.1in 1fr;grid-template-rows:auto auto;gap:.04in .3in;align-items:center;padding:.2in .6in .3in;border-top:1px solid #e5e5e5}
.qr svg{width:1.1in;height:1.1in;display:block}
.scan{margin:0;font-size:16pt;color:var(--primary)}
.url{margin:.02in 0;font-weight:600;overflow-wrap:anywhere}
.small{margin:0;font-size:8pt;color:#777}
.studio{grid-column:1/-1;margin:.08in 0 0;font-size:9pt;color:#444}
</style></head><body>${page('fr', p, draft)}${page('en', p, draft)}</body></html>`;
}
