import type { ActivityItem } from "@/hooks/useActivityFeed";

/** One feed holds a person's shopping and selling, so the shop's part is picked out by kind, as on the website. */
const PREFIXES = ["vendor_", "withdrawal_", "payout_", "stock_", "inventory_", "product_", "review_", "voucher_"];
const KINDS = new Set(["order_placed", "order_cancelled", "customer_payment_received", "platform_commission_earned", "booking_request", "booking_released", "booking_review"]);

export const isSellerNotification = ({ kind }: Pick<ActivityItem, "kind">) => KINDS.has(kind) || PREFIXES.some((prefix) => kind.startsWith(prefix));
