import { MAX_LINE_QUANTITY } from "@/utils/cartLines";

export type ProblemLine = { key: string; productId: string; name: string; quantity: number };

export type CheckoutFix = { kind: "setQuantity"; quantity: number } | { kind: "remove" } | { kind: "removeVoucher" };

export type CheckoutProblem = {
  message: string;
  /** The cart line the refusal is about, when it names one. */
  lineKey?: string;
  /** The repair one button can make, when the message says what would work. */
  fix?: CheckoutFix;
  /** Checkout has already read the new figures, so looking at them is all there is to do. */
  updated?: boolean;
};

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Turns a refused order into something to act on where it happened
 * (web_odos/libs/checkout-errors.ts). The API names the line in its sentence,
 * sometimes by an id nobody should have to read.
 */
export function describeCheckoutProblem(
  rawMessage: string,
  lines: ProblemLine[],
  maxPerLine: number = MAX_LINE_QUANTITY,
): CheckoutProblem {
  let message = rawMessage.trim();
  const changed = /^Some item prices changed/i.test(message) ? "A price" : /^Delivery fee changed/i.test(message) ? "The delivery price" : null;
  if (changed) {
    return { message: `${changed} changed while you were checking out. We've updated your order, so check the new total before you pay.`, updated: true };
  }

  let line = lines.find((entry) => entry.productId && message.includes(entry.productId));
  if (line) {
    const { productId, name } = line;
    message = message
      .replace(new RegExp(`Product ${escape(productId)} is no longer available for checkout\\.?`), `${name} is no longer available.`)
      .replace(new RegExp(escape(productId), "g"), name);
  } else {
    // Longest first, so "Rice 5kg" doesn't claim a message about "Rice 5kg bag".
    line = [...lines].sort((a, b) => b.name.length - a.name.length).find((entry) => entry.name && message.includes(entry.name));
  }
  message = message.replace(/\b(?:vendor|admin)-product-[0-9a-f]+\b/gi, "an item in your cart");

  if (/promo code|voucher/i.test(message) && !line) return { message, fix: { kind: "removeVoucher" } };
  if (!line) return { message };

  const held = line.quantity;
  const lowerTo = (allowed: number): CheckoutFix =>
    allowed > 0 && allowed < held ? { kind: "setQuantity", quantity: allowed } : { kind: "remove" };
  const found = message.match(/Only (\d+) left/i) ?? message.match(/you can add (\d+) more/i);
  if (found) return { message, lineKey: line.key, fix: lowerTo(Math.min(Number(found[1]), maxPerLine)) };

  // An agreed price stays agreed for the number it was struck for.
  const covers = message.match(/agreed price covers (\d+)/i);
  if (covers && Number(covers[1]) < held) {
    return { message, lineKey: line.key, fix: { kind: "setQuantity", quantity: Number(covers[1]) } };
  }
  if (/out of stock|no longer available|sold out|reached it|on vacation|taking orders|only for/i.test(message)) {
    return { message, lineKey: line.key, fix: { kind: "remove" } };
  }
  return { message, lineKey: line.key };
}
