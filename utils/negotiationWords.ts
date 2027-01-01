import { formatMoney } from "@/components/ui/formatMoney";
import type { Negotiation, NegotiationActor, NegotiationFilter } from "@/services/negotiationService";

export const NEGOTIATION_FILTERS: { id: NegotiationFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "awaiting_me", label: "Needs my reply" },
  { id: "awaiting_them", label: "Awaiting them" },
  { id: "agreed", label: "Agreed" },
  { id: "completed", label: "Purchased" },
  { id: "rejected", label: "Declined" },
  { id: "expired", label: "Expired" },
];

/** What a negotiation is waiting on, in one line. */
export function negotiationSummary(n: Negotiation, viewer: NegotiationActor): string {
  if (n.status === "completed") return "Bought at the agreed price";
  if (n.status === "agreed" && n.agreement) {
    return `Agreed at ${formatMoney(n.agreement.agreedUnitPrice)}, ${viewer === "customer" ? "ready to check out" : "awaiting checkout"}`;
  }
  if (n.status === "expired") return "The agreed price expired";
  if (n.status === "rejected") return "Declined";
  if (n.status === "withdrawn") return "Withdrawn";
  if (n.awaiting === viewer) return "Your reply is needed";
  if (n.awaiting) return `Waiting on the ${n.awaiting === "vendor" ? "seller" : "buyer"}`;
  return "No offer on the table";
}

/** "1h 20m", or "under a minute". Null once there is no time left. */
export function timeLeft(seconds: number): string | null {
  if (seconds <= 0) return null;
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return hours ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return minutes > 0 ? `${minutes}m` : "under a minute";
}
