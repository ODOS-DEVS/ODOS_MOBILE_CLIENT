import type { Order, OrderItem, ReturnRequest } from "@/types/order";
import { isOrderDelivered } from "@/utils/orderState";
import { orderView } from "@/utils/orderView";

export type ReturnTone = "neutral" | "accent" | "success" | "warning" | "danger";
type StatusCopy = { label: string; tone: ReturnTone; next: string };

const REQUESTED: StatusCopy = {
  label: "Requested",
  tone: "warning",
  next: "The seller and ODOS will review it, and we'll tell you when that changes.",
};
const REVIEW: StatusCopy = { label: "Under review", tone: "warning", next: "ODOS is looking at your request." };

/** The same words as the website's `libs/return-status.ts`. */
const COPY: Record<string, StatusCopy> = {
  requested: REQUESTED,
  pending: REQUESTED,
  under_review: REVIEW,
  in_review: REVIEW,
  approved: { label: "Approved", tone: "success", next: "Approved. We'll tell you how to send the item back if it's needed." },
  awaiting_return: { label: "Send it back", tone: "warning", next: "Approved. Message the shop to agree how it goes back, so they can check it." },
  received: { label: "Item received", tone: "accent", next: "The seller has the item back. Your refund or exchange is next." },
  refunded: { label: "Refunded", tone: "success", next: "Your refund has been issued." },
  exchanged: { label: "Exchanged", tone: "success", next: "Your exchange is done." },
  rejected: {
    label: "Not approved",
    tone: "danger",
    next: "This request was not approved. Contact support if you think that's wrong.",
  },
};

/** A status this list doesn't know still shows, as words. */
export function returnStatusCopy(status: string): StatusCopy {
  const known = COPY[status];
  if (known) return known;
  const words = status.replace(/[_-]+/g, " ").trim();
  return {
    label: words ? words[0].toUpperCase() + words.slice(1) : "Submitted",
    tone: "neutral",
    next: "We'll let you know when it changes.",
  };
}

export const RETURN_TYPES = [
  { id: "refund", label: "Refund", means: "Your money back for this item." },
  { id: "exchange", label: "Exchange", means: "The same item again, such as in another size." },
  { id: "return", label: "Return", means: "Send it back, and agree with the shop what happens next." },
] as const;

export const returnTypeLabel = (type: string) => RETURN_TYPES.find((t) => t.id === type)?.label ?? "Return";

/** The newest request for one line of an order. */
export function latestReturnFor(order: Pick<Order, "return_requests">, itemId: string): ReturnRequest | null {
  return (order.return_requests ?? []).reduce<ReturnRequest | null>(
    (newest, request) =>
      request.order_item_id === itemId && (!newest || request.created_at > newest.created_at) ? request : newest,
    null,
  );
}

/** The day this item came, or null while it is still on its way. Each shop's part arrives on its own. */
export function arrivedOn(order: Order, item: OrderItem): string | null {
  const pkg = orderView(order).packages.find((each) => each.items.some((own) => own.id === item.id));
  const here = pkg ? pkg.status === "delivered" : isOrderDelivered(order);
  return here ? (pkg?.deliveredAt ?? order.delivered_at ?? order.placed_at) : null;
}

/** Why a line can't be sent back, or null when it can. The API decides again on submit. */
export function returnBlockedBecause(order: Order, item: OrderItem): string | null {
  if (item.is_returnable === false) return "The seller doesn't accept returns for this item";
  if (!arrivedOn(order, item)) return "You can return this once it has arrived";
  return returnableQuantity(order, item) < 1 ? "Already returned" : null;
}

/** A finished refund or exchange uses up its units; a declined request doesn't. */
export function returnableQuantity(order: Order, item: OrderItem): number {
  const settled = (order.return_requests ?? [])
    .filter((r) => r.order_item_id === item.id && ["refunded", "exchanged"].includes(r.status))
    .reduce((sum, r) => sum + r.quantity, 0);
  return Math.max(0, item.quantity - settled);
}
