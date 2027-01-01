import { recentlyViewed, searchHistory } from "@/hooks/deviceLists";
import { addLine, readSavedLines, saveLines } from "@/utils/cartLines";
import { readDevice, writeDevice } from "@/utils/deviceStorage";
import { forgetPendingPayment } from "@/utils/pendingPayment";

/**
 * Whose things are on this phone. The cart, searches and products looked at are kept here
 * and not on the account, so they have to change hands when the person does.
 */
export const CART_KEY = "odos-cart";
const OWNER_KEY = "odos-phone-owner";
const cartOf = (person: string) => `odos-cart-of-${person}`;

const listeners = new Set<() => void>();

/** Told when the cart on the phone has become someone else's. */
export function onPhoneHandedOver(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Null is a guest. What a guest puts in the cart goes with them when they log in, and a
 * person's own cart waits for them unless they have closed their account.
 */
export function handPhoneTo(person: string | null, { keepCart = true } = {}) {
  const owner = readDevice(OWNER_KEY);
  if (owner === person) return;
  if (owner) {
    const cart = readSavedLines(readDevice(CART_KEY));
    writeDevice(cartOf(owner), keepCart && cart.length ? saveLines(cart) : null);
    writeDevice(CART_KEY, saveLines([]));
    searchHistory.clear();
    recentlyViewed.clear();
    forgetPendingPayment();
  }
  if (person) {
    const waiting = readSavedLines(readDevice(cartOf(person)));
    if (waiting.length) {
      writeDevice(CART_KEY, saveLines(readSavedLines(readDevice(CART_KEY)).reduce(addLine, waiting)));
      writeDevice(cartOf(person), null);
    }
  }
  writeDevice(OWNER_KEY, person);
  listeners.forEach((listener) => listener());
}
