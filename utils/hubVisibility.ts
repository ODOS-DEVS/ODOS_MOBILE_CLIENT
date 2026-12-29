/** Screens where someone is writing, paying or signing in. */
const QUIET = [
  "chat", "assistant", "cart", "checkout", "payments/", "order-success", "wallet/topup-return", "signin", "signup", "onboarding",
  "verification", "verifyphone", "forgotpassword", "createpassword", "splash",
  // An order has its own way to message the shop, and the button would sit on its totals.
  "profilescreens/orders/",
  // A service, its booking and quotes have prices and buttons there, and their own message button.
  "screens/services/",
  // Amounts, and a full-width button at the bottom.
  "account/wallet", "screens/loyalty",
  // The Account tab lists Chats and the assistant itself, and its pages are forms and switches.
  "customerprofile", "account/addresses", "account/deleteaccount", "personalization/",
];

/** Screens with a bar of actions along the bottom, by route file: their addresses only differ by id. */
const WITH_BOTTOM_BAR = ["screens/[id]", "screens/negotiations/[id]"];

const ACCOUNT_TAB = "/profile";

/** Seller pages have Messages in their own menu, and amounts and Save buttons where the button would be. */
const SELLER = /^\/(vendor(\/|$)|seller-)/;

/** Whether the floating chat button stays away from a screen. */
export function hubIsHidden(pathname: string, segments: readonly string[]) {
  const path = pathname.toLowerCase();
  const route = segments.filter((part) => !part.startsWith("(")).join("/");
  return SELLER.test(path) || path === ACCOUNT_TAB || WITH_BOTTOM_BAR.includes(route) || QUIET.some((part) => path.includes(part));
}
