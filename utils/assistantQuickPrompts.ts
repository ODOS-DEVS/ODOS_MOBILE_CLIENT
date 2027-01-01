import type { IconName } from "@/components/ui/Icon";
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

export type OpeningQuestion = { icon: IconName; question: string };

const ask = (icon: IconName, question: string): OpeningQuestion => ({ icon, question });

const OPENING = [
  ask("gift", "A gift under GH₵200"),
  ask("percent", "Show me today’s deals"),
  ask("package", "Where is my order?"),
  ask("wrench", "I need a tailor"),
  ask("truck", "How does delivery work?"),
];

const BY_SCREEN: Partial<Record<AssistantScreenContext, readonly OpeningQuestion[]>> = {
  checkout: [ask("truck", "How is my delivery fee worked out?"), ask("wallet", "Can I pay with my ODOS wallet?"), ask("ticket", "How do I use a voucher?")],
  cart: [ask("ticket", "Do I have a voucher I can use?"), ask("truck", "What delivery options do I have?"), ask("shield-check", "Is my money safe?")],
  orders: [ask("package", "Where is my order?"), ask("x", "Can I cancel my order?"), ask("rotate-ccw", "How do I start a return?")],
  returns: [ask("rotate-ccw", "What is the status of my return?"), ask("package", "How do I start a return?"), ask("wallet", "How long do refunds take?")],
  vouchers: [ask("ticket", "What vouchers do I have?"), ask("percent", "How do I use a voucher?")],
  vendor: [ask("bell", "What needs me today?"), ask("chart-column", "How are my sales?"), ask("package", "What is running low?"), ask("wallet", "How much can I withdraw?")],
};

/** Questions to start with, about whatever the assistant was opened from. */
export function openingQuestions(screen: string, about: AssistantReferenceContext | null): readonly OpeningQuestion[] {
  if (about?.type === "product" && about.product_id) {
    return [
      ask("package", "Is it in stock?"),
      ask("shirt", "What sizes and colours are there?"),
      ask("search", "Show me something similar"),
      ask("percent", "Show me something cheaper"),
      ask("rotate-ccw", "Can I return it?"),
    ];
  }
  if (about?.store_name?.trim()) {
    return [ask("store", "What do you sell?"), ask("percent", "What’s on sale?"), ask("clock", "Are you open now?"), ask("map-pin", "Where are you?")];
  }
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
      : "Hi! I’m the ODOS Assistant. Ask me for anything you want to buy, or about an order.";
  return { id: "welcome", role: "assistant", content, createdAt: 0 };
}
