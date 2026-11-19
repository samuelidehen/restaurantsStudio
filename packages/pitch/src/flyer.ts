// QR table tent (T053, US-7 AC3): a Letter sheet folded across the middle, French on one face and
// English on the other (the top face is printed upside down so both read right way up on a table).
import { COPY, type PitchLang } from './copy.ts';
import { documentHead, esc, type PitchInput } from './onepager.ts';

export type TentInput = Pick<PitchInput, 'name' | 'logo' | 'font' | 'colors' | 'offerPercent'> & {
  /** The demo's menu page, which the QR code opens. */
  url: string;
  qrSvg: string;
  studioName: string;
};

function face(lang: PitchLang, p: TentInput, flipped: boolean): string {
  const c = COPY[lang];
  return `<div class="face${flipped ? ' flipped' : ''}" lang="${lang === 'fr' ? 'fr-CA' : 'en-CA'}">
  <div class="brand">${p.logo ? `<img src="${p.logo}" alt="">` : ''}<p class="display name">${esc(p.name)}</p></div>
  <div class="cta">
    <div class="copy">
      <h1>${c.flyerTitle}</h1>
      <p class="sub">${c.flyerSub}</p>
      ${p.offerPercent ? `<p class="offer">${esc(c.flyerOffer(p.offerPercent))}</p>` : ''}
    </div>
    <div class="qr">${p.qrSvg}<p>${c.flyerScan}</p></div>
  </div>
  <p class="foot">${esc(c.flyerConcept(p.studioName))}</p>
</div>`;
}

export function tableTentHtml(p: TentInput): string {
  return `${documentHead(p, `${p.name}: table tent`, 'letter')}<style>
.page{width:8.5in;height:11in;display:flex;flex-direction:column}
.face{height:5.5in;padding:.45in .6in .35in;display:flex;flex-direction:column;justify-content:space-between}
.flipped{transform:rotate(180deg)}
.fold{height:0;border-top:1px dashed #bbb}
.brand{display:flex;align-items:center;gap:.2in}
.brand img{width:.8in;height:.8in;object-fit:contain}
.name{margin:0;font-size:22pt;color:var(--ink)}
.cta{display:flex;align-items:center;gap:.45in}
.copy{flex:1}
h1{margin:0;font-size:38pt;line-height:1;color:var(--primary)}
.sub{margin:.1in 0 0;font-size:14pt}
.offer{display:inline-block;margin:.2in 0 0;padding:.08in .16in;border-radius:.1in;background:var(--accent);color:var(--on-accent);font-weight:700;font-size:13pt}
.qr{flex:0 0 2.1in;text-align:center}
.qr svg{width:2.1in;height:2.1in;display:block}
.qr p{margin:.08in 0 0;font-weight:700;font-size:11pt}
.foot{margin:0;font-size:8pt;color:#777}
</style></head><body><section class="page">${face('en', p, true)}<div class="fold"></div>${face('fr', p, false)}</section></body></html>`;
}
