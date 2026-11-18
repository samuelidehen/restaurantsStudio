// Keeps the header cart link and the mobile Order button in sync with the stored cart, on every page,
// without loading Preact. Elements opt in with data attributes set by Header.astro / MobileBar.astro.
import { parseStoredCart } from '../lib/cart';

function count(): number {
  try {
    const key = `rdsf-cart:${document.documentElement.dataset['slug'] ?? 'demo'}`;
    return parseStoredCart(localStorage.getItem(key)).lines.reduce((n, l) => n + l.qty, 0);
  } catch {
    return 0;
  }
}

const fill = (tpl: string, n: number): string => tpl.replace('{count}', String(n));

function update(): void {
  const n = count();
  for (const badge of document.querySelectorAll<HTMLElement>('[data-cart-count]')) {
    badge.textContent = String(n);
    badge.hidden = n === 0;
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-cart-link]')) {
    const { labelEmpty = '', labelCount = '' } = link.dataset;
    link.setAttribute('aria-label', n ? fill(labelCount, n) : labelEmpty);
  }
  // Phones: "Order" goes to the menu until there's something to check out.
  for (const cta of document.querySelectorAll<HTMLAnchorElement>('[data-order-cta]')) {
    const { menuHref = '', cartHref = '', orderText = '', viewText = '' } = cta.dataset;
    cta.href = n ? cartHref : menuHref;
    cta.textContent = n ? fill(viewText, n) : orderText;
  }
}

update();
document.addEventListener('cart:change', update);
window.addEventListener('storage', update);
window.addEventListener('pageshow', update);
