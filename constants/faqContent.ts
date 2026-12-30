/**
 * Common questions. The facts are the website's (`libs/faq-content.ts` there);
 * only where to press differs. If a fact changes, change both.
 */
export type FaqItem = {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string[];
};

export const FAQ_CATEGORIES = ["Get started", "Orders", "Delivery", "Payment", "Vouchers", "Returns", "Markets"] as const;
export type FaqCategory = (typeof FAQ_CATEGORIES)[number];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-account-1",
    category: "Get started",
    question: "How do I update my profile details?",
    answer: ["Open Account, then your profile.", "Edit your name, phone or photo and save."],
  },
  {
    id: "faq-account-2",
    category: "Get started",
    question: "Do I need an account to shop on ODOS?",
    answer: ["You can browse stores and products as a guest.", "Sign in to save addresses, track orders, use vouchers, and chat with stores."],
  },
  {
    id: "faq-orders-1",
    category: "Orders",
    question: "How do I track my order?",
    answer: [
      "Open Orders from your account and choose the order you want.",
      "You'll see where it is now, the full breakdown, and store chat if you need help. When an ODOS rider is bringing it, you can watch them on the map.",
    ],
  },
  {
    id: "faq-orders-2",
    category: "Orders",
    question: "Can I cancel an order?",
    answer: [
      "If the store has not started preparing it yet, open the order and choose Cancel order.",
      "Once a store starts preparing your order, message the store from the order page instead.",
    ],
  },
  {
    id: "faq-delivery-1",
    category: "Delivery",
    question: "What delivery options does ODOS offer?",
    answer: [
      "Day delivery comes on a rider's afternoon round, on the day shown at checkout.",
      "Fast delivery sets off as soon as your order is packed, where it's available.",
      "You can also collect an order from one shop yourself, for free, where the shop offers it.",
    ],
  },
  {
    id: "faq-delivery-2",
    category: "Delivery",
    question: "How is my delivery fee calculated?",
    answer: [
      "Delivery fees depend on how far you are from the shop and the delivery you choose at checkout.",
      "The exact fee is always shown before you pay.",
    ],
  },
  {
    id: "faq-payment-1",
    category: "Payment",
    question: "Are there extra fees for card payments?",
    answer: ["No. ODOS does not add extra payment fees for debit or credit card transactions."],
  },
  {
    id: "faq-payment-2",
    category: "Payment",
    question: "Why can't I check out with my card?",
    answer: [
      "Confirm your card number, expiry date, and CVV are correct.",
      "Check that you have enough funds and that online transactions are enabled with your bank.",
      "If it still fails, try another payment method or contact support.",
    ],
  },
  {
    id: "faq-payment-3",
    category: "Payment",
    question: "Can I pay with my ODOS wallet?",
    answer: ["If your wallet balance covers the order, you'll see it as a payment option at checkout.", "Top up from Wallet in your account before you check out."],
  },
  {
    id: "faq-vouchers-1",
    category: "Vouchers",
    question: "How do I apply a voucher at checkout?",
    answer: [
      "Claim vouchers from Deals, or from Vouchers in your account.",
      "At checkout, pick one of your vouchers or type a code in before you place the order.",
    ],
  },
  {
    id: "faq-vouchers-2",
    category: "Vouchers",
    question: "Why was my voucher rejected?",
    answer: [
      "The voucher may have expired, already been used, or not meet the minimum order amount.",
      "Check Vouchers in your account for its terms and expiry.",
    ],
  },
  {
    id: "faq-returns-1",
    category: "Returns",
    question: "How do I start a return?",
    answer: ["Open Returns in your account and pick the delivered item.", "Explain the issue and send it. The store or the ODOS team will review your request."],
  },
  {
    id: "faq-returns-2",
    category: "Returns",
    question: "How long do refunds take?",
    answer: [
      "After your return is approved, refunds go back to your original payment method.",
      "Timing depends on your bank or mobile money provider, and is usually a few business days.",
    ],
  },
  {
    id: "faq-markets-1",
    category: "Markets",
    question: "How do I find stores in my city?",
    answer: ["Open Market, or search for a store by name.", "Use the category and market filters to narrow down fashion, electronics, beauty and more."],
  },
  {
    id: "faq-markets-2",
    category: "Markets",
    question: "Can I chat with a store before buying?",
    answer: ["Yes. Open a product or store page and choose Chat to message the vendor directly.", "Your conversations stay under Chats in your account."],
  },
];

export function matchFaq(item: FaqItem, query: string): boolean {
  const words = query.trim().toLowerCase();
  return !words || [item.question, ...item.answer].some((line) => line.toLowerCase().includes(words));
}
