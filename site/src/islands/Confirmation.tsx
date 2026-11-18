import { useEffect, useState } from 'preact/hooks';
import { confirmationKey, type Confirmation as ConfirmationData } from '../lib/confirmation';
import { formatTime } from '../lib/format';
import { formatCents } from '../lib/money';
import type { Lang } from '../i18n/i18n';

export interface ConfirmationMessages {
  heading: string;
  number: string;
  whenAsap: string;
  whenAt: string;
  demo: string;
  none: string;
  home: string;
  payOnline: string;
  'payInPerson.delivery': string;
  'payInPerson.pickup': string;
  delivery: string;
  pickup: string;
  total: string;
  discount: string;
  today: string;
  tomorrow: string;
}

interface Props {
  lang: Lang;
  slug: string;
  currency: 'CAD' | 'USD';
  messages: ConfirmationMessages;
  homeHref: string;
}

const fill = (tpl: string, params: Record<string, string | number>): string =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ''));

/** Shows the order number and summary handed over by checkout; there are no customer details in it. */
export default function Confirmation({ lang, slug, currency, messages: m, homeHref }: Props) {
  const [data, setData] = useState<ConfirmationData | null | undefined>(undefined);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(confirmationKey(slug));
      setData(raw ? (JSON.parse(raw) as ConfirmationData) : null);
    } catch {
      setData(null);
    }
  }, []);
  const money = (cents: number) => formatCents(cents, lang, currency);
  const card = 'min-h-44 rounded-2xl bg-[var(--color-surface)] p-6 shadow-sm ring-1 ring-black/5';

  if (data === undefined) return <div aria-hidden="true" class={card} />;
  if (data === null) {
    return (
      <div class={`${card} text-center`} data-testid="confirmation-none">
        <p class="text-lg">{m.none}</p>
        <a
          href={homeHref}
          class="mt-4 inline-flex min-h-12 items-center rounded-full bg-primary px-6 font-semibold text-white"
        >
          {m.home}
        </a>
      </div>
    );
  }

  const mode = data.fulfilment === 'delivery' ? m.delivery : m.pickup;
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
  const tomorrow = new Date(Date.now() + 864e5).toLocaleDateString('en-CA', {
    timeZone: 'America/Toronto',
  });
  const when =
    data.when.kind === 'asap'
      ? fill(m.whenAsap, { mode })
      : fill(m.whenAt, {
          mode,
          day:
            data.when.date === today
              ? m.today.toLocaleLowerCase(lang)
              : data.when.date === tomorrow
                ? m.tomorrow.toLocaleLowerCase(lang)
                : new Date(`${data.when.date}T12:00:00Z`).toLocaleDateString(
                    lang === 'fr' ? 'fr-CA' : 'en-CA',
                    {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      timeZone: 'UTC',
                    },
                  ),
          time: formatTime(data.when.time, lang),
        });

  return (
    <div class={`${card} space-y-4`} data-testid="confirmation">
      <p class="font-display text-2xl font-bold" data-testid="order-number">
        {fill(m.number, { number: data.orderNumber })}
      </p>
      <p class="text-lg">{when}</p>
      <ul class="space-y-1 border-t border-black/10 pt-4">
        {data.lines.map((l, i) => (
          <li key={i}>
            {l.qty} × {l.name[lang]}
            {l.choices.length > 0 && (
              <span class="text-[var(--color-muted)]">
                {' '}
                ({l.choices.map((c) => c.name[lang]).join(', ')})
              </span>
            )}
          </li>
        ))}
      </ul>
      {data.totals.discountCents > 0 && (
        <p
          class="flex justify-between border-t border-black/10 pt-4 text-[var(--color-open)]"
          data-testid="confirmation-discount"
        >
          <span>
            {fill(m.discount, { percent: (data.offer?.percentOff ?? 0).toLocaleString(lang) })}
          </span>
          <span>−{money(data.totals.discountCents)}</span>
        </p>
      )}
      <p class="flex justify-between border-t border-black/10 pt-4 text-lg font-bold">
        <span>{m.total}</span>
        <span data-testid="confirmation-total">{money(data.totals.totalCents)}</span>
      </p>
      <p class="text-sm">
        {data.payment === 'online' ? m.payOnline : m[`payInPerson.${data.fulfilment}`]}
      </p>
      <p class="rounded-xl bg-black/5 p-3 text-sm" data-testid="confirmation-demo-note">
        {m.demo}
      </p>
      <a
        href={homeHref}
        class="inline-flex min-h-12 items-center rounded-full bg-primary px-6 font-semibold text-white"
      >
        {m.home}
      </a>
    </div>
  );
}
