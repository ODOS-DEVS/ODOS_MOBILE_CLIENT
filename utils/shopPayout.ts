type PaidOrder = {
  netAmount: number | null;
  deliveryFee: number;
  shopDeliveryShare: number;
  delivery: { fleet: string; status: string } | null;
};

/**
 * Whether an ODOS rider earns the delivery. Not when that job was called off or the package came
 * back: whoever sends it next earns the trip, as the server pays it.
 */
export function odosRiderEarnsIt(order: { delivery: { fleet: string; status: string } | null }) {
  const { delivery } = order;
  return delivery?.fleet === "odos" && delivery.status !== "cancelled" && delivery.status !== "returned";
}

/**
 * What delivery adds to, or takes off, the shop's payout. The fee is the shop's when its own
 * rider goes. When an ODOS rider goes the fee pays them, and so does the part of the usual
 * fee the shop chose not to charge the shopper.
 */
export function deliveryOnPayout(order: PaidOrder): number {
  if (!odosRiderEarnsIt(order)) return order.deliveryFee;
  return order.shopDeliveryShare ? -Math.min(order.shopDeliveryShare, order.netAmount ?? 0) : 0;
}

/** What lands in the shop's wallet, or null when the server hasn't worked it out. */
export function shopReceives(order: PaidOrder): number | null {
  return order.netAmount === null ? null : order.netAmount + deliveryOnPayout(order);
}
