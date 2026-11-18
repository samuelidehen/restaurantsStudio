import { useEffect, useState } from 'preact/hooks';
import type { CartLine, SheetItem } from '../lib/cart';
import { lastOrderKey, parseLastOrder, refreshLines } from '../lib/last-order';
import type { Lang } from '../i18n/i18n';
import { add } from './cart-store';

interface Props {
  lang: Lang;
  slug: string;
  cartHref: string;
  messages: { title: string; cta: string; more: string };
}

/** "Order again" on the menu page (US-5 AC4), from the last order saved on this device. */
export default function ReorderCard({ lang, slug, cartHref, messages: m }: Props) {
  const [lines, setLines] = useState<CartLine[]>([]);
  useEffect(() => {
    try {
      const last = parseLastOrder(localStorage.getItem(lastOrderKey(slug)));
      if (!last) return;
      const items = JSON.parse(
        document.getElementById('sheet-items')?.textContent ?? '{}',
      ) as Record<string, SheetItem>;
      setLines(refreshLines(last.lines, items));
    } catch {
      // storage blocked or nothing saved: no card
    }
  }, []);
  if (!lines.length) return null;

  const shown = lines.slice(0, 3);
  return (
    <section
      aria-labelledby="reorder-title"
      class="mt-6 rounded-2xl bg-[var(--color-surface)] p-4 shadow-sm ring-1 ring-black/5"
      data-testid="reorder"
    >
      <h2 id="reorder-title" class="font-semibold">
        {m.title}
      </h2>
      <p class="mt-1 text-sm text-[var(--color-muted)]">
        {shown.map((l) => `${String(l.qty)} × ${l.name[lang]}`).join(', ')}
        {lines.length > shown.length &&
          ` ${m.more.replace('{count}', String(lines.length - shown.length))}`}
      </p>
      <button
        type="button"
        onClick={() => {
          for (const line of lines) add(line);
          location.assign(cartHref);
        }}
        class="mt-3 inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-white"
      >
        {m.cta}
      </button>
    </section>
  );
}
