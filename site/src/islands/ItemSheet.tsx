import { useEffect, useRef, useState } from 'preact/hooks';
import {
  buildLine,
  defaultSelection,
  MAX_NOTES,
  MAX_QTY,
  missingGroups,
  selectedChoices,
  toggleChoice,
  unitCents,
  type Selection,
  type SheetItem,
} from '../lib/cart';
import { formatCents } from '../lib/money';
import type { Lang } from '../i18n/i18n';
import { add } from './cart-store';

export interface ItemSheetMessages {
  close: string;
  quantity: string;
  decrease: string;
  increase: string;
  notes: string;
  notesHint: string;
  required: string;
  optional: string;
  chooseOne: string;
  chooseUpTo: string;
  addToCart: string;
  added: string;
  missing: string;
}

interface Props {
  lang: Lang;
  currency: 'CAD' | 'USD';
  messages: ItemSheetMessages;
}

const fill = (tpl: string, params: Record<string, string | number>): string =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ''));

/**
 * Bottom sheet (phone) / dialog (desktop) for configuring an item (plan §7). Opened by any
 * `[data-add-item]` button; item data comes from the page's `#sheet-items` JSON.
 */
export default function ItemSheet({ lang, currency, messages: m }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const items = useRef<Record<string, SheetItem>>({});
  const [item, setItem] = useState<SheetItem | null>(null);
  const [sel, setSel] = useState<Selection>({});
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');
  const [tried, setTried] = useState(false);
  const [toast, setToast] = useState('');
  const money = (cents: number) => formatCents(cents, lang, currency);

  useEffect(() => {
    items.current = JSON.parse(
      document.getElementById('sheet-items')?.textContent ?? '{}',
    ) as Record<string, SheetItem>;
    const onClick = (e: MouseEvent) => {
      const button = (e.target as Element | null)?.closest<HTMLElement>('[data-add-item]');
      const next = button ? items.current[button.dataset['addItem'] ?? ''] : undefined;
      if (!next) return;
      setItem(next);
      setSel(defaultSelection(next));
      setQty(1);
      setNotes('');
      setTried(false);
      dialog.current?.showModal();
    };
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => {
      setToast('');
    }, 3000);
    return () => {
      clearTimeout(id);
    };
  }, [toast]);

  const close = () => dialog.current?.close();
  const missing = item ? missingGroups(item, sel) : [];
  const total = item
    ? unitCents({ baseCents: item.priceCents, choices: selectedChoices(item, sel) }) * qty
    : 0;

  const submit = (e: Event) => {
    e.preventDefault();
    if (!item) return;
    if (missing.length) {
      setTried(true);
      document.getElementById(`group-${missing[0] ?? ''}`)?.focus();
      return;
    }
    add(buildLine(item, sel, qty, notes));
    close();
    setToast(fill(m.added, { item: item.name[lang] }));
  };

  return (
    <>
      <dialog
        ref={dialog}
        aria-labelledby="sheet-title"
        class="item-sheet m-0 mt-auto w-full max-w-none rounded-t-3xl bg-[var(--color-surface)] p-0 text-[var(--color-text)] shadow-2xl backdrop:bg-black/50 md:m-auto md:max-w-lg md:rounded-3xl"
        onClick={(e) => {
          if (e.target === dialog.current) close(); // click on the backdrop
        }}
      >
        {item && (
          <form method="dialog" onSubmit={submit} class="flex max-h-[90dvh] flex-col">
            {item.photo && (
              <img
                src={item.photo}
                alt=""
                width={720}
                height={540}
                decoding="async"
                class="aspect-[16/9] max-h-48 w-full shrink-0 rounded-t-3xl object-cover sm:max-h-60"
              />
            )}
            <header class="flex items-start gap-3 border-b border-line/10 p-5">
              <div class="min-w-0 flex-1">
                <h2 id="sheet-title" class="font-display text-2xl font-bold">
                  {item.name[lang]}
                </h2>
                {item.description && (
                  <p class="mt-1 text-[var(--color-muted)]">{item.description[lang]}</p>
                )}
              </div>
              <button
                type="button"
                onClick={close}
                aria-label={m.close}
                class="grid size-11 shrink-0 place-items-center rounded-full bg-line/5 text-2xl leading-none"
              >
                <span aria-hidden="true">×</span>
              </button>
            </header>

            <div class="flex-1 space-y-6 overflow-y-auto p-5">
              {item.options.map((g) => {
                const single = g.max === 1;
                const chosen = sel[g.id] ?? [];
                const invalid = tried && missing.includes(g.id);
                const hint = single ? m.chooseOne : fill(m.chooseUpTo, { max: g.max });
                return (
                  <fieldset
                    key={g.id}
                    id={`group-${g.id}`}
                    tabIndex={-1}
                    aria-describedby={`group-${g.id}-hint`}
                    aria-invalid={invalid || undefined}
                  >
                    <legend class="flex w-full items-baseline justify-between gap-2 font-semibold">
                      <span>{g.name[lang]}</span>
                      <span
                        class={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          g.min > 0
                            ? 'bg-primary text-white'
                            : 'bg-line/5 text-[var(--color-muted)]'
                        }`}
                      >
                        {g.min > 0 ? m.required : m.optional}
                      </span>
                    </legend>
                    <p
                      id={`group-${g.id}-hint`}
                      class={`text-sm ${invalid ? 'font-semibold text-link' : 'text-[var(--color-muted)]'}`}
                    >
                      {invalid ? m.missing : hint}
                    </p>
                    <div class="mt-2 divide-y divide-line/5">
                      {g.choices.map((c) => {
                        const checked = chosen.includes(c.id);
                        const full = !single && !checked && chosen.length >= g.max;
                        return (
                          <label
                            key={c.id}
                            class={`flex min-h-12 cursor-pointer items-center gap-3 ${full ? 'opacity-50' : ''}`}
                          >
                            <input
                              type={single ? 'radio' : 'checkbox'}
                              name={g.id}
                              value={c.id}
                              checked={checked}
                              disabled={full}
                              onChange={() => {
                                setSel((s) => toggleChoice(item, s, g.id, c.id));
                              }}
                              class="size-5 accent-[var(--color-primary)]"
                            />
                            <span class="flex-1">{c.name[lang]}</span>
                            {c.priceDeltaCents !== 0 && (
                              <span class="text-sm text-[var(--color-muted)]">
                                {c.priceDeltaCents > 0 ? '+' : '−'}
                                {money(Math.abs(c.priceDeltaCents))}
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}

              <div>
                <label for="sheet-notes" class="font-semibold">
                  {m.notes}
                </label>
                <textarea
                  id="sheet-notes"
                  rows={2}
                  maxLength={MAX_NOTES}
                  value={notes}
                  onInput={(e) => {
                    setNotes(e.currentTarget.value);
                  }}
                  aria-describedby="sheet-notes-hint"
                  class="mt-2 w-full rounded-xl border border-line/15 p-3 text-base"
                />
                <p id="sheet-notes-hint" class="text-sm text-[var(--color-muted)]">
                  {m.notesHint}
                </p>
              </div>
            </div>

            <footer class="flex items-center gap-3 border-t border-line/10 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div
                role="group"
                aria-label={m.quantity}
                class="flex items-center rounded-full border border-line/15"
              >
                <button
                  type="button"
                  aria-label={m.decrease}
                  disabled={qty <= 1}
                  onClick={() => {
                    setQty((q) => Math.max(1, q - 1));
                  }}
                  class="grid size-11 place-items-center text-xl disabled:opacity-40"
                >
                  −
                </button>
                <output aria-live="polite" class="w-8 text-center font-semibold">
                  {qty}
                </output>
                <button
                  type="button"
                  aria-label={m.increase}
                  disabled={qty >= MAX_QTY}
                  onClick={() => {
                    setQty((q) => Math.min(MAX_QTY, q + 1));
                  }}
                  class="grid size-11 place-items-center text-xl disabled:opacity-40"
                >
                  +
                </button>
              </div>
              <button
                type="submit"
                class="flex min-h-12 flex-1 items-center justify-center rounded-full bg-primary px-4 font-semibold text-white"
              >
                {fill(m.addToCart, { price: money(total) })}
              </button>
            </footer>
          </form>
        )}
      </dialog>
      <p
        role="status"
        class={`fixed inset-x-4 bottom-24 z-50 mx-auto max-w-sm rounded-full bg-[var(--color-ink)] px-5 py-3 text-center text-sm font-semibold text-white shadow-lg transition md:bottom-6 ${
          toast ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        data-testid="cart-toast"
      >
        {toast}
      </p>
    </>
  );
}
