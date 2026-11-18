// The private gallery page (T044, ADR-014): one card per built demo. Pure, so it's unit-tested.

export interface GalleryEntry {
  slug: string;
  /** dist folder, `<slug>-<token>`; the links are relative to /gallery/. */
  dir: string;
  name: string;
  city: string;
  cuisine: string[];
  template: string;
  items: number;
  /** Lead status from data/leads.csv, if tracked. */
  status?: string | undefined;
  /** Thumbnail path relative to /gallery/, if one was captured. */
  thumb?: string | undefined;
}

const esc = (s: string): string =>
  s.replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

export function galleryHtml(entries: GalleryEntry[], builtAt: Date, studio: string): string {
  const cards = [...entries]
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    .map(
      (e) => `<li class="card" data-slug="${esc(e.slug)}">
  ${e.thumb ? `<img src="${esc(e.thumb)}" alt="" width="360" height="736" loading="lazy">` : '<div class="nothumb"></div>'}
  <div class="body">
    <h2>${esc(e.name)}</h2>
    <p class="meta">${esc(e.city)} · ${esc(e.cuisine.slice(0, 3).join(', ') || '—')}</p>
    <p class="meta">${esc(e.template)} · ${String(e.items)} items${e.status ? ` · <span class="status">${esc(e.status)}</span>` : ''}</p>
    <p class="links"><a href="../${esc(e.dir)}/fr/">FR</a><a href="../${esc(e.dir)}/en/">EN</a></p>
  </div>
</li>`,
    )
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Demo gallery · ${esc(studio)}</title>
<style>
:root{--bg:#f6f5f2;--card:#fff;--text:#1f1a17;--muted:#5c534d;--line:#e4e0da;--link:#b3261e}
@media (prefers-color-scheme:dark){:root{--bg:#121212;--card:#1d1d1f;--text:#f2f2f2;--muted:#b0aca6;--line:#333;--link:#ff8a80}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
header{padding:24px 16px 8px;max-width:1200px;margin:auto}
h1{margin:0;font-size:1.6rem}
header p{margin:.25rem 0 0;color:var(--muted)}
ul{list-style:none;margin:0 auto;padding:16px;max-width:1200px;display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.card img,.nothumb{display:block;width:100%;height:auto;aspect-ratio:360/736;object-fit:cover;object-position:top;background:var(--line)}
.body{padding:12px 14px 14px}
h2{margin:0;font-size:1.05rem}
.meta{margin:.2rem 0 0;color:var(--muted);font-size:.875rem}
.status{font-weight:600;color:var(--text)}
.links{margin:.6rem 0 0;display:flex;gap:8px}
.links a{flex:1;text-align:center;padding:10px 0;border:1px solid var(--line);border-radius:999px;color:var(--link);font-weight:600;text-decoration:none;min-height:44px}
.links a:focus-visible,.links a:hover{border-color:var(--link)}
</style>
</head>
<body>
<header>
<h1>Demo gallery</h1>
<p>${String(entries.length)} private demos · built ${esc(builtAt.toISOString().slice(0, 16).replace('T', ' '))} UTC · ${esc(studio)}. Don't share this page: it lists every demo URL.</p>
</header>
<main><ul>
${cards}
</ul></main>
</body>
</html>
`;
}
