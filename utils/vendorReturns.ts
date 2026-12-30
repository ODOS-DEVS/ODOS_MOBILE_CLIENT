import type { BadgeTone } from "@/components/ui/Badge";
import type { VendorReturn } from "@/services/vendorMoneyService";

/** Nothing left to decide. Everything else is waiting on the shop. */
const RESOLVED = new Set(["rejected", "refunded", "exchanged"]);
export const vendorReturnIsOpen = (status: string) => !RESOLVED.has(status);

const LOOK: Record<string, { label: string; tone: BadgeTone }> = {
  requested: { label: "Requested", tone: "warning" },
  under_review: { label: "Under review", tone: "warning" },
  approved: { label: "Approved", tone: "neutral" },
  awaiting_return: { label: "Awaiting return", tone: "neutral" },
  received: { label: "Received", tone: "neutral" },
  refunded: { label: "Refunded", tone: "success" },
  exchanged: { label: "Exchanged", tone: "success" },
  rejected: { label: "Declined", tone: "danger" },
};

export function vendorReturnLook(status: string): { label: string; tone: BadgeTone } {
  return LOOK[status] ?? { label: status.replace(/_/g, " ").replace(/^\w/, (first) => first.toUpperCase()), tone: "neutral" };
}

export type ReturnAction = {
  status: string;
  label: string;
  destructive?: boolean;
  /** What to ask before doing it. */
  confirm?: { title: string; message: string };
};

const APPROVE: ReturnAction = {
  status: "approved",
  label: "Approve",
  confirm: { title: "Approve this return?", message: "We ask the customer to send the item back. Nothing is paid back until you have it." },
};
const DECLINE: ReturnAction = {
  status: "rejected",
  label: "Decline",
  destructive: true,
  confirm: { title: "Decline this return?", message: "The customer is told, and this can’t be reopened." },
};
const RECEIVE: ReturnAction = {
  status: "received",
  label: "Mark item received",
  confirm: { title: "Item received?", message: "Only confirm once the item is in your hands. The customer is told." },
};
const REFUND: ReturnAction = {
  status: "refunded",
  label: "Refund the customer",
  confirm: { title: "Refund this return?", message: "The amount comes out of your earnings." },
};

type Standing = Pick<VendorReturn, "status" | "requestType" | "odosSettles">;

/** Waiting on the shop, not on the customer to send the item back or on ODOS to pay. */
export const vendorReturnNeedsShop = ({ status, odosSettles }: Standing) =>
  status === "requested" || status === "under_review" || (status === "received" && !odosSettles);

/** What answering does, said before the buttons. */
export function vendorReturnNext({ status, requestType, odosSettles }: Standing): string {
  const exchange = requestType === "exchange";
  if (status === "received") {
    if (exchange) return "You have the item back. Send the customer the new one, then message ODOS so we can close the exchange.";
    return odosSettles
      ? "You have the item back. A refund this size is settled by ODOS, so there’s nothing more for you to do."
      : "You have the item back. The refund comes out of your earnings.";
  }
  if (status === "approved" || status === "awaiting_return") {
    return `The customer is sending the item back. Check it when it arrives, then ${exchange ? "send the new one" : odosSettles ? "ODOS refunds them" : "refund them"}.`;
  }
  return `If you approve, the customer sends the item back. ${exchange ? "You send the new one" : odosSettles ? "ODOS refunds them" : "You refund them"} once you have it.`;
}

/**
 * What the shop may do next, in the order the server allows. A refund is only offered once
 * the item is back: the server refuses to pay out for goods nobody has.
 */
export function vendorReturnActions({ status, requestType, odosSettles }: Standing): ReturnAction[] {
  switch (status) {
    case "requested":
      return [APPROVE, { status: "under_review", label: "Look into it first" }, DECLINE];
    case "under_review":
      return [APPROVE, DECLINE];
    case "approved":
    case "awaiting_return":
      return [RECEIVE, DECLINE];
    case "received":
      if (odosSettles) return [];
      return [requestType === "exchange" ? { ...REFUND, label: "Refund instead" } : REFUND];
    default:
      return [];
  }
}
