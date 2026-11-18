// The cart in the browser: a signal persisted to localStorage per restaurant and synced across tabs.
// Only menu choices are stored, never customer details (ADR-016).
import { computed, signal } from '@preact/signals';
import {
  addLine,
  lineCents,
  parseStoredCart,
  serializeCart,
  setQty,
  type CartLine,
} from '../lib/cart';

const storageKey = (): string => `rdsf-cart:${document.documentElement.dataset['slug'] ?? 'demo'}`;

function load(): CartLine[] {
  try {
    return parseStoredCart(localStorage.getItem(storageKey()));
  } catch {
    return []; // storage blocked (private mode, previews): the cart still works for this page view
  }
}

export const cart = signal<CartLine[]>(typeof document === 'undefined' ? [] : load());
export const itemCount = computed(() => cart.value.reduce((n, l) => n + l.qty, 0));
export const subtotalCents = computed(() => cart.value.reduce((n, l) => n + lineCents(l), 0));

function save(lines: CartLine[]): void {
  cart.value = lines;
  try {
    localStorage.setItem(storageKey(), serializeCart(lines));
  } catch {
    // ignore: see load()
  }
  document.dispatchEvent(new CustomEvent('cart:change'));
}

export const add = (line: CartLine): void => {
  save(addLine(cart.value, line));
};
export const updateQty = (key: string, qty: number): void => {
  save(setQty(cart.value, key, qty));
};
export const clear = (): void => {
  save([]);
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === storageKey()) cart.value = parseStoredCart(e.newValue);
  });
}
