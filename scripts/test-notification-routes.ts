import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { isShopNotice, noticeHref, noticeTone, targetFromPush } from "../utils/notificationRoutes";
import { screenForWebPath } from "../utils/webRoutes";

// A website product link carries the name before the id.
for (const id of ["vendor-product-1d8dd282d2e0", "admin-product-1d8dd282d2e0", "product-12"]) {
  assert.equal(screenForWebPath(`/products/${id}`), `/(root)/screens/${id}`);
  assert.equal(screenForWebPath(`/products/kente-tote-${id}`), `/(root)/screens/${id}`);
}
assert.equal(screenForWebPath("/products/kente-tote"), "/(root)/screens/kente-tote");

const go = (routeType: string | null, targetId: string | null = null, kind = "") => noticeHref({ kind, routeType, targetId });

// Every `route_type` the server is known to send has an answer.
const ID = "7d1f";
const EXPECTED: Record<string, string | null> = {
  booking: "/(root)/screens/services/booking/7d1f",
  customer_vouchers: "/(root)/screens/profileScreens/Account/Vouchers",
  customer_wallet: "/(root)/screens/profileScreens/Account/Wallet",
  flash_sale: "/(root)/screens/flash-sales",
  negotiation: "/(root)/screens/negotiations/7d1f",
  order: "/(root)/screens/profileScreens/orders/7d1f",
  orders: "/(root)/screens/profileScreens/orders",
  product: "/(root)/screens/7d1f",
  profile: "/(root)/screens/profileScreens/CustomerProfile",
  provider_application: "/vendor/services",
  provider_quotation: "/vendor/bookings?queue=quotes",
  quotation: "/(root)/screens/services/quotes",
  saved_search: "/(root)/screens/saved-searches?highlight=7d1f",
  vendor_campaign: "/vendor/campaigns",
  vendor_campaign_submit: "/vendor/campaign-submit/7d1f",
  vendor_flash_sale: "/vendor/flash-sales",
  vendor_order: "/vendor/orders/7d1f",
  vendor_product: "/vendor/products?highlightId=7d1f",
  vendor_riders: "/vendor/delivery",
  vendor_vouchers: "/vendor/vouchers",
  vendor_wallet: "/vendor/wallet",
  customer_chat: "/(root)/screens/profileScreens/Account/Chats",
  vendor_chat: "/(root)/screens/productDetails/chat/store?threadId=7d1f&viewer=vendor",
  reviews: "/vendor/reviews",
  inventory: "/vendor/inventory",
  returns: "/vendor/returns",
  deliveries: "/vendor/delivery",
  admin_campaigns: null,
  admin_rider_payout: null,
  courier_application: null,
  courier_delivery: null,
  courier_earnings: null,
  courier_home: null,
  courier_offer: null,
  courier_day: null,
  rider_alert: null,
  support_chat: "/(root)/screens/support/chat",
};
for (const [type, href] of Object.entries(EXPECTED)) assert.equal(go(type, ID), href, type);

// With the server's code beside the app, nothing it sends may be missing above.
const server = join(__dirname, "../../ODOS_MOBILE_BACKEND/app");
if (existsSync(server)) {
  const sent = new Set<string>();
  const walk = (folder: string) => {
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith(".py")) for (const found of readFileSync(path, "utf8").matchAll(/route_type="([a-z_]+)"/g)) sent.add(found[1]);
    }
  };
  walk(server);
  assert.ok(sent.size > 20);
  for (const type of sent) assert.ok(type in EXPECTED, `no screen decided for ${type}`);
}

// Without an id, the list.
assert.equal(go("order"), "/(root)/screens/profileScreens/orders");
assert.equal(go("vendor_product"), "/vendor/products");
assert.equal(go("vendor_campaign_submit"), "/vendor/campaigns");

// Chats
assert.equal(
  go("customer_chat", "store1:thread1"),
  "/(root)/screens/productDetails/chat/store1?threadId=thread1&viewer=customer",
);
assert.equal(go("vendor_chat"), "/vendor/chats");

// Who a booking notice is for
assert.equal(go("booking", ID, "booking_request"), "/vendor/bookings/7d1f");
assert.equal(go("booking", null, "booking_request"), "/vendor/bookings");
assert.equal(go("booking", ID, "booking_confirmed_seller"), "/vendor/bookings/7d1f");
assert.equal(go("booking", ID, "booking_disputed"), "/vendor/bookings/7d1f");
assert.equal(go("booking", ID, "booking_accepted"), "/(root)/screens/services/booking/7d1f");

// Staff alerts name an order the reader doesn't own
assert.equal(go("order", ID, "delivery_overdue"), null);

// The shop's own notices, picked out of a feed that also holds its owner's shopping
const forShop = (kind: string, routeType: string | null = null) => isShopNotice({ kind, routeType });
for (const [kind, route] of [
  ["vendor_order_received", "vendor_order"],
  ["order_cancelled", "vendor_order"],
  ["order_reschedule_requested", "vendor_order"],
  ["wallet_credit", "vendor_wallet"],
  ["vendor_approved", "profile"],
  ["booking_confirmed_seller", "booking"],
  ["booking_request", "booking"],
  ["negotiation_agreed_seller", "negotiation"],
  ["quotation_requested", "provider_quotation"],
  ["payout_paid", null],
] as const) assert.ok(forShop(kind, route), kind);
for (const [kind, route] of [
  ["order_placed", "order"],
  ["order_cancelled", "order"],
  ["vendor_departing", "order"],
  ["voucher_expiring_soon", "customer_vouchers"],
  ["wallet_refund", "customer_wallet"],
  ["booking_confirmed", "booking"],
  ["withdrawal_updated", "courier_earnings"],
  ["negotiation_agreed", "negotiation"],
] as const) assert.ok(!forShop(kind, route), kind);

// Notices with only "your profile", or nothing
assert.equal(go("profile", ID, "vendor_approved"), "/vendor/dashboard");
assert.equal(go("profile", ID, "vendor_rejected"), "/vendor/application-status");
assert.equal(go("profile", ID, "password_changed"), "/(root)/screens/profileScreens/CustomerProfile");
assert.equal(go(null, null, "payout_paid"), "/vendor/wallet");
assert.equal(go(null, null, "review_received"), "/vendor/reviews");
assert.equal(go(null, null, "something_new"), null);

// Pushes
assert.equal(
  noticeHref(targetFromPush({ type: "vendor_chat_message", routeType: "vendor_chat", routeTargetId: "t1", storeId: "s1", threadId: "t1" })),
  "/(root)/screens/productDetails/chat/s1?threadId=t1&viewer=vendor",
);
assert.equal(noticeHref(targetFromPush({ orderId: "o1" })), "/(root)/screens/profileScreens/orders/o1");
assert.equal(noticeHref(targetFromPush({ routeType: "saved_search", routeTargetId: "a b" })), "/(root)/screens/saved-searches?highlight=a%20b");
assert.equal(noticeHref(targetFromPush({})), null);
assert.equal(noticeHref(targetFromPush({ type: "vendor_order_reminder", orderId: "o1" })), "/vendor/orders/o1");
assert.equal(noticeHref(targetFromPush({ type: "vendor_low_stock" })), "/vendor/inventory");

assert.equal(noticeTone("payout_paid"), "money");
assert.equal(noticeTone("inventory_low"), "stock");
assert.equal(noticeTone("order_delivered"), "order");
assert.equal(noticeTone("password_changed"), "account");

console.log("notification routes: ok");
