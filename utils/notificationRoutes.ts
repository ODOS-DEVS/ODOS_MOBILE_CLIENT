/**
 * Where a notice or a push goes when tapped. The same map serves the list and
 * the phone's own notifications. The website's is `libs/notification-routes.ts`:
 * the server sends one `route_type` to both, so the two must agree on what it means.
 */

export type NoticeTarget = { kind: string; routeType: string | null; targetId: string | null };
export type NoticeTone = "order" | "money" | "message" | "promo" | "account" | "stock";

const SCREENS = "/(root)/screens";
const ACCOUNT = `${SCREENS}/profileScreens/Account`;
const ORDERS = `${SCREENS}/profileScreens/orders`;
const PROFILE = `${SCREENS}/profileScreens/CustomerProfile`;

/** Meant for the rider app or the staff site. There is nothing to open here. */
const ELSEWHERE = /^(courier|admin)_|^rider_alert$/;
/** Staff alerts about somebody else's order. */
const FOR_STAFF = new Set(["delivery_sla_breach", "delivery_unclaimed", "delivery_overdue", "delivery_problem_reported"]);

/** Told to the provider, whose bookings are on the seller's side. */
const PROVIDER_KINDS = new Set(["booking_request", "booking_released", "booking_review", "booking_disputed", "booking_dispute_withdrawn"]);
const forProvider = (kind: string) => PROVIDER_KINDS.has(kind) || (kind.startsWith("booking_") && kind.endsWith("_seller"));

const PLAIN: Record<string, string> = {
  orders: ORDERS,
  customer_wallet: `${ACCOUNT}/Wallet`,
  customer_vouchers: `${ACCOUNT}/Vouchers`,
  support_chat: `${SCREENS}/support/chat`,
  flash_sale: `${SCREENS}/flash-sales`,
  provider_application: "/vendor/services",
  vendor_wallet: "/vendor/wallet",
  vendor_vouchers: "/vendor/vouchers",
  vendor_campaign: "/vendor/campaigns",
  vendor_flash_sale: "/vendor/flash-sales",
  vendor_riders: "/vendor/delivery",
  deliveries: "/vendor/delivery",
  inventory: "/vendor/inventory",
  reviews: "/vendor/reviews",
  returns: "/vendor/returns",
};

/** One thing, or the list it is in when the server named none. */
const ONE: Record<string, [one: string, list: string]> = {
  order: [`${ORDERS}/`, ORDERS],
  booking: [`${SCREENS}/services/booking/`, `${SCREENS}/services/bookings`],
  quotation: [`${SCREENS}/services/enquiry/`, `${SCREENS}/services/quotes`],
  provider_quotation: ["/vendor/quotes/", "/vendor/bookings?queue=quotes"],
  negotiation: [`${SCREENS}/negotiations/`, `${SCREENS}/negotiations`],
  product: [`${SCREENS}/`, "/(root)/(tabs)/wishlist"],
  saved_search: [`${SCREENS}/saved-searches?highlight=`, `${SCREENS}/saved-searches`],
  vendor_order: ["/vendor/orders/", "/vendor/orders"],
  vendor_product: ["/vendor/products?highlightId=", "/vendor/products"],
  vendor_campaign_submit: ["/vendor/campaign-submit/", "/vendor/campaigns"],
};

/** `store:thread`. A push to a shop names the thread alone. */
function chatHref(target: string | null, selling: boolean) {
  const list = selling ? "/vendor/chats" : `${ACCOUNT}/Chats`;
  const parts = (target ?? "").split(":").filter(Boolean);
  const thread = parts[parts.length - 1];
  const store = parts.length > 1 ? parts[0] : null;
  if (!thread || (!store && !selling)) return list;
  const viewer = selling ? "vendor" : "customer";
  return `${SCREENS}/productDetails/chat/${encodeURIComponent(store ?? "store")}?threadId=${encodeURIComponent(thread)}&viewer=${viewer}`;
}

/** For notices sent without a place to go, or with only "your profile". */
function byKind(kind: string): string | null {
  const starts = (...prefixes: string[]) => prefixes.some((prefix) => kind.startsWith(prefix));
  if (starts("withdrawal_", "payout_") || kind === "platform_commission_earned") return "/vendor/wallet";
  if (kind === "vendor_approved") return "/vendor/dashboard";
  if (kind === "vendor_rejected" || starts("vendor_application")) return "/vendor/application-status";
  if (starts("vendor_order") || kind === "customer_payment_received") return "/vendor/orders";
  if (starts("vendor_flash")) return "/vendor/flash-sales";
  if (starts("vendor_campaign")) return "/vendor/campaigns";
  if (starts("vendor_voucher")) return "/vendor/vouchers";
  if (starts("vendor_return")) return "/vendor/returns";
  if (starts("vendor_rider")) return "/vendor/delivery";
  if (starts("review_", "vendor_review")) return "/vendor/reviews";
  if (kind.includes("stock") || starts("inventory_", "vendor_inventory")) return "/vendor/inventory";
  if (starts("vendor_product", "product_")) return "/vendor/products";
  if (starts("vendor_")) return "/vendor/dashboard";
  if (starts("order_")) return ORDERS;
  if (starts("return_")) return `${ACCOUNT}/Returns`;
  if (starts("booking_")) return `${SCREENS}/services/bookings`;
  if (starts("negotiation")) return `${SCREENS}/negotiations`;
  if (starts("voucher")) return `${ACCOUNT}/Vouchers`;
  if (starts("wallet_")) return `${ACCOUNT}/Wallet`;
  return null;
}

/** The screen, or null when there is nowhere to go. The notice is still marked read. */
export function noticeHref({ kind, routeType, targetId }: NoticeTarget): string | null {
  const type = routeType?.trim() || "";
  const id = targetId?.trim() || null;
  if (ELSEWHERE.test(type) || FOR_STAFF.has(kind)) return null;
  if (type === "profile") return byKind(kind) ?? PROFILE;
  if (type === "customer_chat" || type === "vendor_chat") return chatHref(id, type === "vendor_chat");
  if (type === "booking" && forProvider(kind)) {
    return id ? `/vendor/bookings/${encodeURIComponent(id)}` : "/vendor/bookings";
  }
  if (PLAIN[type]) return PLAIN[type];
  if (ONE[type]) return id ? ONE[type][0] + encodeURIComponent(id) : ONE[type][1];
  return byKind(kind);
}

const SHOP_KINDS = new Set(["customer_payment_received", "platform_commission_earned", "negotiation_offer_received"]);
const SHOP_PREFIXES = ["vendor_", "withdrawal_", "payout_", "stock_", "inventory_", "product_", "review_"];

/** One feed holds a person's shopping and selling. This picks out the shop's part. */
export function isShopNotice({ kind, routeType }: Pick<NoticeTarget, "kind" | "routeType">): boolean {
  const type = routeType?.trim() || "";
  if (/^(vendor|provider)_/.test(type) || kind.endsWith("_seller") || forProvider(kind) || SHOP_KINDS.has(kind)) return true;
  // The rest say it only by name, and a shopper's order or voucher can share one.
  return (!type || type === "profile") && SHOP_PREFIXES.some((prefix) => kind.startsWith(prefix));
}

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** Pushes carry the same facts under other names, and older ones only an id. */
export function targetFromPush(data: Record<string, unknown>): NoticeTarget {
  const kind = text(data.kind) ?? text(data.type) ?? "";
  // Reminders the phone plans itself carry no `routeType`.
  const guess = kind.startsWith("vendor_order")
    ? "vendor_order"
    : kind === "vendor_chat_message" || kind === "customer_chat_message"
      ? kind.replace("_message", "")
      : data.productId && /^vendor_.*stock$/.test(kind)
        ? "vendor_product"
        : data.orderId ? "order" : data.negotiationId ? "negotiation" : null;
  const routeType = text(data.routeType) ?? guess;
  const thread = text(data.threadId);
  const store = text(data.storeId);
  const chat = routeType === "vendor_chat" || routeType === "customer_chat";
  const targetId =
    chat && store && thread
      ? `${store}:${thread}`
      : (text(data.routeTargetId) ?? thread ?? text(data.orderId) ?? text(data.negotiationId) ?? text(data.productId));
  return { kind, routeType, targetId };
}

/** What it is about, for its icon and colour. */
export function noticeTone(kind: string): NoticeTone {
  const has = (...words: string[]) => words.some((word) => kind.includes(word));
  if (kind.startsWith("withdrawal_") || kind.startsWith("payout_") || has("payment", "wallet")) return "money";
  if (has("chat", "message")) return "message";
  if (has("negotiation", "offer", "quotation", "voucher", "campaign", "flash") || kind === "price_drop") return "promo";
  if (has("stock", "inventory")) return "stock";
  if (has("order", "booking", "delivery", "return")) return "order";
  return "account";
}
