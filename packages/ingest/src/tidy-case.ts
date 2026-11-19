/** Short words kept in capitals when a shouted name is calmed down. */
const ACRONYMS = new Set(['BBQ', 'BLT', 'XL', 'XXL', 'NY', 'PFK', 'VIP', 'BC', 'TV']);

/**
 * Turns an ALL-CAPS menu name into sentence case ("SOUS-MARINS" → "Sous-marins", T070): menus
 * typed with caps lock read as shouting next to the rest. Names with any lowercase letter are left
 * as written, so "La Spéciale PARAGON" keeps its emphasis.
 */
export function tidyCase(name: string): string {
  const letters = name.replace(/[^\p{L}]/gu, '');
  if (letters.length < 2 || letters !== letters.toUpperCase()) return name;
  let first = true;
  return name.replace(/[\p{L}\p{N}'’]+/gu, (word) => {
    const kept = ACRONYMS.has(word) || /\d/.test(word);
    const lower = kept ? word : word.toLowerCase();
    if (!first || !/\p{L}/u.test(word)) return lower;
    first = false;
    return kept ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
  });
}
