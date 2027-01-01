import { useAuth } from "@/context/AuthContext";
import { listNegotiations, type Negotiation } from "@/services/negotiationService";
import { lineKey } from "@/utils/cartLines";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

export type ProductOffer = {
  /** A price this shopper can buy this exact size and colour at. */
  agreed: { unitPrice: number; quantity: number; negotiationId: string } | null;
  /** An offer still being talked about. */
  open: Negotiation | null;
};

/** What this shopper has already arranged with the seller for this product. */
export function useProductOffer(productId: string, size: string | null, color: string | null, enabled: boolean): ProductOffer {
  const { user, accessToken } = useAuth();
  const [mine, setMine] = useState<Negotiation[]>([]);
  const signedIn = Boolean(user);

  useFocusEffect(
    useCallback(() => {
      if (!enabled || !signedIn) return;
      let live = true;
      listNegotiations("customer", accessToken)
        .then((rows) => live && setMine(rows.filter((row) => row.productId === productId)))
        // Without it the page still works: the server applies an agreed price by itself.
        .catch(() => undefined);
      return () => {
        live = false;
      };
    }, [accessToken, enabled, productId, signedIn]),
  );

  const key = lineKey(productId, size, color);
  const here = signedIn ? mine.filter((row) => lineKey(row.productId, row.selectedSize, row.selectedColor) === key) : [];
  const deal = here.find((row) => row.agreement?.status === "accepted" && row.agreement.secondsRemaining > 0);
  return {
    agreed: deal?.agreement
      ? { unitPrice: deal.agreement.agreedUnitPrice, quantity: deal.agreement.quantity, negotiationId: deal.id }
      : null,
    open: here.find((row) => row.status === "open") ?? null,
  };
}
