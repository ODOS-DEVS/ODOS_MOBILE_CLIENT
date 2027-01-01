import { readDevice, writeDevice } from "@/utils/deviceStorage";
import { parsePendingPayment, type PendingPayment, type PendingPaymentKind } from "@/utils/pendingPaymentRecord";
import { useSyncExternalStore } from "react";

/**
 * Remembers a payment the shopper left ODOS to finish, so it can be found again
 * if the payment page is closed or the phone switches to a money app and stays there.
 */
const KEY = "odos-pending-payment";

let value: PendingPayment | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function set(next: PendingPayment | null) {
  loaded = true;
  value = next;
  writeDevice(KEY, next ? JSON.stringify(next) : null);
  listeners.forEach((listener) => listener());
}

export function readPendingPayment(): PendingPayment | null {
  if (!loaded) {
    loaded = true;
    value = parsePendingPayment(readDevice(KEY), Date.now());
  } else if (value) {
    value = parsePendingPayment(value, Date.now());
  }
  return value;
}

export function rememberPendingPayment(reference: string, kind: PendingPaymentKind, targetId?: string, page?: string) {
  if (reference) set({ reference, kind, at: Date.now(), targetId, page });
}

/** Forgets it. With a reference, only if that is the payment being remembered. */
export function forgetPendingPayment(reference?: string) {
  const held = readPendingPayment();
  if (held && (!reference || held.reference === reference)) set(null);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const usePendingPayment = () => useSyncExternalStore(subscribe, readPendingPayment, readPendingPayment);
