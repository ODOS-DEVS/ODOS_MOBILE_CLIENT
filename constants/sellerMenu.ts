import type { IconName } from "@/components/ui";
import type { BusinessOffering } from "@/types/store";

export type SellerCountKey = "orders" | "returns" | "chats" | "lowStock" | "notifications" | "bookings";

export type SellerMenuItem = {
  href: string;
  label: string;
  icon: IconName;
  count?: SellerCountKey;
  /** What the count means, for a screen reader. */
  countLabel?: string;
  /** The business this belongs to. Absent means it serves both. */
  requires?: BusinessOffering;
};

/** The same groups, names and order as the website's Seller Center. */
export const SELLER_MENU: { label: string; items: SellerMenuItem[] }[] = [
  {
    label: "Overview",
    items: [
      { href: "/vendor/dashboard", label: "Dashboard", icon: "house" },
      { href: "/vendor/analytics", label: "Analytics", icon: "chart-column" },
    ],
  },
  {
    label: "Selling",
    items: [
      { href: "/vendor/orders", label: "Orders", icon: "shopping-bag", count: "orders", countLabel: "open", requires: "products" },
      { href: "/vendor/products", label: "Products", icon: "package", requires: "products" },
      { href: "/vendor/inventory", label: "Inventory", icon: "boxes", count: "lowStock", countLabel: "running low", requires: "products" },
      { href: "/vendor/returns", label: "Returns", icon: "rotate-cw", count: "returns", countLabel: "waiting for you", requires: "products" },
      { href: "/vendor/refunds", label: "Refunds", icon: "banknote", requires: "products" },
    ],
  },
  {
    label: "Services",
    items: [
      { href: "/vendor/services", label: "Service listings", icon: "wrench", requires: "services" },
      { href: "/vendor/bookings", label: "Bookings", icon: "calendar-clock", count: "bookings", countLabel: "waiting for your answer", requires: "services" },
      { href: "/vendor/projects", label: "Past work", icon: "images", requires: "services" },
      { href: "/vendor/team", label: "Team", icon: "users", requires: "services" },
    ],
  },
  {
    label: "Marketing",
    items: [
      { href: "/vendor/vouchers", label: "Vouchers", icon: "ticket", requires: "products" },
      { href: "/vendor/campaigns", label: "Campaigns", icon: "megaphone", requires: "products" },
      { href: "/vendor/flash-sales", label: "Flash sales", icon: "zap", requires: "products" },
      { href: "/vendor/sections", label: "Shop sections", icon: "layout-grid", requires: "products" },
    ],
  },
  {
    label: "Customers",
    items: [
      { href: "/vendor/customers", label: "Customers", icon: "users", requires: "products" },
      { href: "/vendor/chats", label: "Messages", icon: "message-square", count: "chats", countLabel: "unread" },
      { href: "/vendor/reviews", label: "Reviews", icon: "star" },
      { href: "/screens/negotiations?role=vendor", label: "Offers", icon: "handshake", requires: "products" },
    ],
  },
  {
    label: "Business",
    items: [
      { href: "/vendor/wallet", label: "Earnings", icon: "wallet" },
      { href: "/vendor/store", label: "Shop profile", icon: "store" },
      { href: "/vendor/delivery", label: "Delivery", icon: "truck", requires: "products" },
      { href: "/vendor/notifications", label: "Notifications", icon: "bell", count: "notifications", countLabel: "unread" },
      { href: "/vendor/settings", label: "Settings", icon: "settings" },
    ],
  },
];

/** The menu for one business, without the parts it does not do. */
export function sellerMenuFor(offerings: BusinessOffering[] | undefined) {
  const does = new Set<BusinessOffering>(offerings?.length ? offerings : ["products"]);
  return SELLER_MENU.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.requires || does.has(item.requires)),
  })).filter((group) => group.items.length > 0);
}
