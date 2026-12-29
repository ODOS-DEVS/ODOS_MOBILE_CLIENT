import type { ThemeColors } from "@/constants/theme";
import type { Order, OrderItem, ReturnRequest } from "@/types/order";

export const OPEN_RETURN_STATUSES = new Set(["requested", "under_review", "approved", "awaiting_return", "received"]);

export function isOpenReturnStatus(status: string) {
  return OPEN_RETURN_STATUSES.has(status);
}

export type ReturnStatusMeta = {
  label: string;
  backgroundColor: string;
  textColor: string;
};

export function getReturnStatusMeta(
  status: ReturnRequest["status"],
  colors: ThemeColors,
): ReturnStatusMeta {
  switch (status) {
    case "requested":
      return { label: "Requested", backgroundColor: colors.warningSoft, textColor: colors.warningText };
    case "under_review":
      return { label: "Under review", backgroundColor: colors.infoSoft, textColor: colors.infoText };
    case "approved":
      return { label: "Approved", backgroundColor: colors.successSoft, textColor: colors.successText };
    case "rejected":
      return { label: "Declined", backgroundColor: colors.dangerSoft, textColor: colors.dangerText };
    case "refunded":
      return { label: "Refunded", backgroundColor: colors.successSoft, textColor: colors.successText };
    case "exchanged":
      return { label: "Exchanged", backgroundColor: colors.infoSoft, textColor: colors.infoText };
    default:
      return {
        label: status.replace(/_/g, " "),
        backgroundColor: colors.surfaceMuted,
        textColor: colors.textSecondary,
      };
  }
}

/* ---------- What the shopper reads ---------- */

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
  awaiting_return: { label: "Send it back", tone: "accent", next: "Approved. Send the item back so the seller can check it." },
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
  { id: "refund", label: "Refund" },
  { id: "exchange", label: "Exchange" },
  { id: "return", label: "Return" },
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

/** Why a delivered line can't be sent back, or null when it can. The API decides again on submit. */
export function returnBlockedBecause(order: Order, item: OrderItem): string | null {
  if (item.is_returnable === false) return "The seller doesn't accept returns for this item";
  return returnableQuantity(order, item) < 1 ? "Already returned" : null;
}

/** A finished refund or exchange uses up its units; a declined request doesn't. */
export function returnableQuantity(order: Order, item: OrderItem): number {
  const settled = (order.return_requests ?? [])
    .filter((r) => r.order_item_id === item.id && ["refunded", "exchanged"].includes(r.status))
    .reduce((sum, r) => sum + r.quantity, 0);
  return Math.max(0, item.quantity - settled);
}
