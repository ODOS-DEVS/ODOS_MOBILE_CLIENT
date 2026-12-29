/**
 * What a payment came to. The rules are the website's
 * (web_odos/libs/payment-outcome.ts).
 */

/**
 * Paid, but only after the order was closed. The order stays closed and the
 * money goes back, so this must never read as "your order is in".
 */
export function isLatePaymentOnClosedOrder(paid: boolean, order: { status: string } | null | undefined): boolean {
  if (!paid || !order) return false;
  return /^(cancelled|canceled|expired)$/i.test(order.status.trim());
}

/** The order's time to pay ran out. Trying the same payment again cannot work. */
export function isExpiredPayment(status: string | null | undefined): boolean {
  return /^expired$/i.test((status ?? "").trim());
}

export type PaymentOutcome = "paid" | "closed" | "expired" | "failed" | "waiting";

/** One answer from what the API says about a payment and the order it was for. */
export function paymentOutcome(
  paymentStatus: string | null | undefined,
  order?: { status: string } | null,
): PaymentOutcome {
  const status = (paymentStatus ?? "").trim().toLowerCase();
  // `successful` is what a wallet top-up calls it.
  const paid = ["paid", "success", "successful"].includes(status);
  if (isLatePaymentOnClosedOrder(paid, order)) return "closed";
  if (paid) return "paid";
  if (isExpiredPayment(status)) return "expired";
  if (["failed", "cancelled", "canceled", "abandoned", "reversed"].includes(status)) return "failed";
  // An unpaid order that has since closed cannot be paid for any more.
  if (order && /^(cancelled|canceled|expired)$/i.test(order.status.trim())) return "expired";
  return "waiting";
}
