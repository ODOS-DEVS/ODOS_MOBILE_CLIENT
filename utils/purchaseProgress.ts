import type { OrderStatusEvent } from "@/types/order";

/**
 * From pressing Pay to the shop taking the order. Every step is proved by an
 * event ODOS recorded; nothing is ticked on a timer. The same three steps as the
 * website (web_odos/libs/purchase-progress.ts).
 */
type Step = "placed" | "paid" | "accepted";

/** Matched whole: "payment_confirmed" contains "confirmed", which only the shop may prove. */
const PROOF: Record<Step, readonly string[]> = {
  placed: ["pending_payment", "pending"],
  paid: ["payment_confirmed", "paid"],
  accepted: ["confirmed"],
};

const WORDS: Record<Step, { label: string; waiting: string }> = {
  placed: { label: "Order placed", waiting: "Setting your order up" },
  paid: { label: "Payment confirmed", waiting: "Waiting for your payment to clear" },
  accepted: { label: "Seller accepted it", waiting: "The shop has been told. We'll let you know when they accept." },
};

export type PurchaseStep = { step: Step; label: string; waiting: string; at: string | null };

export function purchaseSteps(events: readonly Pick<OrderStatusEvent, "status" | "occurred_at">[]): PurchaseStep[] {
  return (Object.keys(PROOF) as Step[]).map((step) => {
    const at = events
      .filter((event) => PROOF[step].includes(event.status))
      .map((event) => event.occurred_at)
      .sort()[0];
    return { step, ...WORDS[step], at: at ?? null };
  });
}
