import en from './en.json';
import fr from './fr.json';

/** French is the default locale (constitution §4.1). */
export const LOCALES = ['fr', 'en'] as const;
export type Lang = (typeof LOCALES)[number];
export const DEFAULT_LANG: Lang = 'fr';

export type MessageKey = keyof typeof fr;
const catalogs: Record<Lang, Record<MessageKey, string>> = { fr, en };

export const isLang = (value: string | undefined): value is Lang =>
  value === 'fr' || value === 'en';

/** Translates `key`, filling `{name}` placeholders. A missing placeholder value is a bug, so it throws. */
export function t(
  lang: Lang,
  key: MessageKey,
  params: Record<string, string | number> = {},
): string {
  return catalogs[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`i18n: missing {${name}} for "${key}" (${lang})`);
    return String(value);
  });
}

/** Narrows a computed key, e.g. `cuisine.${tag}`, to one the catalogs define. */
export const isMessageKey = (key: string): key is MessageKey => Object.hasOwn(fr, key);

/** The raw catalog string, placeholders intact, for islands that fill them in the browser. */
export const template = (lang: Lang, key: MessageKey): string => catalogs[lang][key];

/** Raw strings for a set of keys, e.g. `templates('fr', 'checkout.', ['name', 'phone'])`. */
export function templates<K extends string>(
  lang: Lang,
  prefix: string,
  keys: readonly K[],
): Record<K, string> {
  return Object.fromEntries(
    keys.map((k) => {
      const key = `${prefix}${k}`;
      if (!isMessageKey(key)) throw new Error(`i18n: no key "${key}"`);
      return [k, template(lang, key)];
    }),
  ) as Record<K, string>;
}

export const otherLang = (lang: Lang): Lang => (lang === 'fr' ? 'en' : 'fr');

/** `/fr/menu/` → `/en/menu/`, keeping the site base (the demo's `/<slug>-<token>/`). */
export function switchLangPath(pathname: string, base: string, to: Lang): string {
  const rest = pathname.slice(base.length).replace(/^(fr|en)(\/|$)/, '');
  return `${base}${to}/${rest}`;
}

/** Builds an internal link: `href('fr', 'menu')` → `<base>fr/menu/`. */
export const pageHref = (base: string, lang: Lang, page = ''): string =>
  `${base}${lang}/${page ? `${page.replace(/^\/|\/$/g, '')}/` : ''}`;
