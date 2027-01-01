import { safeHref } from "@/utils/resources/body";
import type { Href } from "expo-router";

/**
 * Guides, notifications and answers are written once and name pages of the
 * website. This says which screen each one is on the phone.
 */

const HELP = "/(root)/screens/profileScreens/helpAndSupport";
const ACCOUNT = "/(root)/screens/profileScreens/Account";

const EXACT: Record<string, string> = {
  "/": "/(root)/(tabs)",
  "/products": "/(root)/screens/products",
  "/categories": "/(root)/(tabs)/category",
  "/deals": "/(root)/screens/deals",
  "/campaigns": "/(root)/screens/campaigns",
  "/services": "/(root)/screens/services",
  "/stores": "/(root)/screens/stores/stores",
  "/market": "/(root)/screens/market",
  "/cart": "/(root)/(tabs)/cart",
  "/checkout": "/(root)/(tabs)/cart",
  "/wishlist": "/(root)/(tabs)/wishlist",
  "/orders": "/(root)/screens/profileScreens/orders",
  "/notifications": "/(root)/screens/Notification",
  "/assistant": "/(root)/screens/assistant",
  "/account": "/(root)/(tabs)/profile",
  "/account/negotiations": "/(root)/screens/negotiations",
  "/account/saved-stores": "/(root)/screens/saved-stores",
  "/account/saved-searches": "/(root)/screens/saved-searches",
  "/account/bookings": "/(root)/screens/services/bookings",
  "/account/quotes": "/(root)/screens/services/quotes",
  "/help": `${HELP}/GetHelp`,
  "/help/chat": "/(root)/screens/support/chat",
  "/resources": `${HELP}/Resources`,
  "/resources/saved": "/(root)/screens/resources/saved",
  "/returns": `${HELP}/LegalPolicy?doc=returns`,
  "/terms": `${HELP}/LegalPolicy?doc=terms`,
  "/privacy": `${HELP}/LegalPolicy?doc=privacy`,
  "/sell": `${HELP}/LegalPolicy?doc=sell`,
  "/login": "/(root)/(auth)/signin",
  "/seller": "/vendor/dashboard",
  "/seller/negotiations": "/(root)/screens/negotiations?role=vendor",
  "/seller/products/new": "/vendor/products/new",
  "/seller/flash-sales": "/vendor/flash-sales",
};

/** `/account?tab=…` */
const TABS: Record<string, string> = {
  profile: "/(root)/screens/profileScreens/CustomerProfile",
  address: `${ACCOUNT}/Addresses`,
  addresses: `${ACCOUNT}/Addresses`,
  bookings: "/(root)/screens/services/bookings",
  quotes: "/(root)/screens/services/quotes",
  vouchers: `${ACCOUNT}/Vouchers`,
  returns: `${ACCOUNT}/Returns`,
  reviews: `${ACCOUNT}/Reviews`,
  wallet: `${ACCOUNT}/Wallet`,
  loyalty: "/(root)/screens/loyalty",
  chats: `${ACCOUNT}/Chats`,
  notifications: "/(root)/screens/profileScreens/personalization/Notification",
  preferences: "/(root)/screens/profileScreens/personalization/Preferences",
  vendor: `${ACCOUNT}/VendorRequest`,
};

const SELLER_PAGES = new Set([
  "analytics", "bookings", "campaigns", "chats", "customers", "delivery", "inventory", "notifications", "orders",
  "products", "projects", "refunds", "returns", "reviews", "sections", "services", "settings", "store", "team", "vouchers", "wallet",
]);

/** The website puts a product's name before its id ("kente-tote-vendor-product-1d8d"); the app needs the id alone. */
const PRODUCT_ID = /(?:^|-)((?:vendor-|admin-)?product-[a-z0-9]+)$/i;

/** One thing by its id or name. */
const ONE: [RegExp, string][] = [
  [/^\/products\/([^/]+)$/, "/(root)/screens/"],
  [/^\/categories\/([^/]+)$/, "/(root)/screens/categories/"],
  [/^\/campaigns\/([^/]+)$/, "/(root)/screens/campaigns/"],
  [/^\/services\/([^/]+)$/, "/(root)/screens/services/"],
  [/^\/stores\/([^/]+)$/, "/(root)/screens/stores/"],
  [/^\/account\/bookings\/([^/]+)$/, "/(root)/screens/services/booking/"],
  [/^\/orders\/([^/]+)$/, "/(root)/screens/profileScreens/orders/"],
  [/^\/resources\/([^/]+)$/, "/(root)/screens/resources/"],
  [/^\/seller\/orders\/([^/]+)$/, "/vendor/orders/"],
  [/^\/seller\/returns\/([^/]+)$/, "/vendor/returns/"],
];

/** The screen for a path on the website, or null when the phone has none. */
export function screenForWebPath(raw: string | null | undefined): Href | null {
  const safe = safeHref(raw);
  if (!safe?.startsWith("/")) return null;
  const [beforeHash] = safe.split("#");
  const [path, search = ""] = beforeHash.split("?");
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;

  if (clean === "/account" && search) {
    const params = new URLSearchParams(search);
    if (params.get("tab") === "vendor" && params.get("apply")) return "/vendor/apply" as Href;
    const tab = TABS[params.get("tab") ?? ""];
    if (tab) return tab as Href;
  }
  if (clean === "/resources/search") return `/(root)/screens/resources/browse${search ? `?${search}` : ""}` as Href;
  if (EXACT[clean]) return EXACT[clean] as Href;
  for (const [pattern, screen] of ONE) {
    const id = pattern.exec(clean)?.[1];
    if (id) return `${screen}${clean.startsWith("/products/") ? (PRODUCT_ID.exec(id)?.[1] ?? id) : id}` as Href;
  }
  const seller = /^\/seller\/([a-z-]+)$/.exec(clean)?.[1];
  return seller && SELLER_PAGES.has(seller) ? (`/vendor/${seller}` as Href) : null;
}
