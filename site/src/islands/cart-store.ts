// The cart in the browser: a signal persisted to localStorage per restaurant and synced across tabs.
// Only menu choices and pickup/delivery are stored, never customer details (ADR-016).
import { computed, signal } from '@preact/signals';
import {
  addLine,
  EMPTY_CART,
  parseStoredCart,
  serializeCart,
  setQty,
  type CartLine,
  type CartState,
  type Fulfilment,
} from '../lib/cart';

export const storageKey = (): string =>
  `rdsf-cart:${document.documentElement.dataset['slug'] ?? 'demo'}`;

export function loadCart(): CartState {
  try {
    return parseStoredCart(localStorage.getItem(storageKey()));
  } catch {
    return EMPTY_CART; // storage blocked (private mode, previews): the cart still works on this page
  }
}

export const cart = signal<CartState>(typeof document === 'undefined' ? EMPTY_CART : loadCart());
export const itemCount = computed(() => cart.value.lines.reduce((n, l) => n + l.qty, 0));

function save(state: CartState): void {
  cart.value = state;
  try {
    localStorage.setItem(storageKey(), serializeCart(state));
  } catch {
    // ignore: see loadCart()
  }
  document.dispatchEvent(new CustomEvent('cart:change'));
}

export const add = (line: CartLine): void => {
  save({ ...cart.value, lines: addLine(cart.value.lines, line) });
};
export const updateQty = (key: string, qty: number): void => {
  save({ ...cart.value, lines: setQty(cart.value.lines, key, qty) });
};
export const setFulfilment = (fulfilment: Fulfilment): void => {
  save({ ...cart.value, fulfilment });
};
export const clearCart = (): void => {
  save({ ...cart.value, lines: [] });
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === storageKey()) {
      cart.value = parseStoredCart(e.newValue);
      document.dispatchEvent(new CustomEvent('cart:change'));
    }
  });
}
