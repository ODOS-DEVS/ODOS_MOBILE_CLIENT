import type { AssistantAction } from "@/types/assistant";
import { screenForWebPath } from "@/utils/webRoutes";
import type { Href } from "expo-router";

/**
 * The assistant names screens by the paths older versions of the app had. One
 * that leads nowhere is dropped, so an answer never offers a dead button.
 */

const ACCOUNT = "/screens/profileScreens/Account";
const HELP = "/screens/profileScreens/helpAndSupport";

const EXACT: Record<string, Href> = {
  "/screens/deals": "/(root)/screens/deals",
  "/screens/search": "/(root)/(tabs)/search" as Href,
  "/screens/market": "/(root)/screens/market",
  "/screens/flash-sales": "/(root)/screens/flash-sales",
  "/screens/new-products": "/(root)/screens/new-products",
  "/screens/popular": "/(root)/screens/popular",
  "/screens/promo-deals": "/(root)/screens/promo-deals",
  "/screens/Checkout": "/(root)/screens/Checkout",
  "/screens/Notification": "/(root)/screens/Notification",
  "/screens/loyalty": "/(root)/screens/loyalty",
  "/screens/negotiations": "/(root)/screens/negotiations",
  "/screens/services": "/(root)/screens/services",
  "/screens/stores/stores": "/(root)/screens/stores/stores",
  "/screens/support/chat": "/(root)/screens/support/chat",
  "/screens/profileScreens/orders": "/(root)/screens/profileScreens/orders",
  [`${ACCOUNT}/Vouchers`]: "/(root)/screens/profileScreens/Account/Vouchers",
  [`${ACCOUNT}/Chats`]: "/(root)/screens/profileScreens/Account/Chats",
  [`${ACCOUNT}/Returns`]: "/(root)/screens/profileScreens/Account/Returns",
  [`${ACCOUNT}/Wallet`]: "/(root)/screens/profileScreens/Account/Wallet",
  [`${ACCOUNT}/Addresses`]: "/(root)/screens/profileScreens/Account/Addresses",
  [`${ACCOUNT}/Reviews`]: "/(root)/screens/profileScreens/Account/Reviews",
  [`${HELP}/FAQ`]: "/(root)/screens/profileScreens/helpAndSupport/GetHelp",
  [`${HELP}/GetHelp`]: "/(root)/screens/profileScreens/helpAndSupport/GetHelp",
  [`${HELP}/Resources`]: "/(root)/screens/profileScreens/helpAndSupport/Resources",
  "/(tabs)": "/(root)/(tabs)",
  "/(tabs)/index": "/(root)/(tabs)",
  "/(tabs)/cart": "/(root)/(tabs)/cart",
  "/(tabs)/wishlist": "/(root)/(tabs)/wishlist",
  "/(tabs)/category": "/(root)/(tabs)/category",
  "/(tabs)/profile": "/(root)/(tabs)/profile",
  "/(tabs)/search": "/(root)/(tabs)/search" as Href,
  "/(auth)/signin": "/(root)/(auth)/signin",
};

const product = (id: string): Href => ({ pathname: "/(root)/screens/[id]", params: { id } });

/** Screens about one thing. The id is the last part of the path. */
const ONE: [RegExp, (id: string) => Href | null][] = [
  [/^\/screens\/productDetails\/chat\/([^/]+)$/, (vendorId) => ({ pathname: "/(root)/screens/productDetails/chat/[vendorId]", params: { vendorId } })],
  [/^\/screens\/(?:productDetails|product-reviews)\/([^/]+)$/, product],
  [/^\/screens\/profileScreens\/orders\/([^/]+)$/, (orderId) => ({ pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId } })],
  [/^(?:\/screens)?\/stores?\/([^/]+)$/, (id) => ({ pathname: "/(root)/screens/stores/[id]", params: { id } })],
  [/^\/screens\/categories\/([^/]+)$/, (id) => screenForWebPath(`/categories/${id}`)],
  [/^\/screens\/campaigns\/([^/]+)$/, (id) => screenForWebPath(`/campaigns/${id}`)],
  [/^\/screens\/services\/([^/]+)$/, (id) => screenForWebPath(`/services/${id}`)],
];

const SELLER = new Set(["dashboard", "orders", "wallet", "products", "returns", "chats", "vouchers", "settings", "analytics", "inventory", "store"]);

/** Where a suggestion leads, or null when the app has no such screen. */
export function screenForAction({ route, params = {} }: Pick<AssistantAction, "route" | "params">): Href | null {
  const path = route.trim().replace(/^\/\(root\)/, "").replace(/\/+$/, "");
  if (!path.startsWith("/")) return null;
  const rest = Object.keys(params).length ? params : undefined;
  if (EXACT[path]) return rest ? ({ pathname: EXACT[path], params: rest } as Href) : EXACT[path];

  const seller = /^\/vendor\/([a-z-]+)$/.exec(path)?.[1];
  if (seller) return SELLER.has(seller) ? (path as Href) : null;

  if (path === "/screens/[id]") return params.id ? product(params.id) : null;
  // "/screens/stores/[id]" with its id in `params`, or the id already in place.
  const slot = /\[(\w+)\]/.exec(path);
  if (slot && !params[slot[1]]) return null;
  const filled = slot ? path.replace(slot[0], encodeURIComponent(params[slot[1]])) : path;

  for (const [pattern, build] of ONE) {
    const id = pattern.exec(filled)?.[1];
    if (!id) continue;
    const href = build(decodeURIComponent(id));
    return href && typeof href === "object" ? ({ ...href, params: { ...params, ...(href.params as object) } } as Href) : href;
  }
  return screenForWebPath(filled);
}
