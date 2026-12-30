import { useProfile } from "@/context/ProfileContext";
import { useVouchers, type PromotionCalculation, type VoucherPreview } from "@/hooks/useVouchers";
import { toOrderItems, type CartLine } from "@/utils/cartLines";
import { useEffect, useRef, useState } from "react";

type Promotion = PromotionCalculation["appliedPromotions"][number];

export type CheckoutVoucher = {
  /** The code the shopper typed or picked. */
  code: string | null;
  /** What that code takes off, worked out for exactly this order. */
  applied: Promotion | null;
  /** Promotions ODOS puts on by itself, which can't be taken off. */
  automatic: Promotion[];
  /** Everything that comes off, together. */
  discount: number;
  /** False while the order is being priced: the total is not final until then. */
  isSettled: boolean;
  problem: string | null;
  offers: VoucherPreview[];
  apply: (code: string) => void;
  remove: () => void;
  /** Work it out again: something may have ended since. */
  refresh: () => void;
};

/**
 * What comes off an order. ODOS works it out again whenever the basket, the
 * delivery or the code changes, the same way it does when the order is placed.
 */
export function useCheckoutVoucher(lines: CartLine[], shipping: number | null, enabled: boolean): CheckoutVoucher {
  const { checkoutVoucherCode: code, setCheckoutVoucherCode: setCode } = useProfile();
  const { suggestVouchers, calculatePromotions } = useVouchers();
  const [priced, setPriced] = useState<{ key: string; result: PromotionCalculation | null } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [offers, setOffers] = useState<VoucherPreview[]>([]);

  const items = toOrderItems(lines);
  const basket = JSON.stringify([items, shipping]);
  const active = enabled && lines.length > 0 && shipping !== null;
  const latest = useRef({ items, shippingAmount: shipping ?? 0 });
  useEffect(() => {
    latest.current = { items, shippingAmount: shipping ?? 0 };
  });
  const [round, setRound] = useState(0);
  const key = `${round} ${code ?? ""} ${basket}`;

  useEffect(() => {
    if (!active) return;
    let live = true;
    const refuse = (reason: string) => {
      setProblem(reason);
      setCode(null);
    };
    calculatePromotions({ ...latest.current, voucherCode: code })
      .then((result) => {
        if (!live) return;
        if (code && !result?.appliedPromotions.some((promotion) => promotion.code === code)) {
          return refuse(result?.refusal ?? "Your order already has a better promotion than that code.");
        }
        setPriced({ key, result });
        if (code) setProblem(null);
      })
      .catch((error: unknown) => {
        if (!live) return;
        if (!code) return setPriced({ key, result: null });
        refuse(
          error instanceof Error && error.name !== "TypeError"
            ? error.message
            : "We couldn't check that code. Check your connection and try again.",
        );
      });
    return () => {
      live = false;
    };
  }, [active, calculatePromotions, code, key, setCode]);

  useEffect(() => {
    if (!active || code) return;
    let live = true;
    suggestVouchers(latest.current)
      .then((found) => live && setOffers(found))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [active, basket, code, suggestVouchers]);

  const current = priced?.key === key ? priced : null;
  const promotions = current?.result?.appliedPromotions ?? [];
  const automatic = promotions.filter((promotion) => promotion.code !== code);
  return {
    code,
    applied: promotions.find((promotion) => promotion.code === code) ?? null,
    automatic,
    discount: current?.result?.discountAmount ?? 0,
    isSettled: current !== null,
    problem,
    offers: offers.filter((offer) => !automatic.some((promotion) => promotion.code === offer.code)),
    apply: (next) => {
      setProblem(null);
      setCode(next.trim().toUpperCase() || null);
    },
    remove: () => {
      setProblem(null);
      setCode(null);
    },
    refresh: () => setRound((now) => now + 1),
  };
}
