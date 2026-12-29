import type { AssistantMessage, AssistantReferenceContext } from "@/types/assistant";

export type AssistantScreenContext =
  | "checkout"
  | "cart"
  | "product"
  | "store"
  | "orders"
  | "deals"
  | "vendor"
  | "returns"
  | "vouchers"
  | "home"
  | "assistant";

const SCREEN_SNIPPETS: { context: AssistantScreenContext; snippets: string[] }[] = [
  { context: "checkout", snippets: ["Checkout", "/checkout"] },
  { context: "cart", snippets: ["/cart", "(tabs)/cart"] },
  { context: "product", snippets: ["productDetails", "/product/"] },
  { context: "store", snippets: ["/stores/", "stores/"] },
  { context: "orders", snippets: ["profileScreens/orders", "/orders/"] },
  { context: "deals", snippets: ["/deals", "screens/deals"] },
  { context: "returns", snippets: ["Account/Returns", "/returns"] },
  { context: "vouchers", snippets: ["Account/Vouchers", "/vouchers"] },
  { context: "vendor", snippets: ["/vendor"] },
  { context: "home", snippets: ["(tabs)/index", "/(root)/(tabs)"] },
];

export function deriveAssistantScreen(pathname: string): AssistantScreenContext {
  const normalized = pathname.toLowerCase();
  for (const entry of SCREEN_SNIPPETS) {
    if (entry.snippets.some((snippet) => normalized.includes(snippet.toLowerCase()))) {
      return entry.context;
    }
  }
  return "assistant";
}

/** The website's opening questions. */
const OPENING = ["What deals are on right now?", "Find me a gift under GH₵200", "Which stores deliver to Accra?", "Help me track my order"];

const BY_SCREEN: Partial<Record<AssistantScreenContext, readonly string[]>> = {
  checkout: ["Why is my delivery fee this amount?", "Can I pay with my ODOS wallet?", "How do I use a voucher at checkout?"],
  cart: ["Do I have a voucher I can use on this cart?", "What delivery options do I have?", "Can I pay with my ODOS wallet?"],
  orders: ["Where is my latest order?", "How do I start a return?", "How do I message the store about my order?"],
  returns: ["What is the status of my return?", "How do I start a return?", "How do refunds work?"],
  vouchers: ["How do I use a saved voucher?", "Where can I find more vouchers?"],
  vendor: ["Do I have new orders waiting?", "How do I add a product?", "How do payouts work?"],
};

/** Questions to start with, about whatever the assistant was opened from. */
export function openingQuestions(screen: string, about: AssistantReferenceContext | null): readonly string[] {
  if (about?.type === "product" && about.product_id) {
    return ["Is this in stock?", "How long will delivery take?", "Are there any deals on this?", "What is the return policy?"];
  }
  const store = about?.store_name?.trim();
  if (store) return [`Suggest something from ${store}`, `What deals does ${store} have?`, `How long does delivery from ${store} take?`];
  return BY_SCREEN[screen as AssistantScreenContext] ?? OPENING;
}

/** The first thing it says. It names what it was opened from, when that is one thing. */
export function welcomeFor(about: AssistantReferenceContext | null): AssistantMessage {
  const product = about?.type === "product" ? about.product_title?.trim() : null;
  const store = about?.store_name?.trim();
  const content = product
    ? `Ask me about ${product}: stock, delivery, deals or returns.`
    : store
      ? `Ask me about ${store}: its products, its deals or delivery.`
      : "Hi! I’m the ODOS Assistant. Ask me to find products, compare prices, or point you to a store. I’ll search the marketplace for you.";
  return { id: "welcome", role: "assistant", content, createdAt: 0 };
}
