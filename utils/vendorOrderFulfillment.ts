import { formatMoney } from "@/components/ui/formatMoney";
import type { VendorCancelReason, VendorOrder, VendorOrderQueue, VendorOrderStatus } from "@/types/vendorOrder";
import { deliveryIsActive } from "@/utils/deliveryStatus";
import { formatElapsed } from "@/utils/elapsed";
import { riderCanBeFollowed } from "@/utils/liveTracking";
import { shopReceives } from "@/utils/shopPayout";

// "delivered" is not a step here: the customer confirms it, or the rider's code does.
const NEXT: Partial<Record<VendorOrderStatus, VendorOrderStatus>> = {
  pending: "confirmed",
  confirmed: "processing",
  processing: "ready",
  ready: "out_for_delivery",
};

/** Said on the button that takes the order to its next step. */
const NEXT_LABEL: Partial<Record<VendorOrderStatus, string>> = {
  pending: "Confirm order",
  confirmed: "Start preparing",
  processing: "Mark ready",
  ready: "Dispatch",
};

export const VENDOR_ORDER_STATUS_LABELS: Record<VendorOrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const VENDOR_ORDER_STEPS: VendorOrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready",
  "out_for_delivery",
  "delivered",
];

export function queueOf(status: VendorOrderStatus): VendorOrderQueue {
  if (status === "pending" || status === "confirmed") return "new";
  return status === "delivered" || status === "cancelled" ? "done" : "active";
}

export const vendorOrderIsOpen = (status: VendorOrderStatus) => queueOf(status) !== "done";

/** The step the shop takes next, or null when a rider has the order and the pickup code moves it on. */
export function nextStep(order: VendorOrder): { status: VendorOrderStatus; label: string } | null {
  const status = NEXT[order.status];
  const label = NEXT_LABEL[order.status];
  if (!status || !label || riderCanBeFollowed(order.delivery?.status, "seller")) return null;
  return { status, label };
}

/** Back on the shelf after a failed trip, with nobody carrying it. */
export function isWaitingToGoAgain(order: VendorOrder) {
  return (
    order.status === "out_for_delivery" &&
    order.deliveryStatus === "rescheduled" &&
    !deliveryIsActive(order.delivery?.status)
  );
}

export function canCancelVendorOrder(order: VendorOrder) {
  return queueOf(order.status) === "new" || (isWaitingToGoAgain(order) && order.delivery?.status === "returned");
}

/** The "on the way" message. The server refuses it before the items are packed. */
export function canNotifyDeparture(order: Pick<VendorOrder, "status">) {
  return order.status === "ready" || order.status === "out_for_delivery";
}

export function vendorOrderStatusLabel(order: Pick<VendorOrder, "status" | "deliveryStatus">) {
  if (order.status === "out_for_delivery" && order.deliveryStatus === "rescheduled") return "Rescheduled";
  return VENDOR_ORDER_STATUS_LABELS[order.status] ?? order.status.replace(/_/g, " ");
}

export function vendorOrderStatusTone(order: Pick<VendorOrder, "status" | "deliveryStatus">) {
  if (order.status === "cancelled") return "danger" as const;
  if (order.status === "delivered") return "success" as const;
  if (vendorOrderStatusLabel(order) === "Rescheduled" || order.status === "pending") return "warning" as const;
  return "neutral" as const;
}

/** Minutes an unfinished order may wait before it counts as late. The server uses the same. */
export const OVERDUE_MINUTES = 45;

/** Waiting starts when the money arrives, not when the order was typed in. */
export function waitingSince(order: Pick<VendorOrder, "paidAt" | "placedAt" | "createdAt">) {
  for (const at of [order.paidAt, order.placedAt, order.createdAt]) {
    const time = at ? Date.parse(at) : Number.NaN;
    if (Number.isFinite(time)) return time;
  }
  return Date.now();
}

const waitMinutes = (order: VendorOrder, now: number) => Math.max(0, Math.floor((now - waitingSince(order)) / 60_000));

export function waitLabel(order: VendorOrder, now = Date.now()) {
  const minutes = waitMinutes(order, now);
  return minutes < 1 ? "Just placed" : `${formatElapsed(minutes)} waiting`;
}

export function isVendorOrderOverdue(order: VendorOrder, now = Date.now(), limit = OVERDUE_MINUTES) {
  return vendorOrderIsOpen(order.status) && waitMinutes(order, now) >= limit;
}

export function deliveryMethodLabel(method: string | null) {
  if (method === "express") return "Express delivery";
  if (method === "same_day") return "Same-day delivery";
  if (!method || method === "economy" || method === "standard") return "Standard delivery";
  const words = method.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const vendorOrderAddress = (order: VendorOrder) =>
  [order.addressStreet, order.addressCity, order.addressRegion].filter(Boolean).join(", ");

export function phoneForDialer(phone?: string | null) {
  return phone?.replace(/[^\d+]/g, "") || null;
}

/* ---------- Sorting and doing several at once ---------- */

export type VendorOrderSort = "waiting" | "newest" | "value";

export const VENDOR_ORDER_SORTS: { value: VendorOrderSort; label: string }[] = [
  { value: "waiting", label: "Longest waiting" },
  { value: "newest", label: "Most recent" },
  { value: "value", label: "Highest value" },
];

export function sortVendorOrders(orders: VendorOrder[], sort: VendorOrderSort) {
  return [...orders].sort((a, b) => {
    if (sort === "value") return b.totalAmount - a.totalAmount;
    return sort === "newest" ? waitingSince(b) - waitingSince(a) : waitingSince(a) - waitingSince(b);
  });
}

/**
 * Chosen orders by the step they would take, so the button can say what will happen to how
 * many. Dispatch is left out: each package leaves with its own rider, one handover at a time.
 */
export function bulkSteps(orders: VendorOrder[]) {
  const steps = new Map<VendorOrderStatus, { status: VendorOrderStatus; label: string; orders: VendorOrder[] }>();
  for (const order of orders) {
    const next = nextStep(order);
    if (!next || next.status === "out_for_delivery" || order.cancellationStatus === "requested") continue;
    const step = steps.get(next.status) ?? { ...next, orders: [] };
    step.orders.push(order);
    steps.set(next.status, step);
  }
  return [...steps.values()];
}

/* ---------- Cancelling ---------- */

/** What the shop picks from. The shopper sees the reason. */
export const SHOP_CANCEL_REASONS: { value: VendorCancelReason; label: string }[] = [
  { value: "out_of_stock", label: "It's out of stock" },
  { value: "product_unavailable", label: "This product is no longer available" },
  { value: "listing_error", label: "The listing was wrong (price, size, photo)" },
  { value: "cannot_fulfil", label: "I can't fulfil this order" },
  { value: "other", label: "Something else" },
];

const CANCEL_REASON_LABELS: Record<string, string> = {
  ordered_by_mistake: "Ordered by mistake",
  found_better_price: "Found a better price",
  changed_my_mind: "Changed my mind",
  wrong_product: "Wrong product selected",
  wrong_delivery_details: "Incorrect delivery details",
  taking_too_long: "Delivery taking too long",
  duplicate_order: "Duplicate order",
  out_of_stock: "Out of stock",
  product_unavailable: "Product unavailable",
  listing_error: "Listing was incorrect",
  cannot_fulfil: "Seller could not fulfil it",
  other: "Other",
};

export const cancelReasonLabel = (code: string | null) =>
  code ? (CANCEL_REASON_LABELS[code] ?? code.replace(/_/g, " ")) : null;

/* ---------- Packing slip ---------- */

export const lineOptions = (line: { color: string | null; size: string | null }) =>
  [line.color, line.size].filter(Boolean).join(" / ");

/**
 * A picking list in plain text, because it is read at a shelf, pasted into WhatsApp for a
 * packer or sent to a thermal printer app. Sizes and colours sit on their line: a wrong size
 * in the box is a return.
 */
export function buildPackingSlip(order: VendorOrder) {
  const payout = shopReceives(order);
  const pieces = order.items.reduce((sum, line) => sum + line.quantity, 0);
  return [
    `Order ${order.orderNumber}`,
    order.packageCount > 1 ? `Bag ${order.packageNumber} of ${order.packageCount}` : null,
    order.customerName,
    order.customerPhone,
    vendorOrderAddress(order) || null,
    deliveryMethodLabel(order.deliveryMethod),
    order.deliveryInstructions ? `Note: ${order.deliveryInstructions}` : null,
    "",
    ...order.items.map((line) => {
      const options = lineOptions(line);
      return `${line.quantity} x ${line.title}${options ? ` (${options})` : ""}`;
    }),
    "",
    `${pieces} ${pieces === 1 ? "item" : "items"}`,
    `Items total ${formatMoney(order.totalAmount)}`,
    order.status === "cancelled" || payout === null ? null : `You receive ${formatMoney(payout)}`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}
