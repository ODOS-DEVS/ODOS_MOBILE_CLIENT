/** Long enough for a slow approval on a phone, short enough not to greet someone days later. */
export const PENDING_PAYMENT_TTL_MS = 30 * 60 * 1000;

/** Each kind is settled by its own request; an order reference is unknown to the wallet. */
export type PendingPaymentKind = "order" | "topup" | "booking";

export type PendingPayment = {
  reference: string;
  kind: PendingPaymentKind;
  at: number;
  /** The order or booking it pays for. */
  targetId?: string;
  /** The provider's page, to go back to when it was closed too soon. */
  page?: string;
};

const KINDS = ["order", "topup", "booking"];

/** Checks a saved payment. Null when it is too old or not one. Returns the same object when given one. */
export function parsePendingPayment(saved: string | PendingPayment | null, now: number): PendingPayment | null {
  try {
    const held = (typeof saved === "string" ? JSON.parse(saved) : saved) as PendingPayment | null;
    if (!held || typeof held.reference !== "string" || !held.reference) return null;
    if (typeof held.at !== "number" || !KINDS.includes(held.kind)) return null;
    return now - held.at > PENDING_PAYMENT_TTL_MS ? null : held;
  } catch {
    return null;
  }
}

export const PENDING_PAYMENT_WORDS: Record<PendingPaymentKind, string> = {
  order: "A payment is still unconfirmed.",
  topup: "A top-up is still unconfirmed.",
  booking: "A booking payment is still unconfirmed.",
};
