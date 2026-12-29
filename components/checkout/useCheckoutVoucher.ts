import { useProfile } from "@/context/ProfileContext";
import { useVouchers, type VoucherPreview } from "@/hooks/useVouchers";
import { toOrderItems, type CartLine } from "@/utils/cartLines";
import { useEffect, useRef, useState } from "react";

export type CheckoutVoucher = {
  /** The code on this order, whether typed, saved or found for the shopper. */
  code: string | null;
  /** What it takes off, worked out for exactly this order. */
  preview: VoucherPreview | null;
  discount: number;
  /** False while a code is being priced: the total is not final until then. */
  isSettled: boolean;
  problem: string | null;
  offers: VoucherPreview[];
  apply: (code: string) => void;
  remove: () => void;
};

/**
 * The promo code on an order. ODOS prices it again whenever the basket or the
 * delivery changes. A promotion may be applied for the shopper once; after they
 * take one off, none comes back on its own.
 */
export function useCheckoutVoucher(lines: CartLine[], shipping: number | null, enabled: boolean): CheckoutVoucher {
  const { checkoutVoucherCode: code, setCheckoutVoucherCode: setCode } = useProfile();
  const { previewVoucher, suggestVouchers, calculatePromotions } = useVouchers();
  const [priced, setPriced] = useState<{ key: string; preview: VoucherPreview } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [offers, setOffers] = useState<VoucherPreview[]>([]);
  /** Whether a promotion may still be put on without being asked for. */
  const mayOffer = useRef(true);

  const items = toOrderItems(lines);
  const basket = JSON.stringify([items, shipping]);
  const active = enabled && lines.length > 0 && shipping !== null;
  const latest = useRef({ items, shippingAmount: shipping ?? 0 });
  useEffect(() => {
    latest.current = { items, shippingAmount: shipping ?? 0 };
  });
  const key = `${code ?? ""} ${basket}`;

  useEffect(() => {
    if (!active || !code) return;
    let live = true;
    previewVoucher({ voucherCode: code, ...latest.current })
      .then((preview) => {
        if (!live) return;
        setPriced({ key, preview });
        setProblem(null);
      })
      .catch((error: unknown) => {
        if (!live) return;
        mayOffer.current = false;
        setProblem(
          error instanceof Error && error.name !== "TypeError"
            ? error.message
            : "We couldn't check that code. Check your connection and try again.",
        );
        setCode(null);
      });
    return () => {
      live = false;
    };
  }, [active, code, key, previewVoucher, setCode]);

  useEffect(() => {
    if (!active || code) return;
    let live = true;
    if (mayOffer.current) {
      mayOffer.current = false;
      calculatePromotions(latest.current)
        .then((result) => {
          const found = result?.appliedPromotions[0]?.code;
          if (live && found) setCode(found);
        })
        .catch(() => undefined);
    }
    suggestVouchers(latest.current)
      .then((found) => live && setOffers(found))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [active, basket, calculatePromotions, code, setCode, suggestVouchers]);

  const preview = code && priced?.key === key ? priced.preview : null;
  return {
    code,
    preview,
    discount: preview?.discountAmount ?? 0,
    isSettled: !code || Boolean(preview),
    problem,
    offers,
    apply: (next) => {
      mayOffer.current = false;
      setProblem(null);
      setCode(next.trim().toUpperCase() || null);
    },
    remove: () => {
      mayOffer.current = false;
      setProblem(null);
      setCode(null);
    },
  };
}
