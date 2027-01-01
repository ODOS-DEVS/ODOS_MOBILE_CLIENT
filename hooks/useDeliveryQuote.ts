import { fetchDeliveryPriceFrom, fetchDeliveryQuote, type DeliveryQuoteResponse } from "@/services/deliveryApi";
import { cartLineUnitPrice, cartSubtotal, type CartLine } from "@/utils/cartLines";
import type { DeliveryMethodId, DeliveryPin } from "@/utils/delivery";
import { useCallback, useEffect, useRef, useState } from "react";

type Held = { key: string; quote: DeliveryQuoteResponse };

export type DeliveryQuoteState = {
  /** The last price ODOS gave. Null until there is one: a price is never guessed here. */
  quote: DeliveryQuoteResponse | null;
  /** True once `quote` is for exactly what was asked, which is what paying needs. */
  isCurrent: boolean;
  isLoading: boolean;
  failed: boolean;
  retry: () => void;
};

/**
 * What delivery costs for these lines, from ODOS. The previous price stays on
 * screen while a new one loads, marked by `isCurrent`.
 */
export function useDeliveryQuote({
  lines,
  region,
  city,
  method = "economy",
  pin = null,
  enabled = true,
}: {
  lines: CartLine[];
  region?: string | null;
  city?: string | null;
  method?: DeliveryMethodId;
  pin?: DeliveryPin | null;
  enabled?: boolean;
}): DeliveryQuoteState {
  const items = lines.map((line) => ({ product_id: line.id, quantity: line.quantity, unit_price: cartLineUnitPrice(line) }));
  const active = enabled && lines.length > 0;
  const ask = { subtotal: cartSubtotal(lines), region, city, selectedMethod: method, pin, items };
  const key = JSON.stringify(ask);
  const asked = useRef(ask);
  useEffect(() => {
    asked.current = ask;
  });

  const [held, setHeld] = useState<Held | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    let live = true;
    // Holding down the plus button is one question, not ten.
    const timer = setTimeout(() => {
      fetchDeliveryQuote(asked.current)
        .then((quote) => {
          if (!live) return;
          setHeld({ key, quote });
          setFailedKey(null);
        })
        .catch(() => live && setFailedKey(key));
    }, 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [active, attempt, key]);

  const retry = useCallback(() => {
    setFailedKey(null);
    setAttempt((count) => count + 1);
  }, []);

  const isCurrent = active && held?.key === key;
  const failed = active && failedKey === key;
  return { quote: active ? (held?.quote ?? null) : null, isCurrent, isLoading: active && !isCurrent && !failed, failed, retry };
}

/** What delivery from this shop starts at for a saved place. Null while unknown, and when ODOS would rather say nothing. */
export function useDeliveryPriceFrom(storeId: string | undefined, pin: DeliveryPin | null): number | null {
  const { latitude, longitude } = pin ?? {};
  const key = storeId && latitude != null && longitude != null ? `${storeId} ${latitude} ${longitude}` : null;
  const [held, setHeld] = useState<{ key: string; amount: number | null } | null>(null);
  useEffect(() => {
    if (!key || !storeId || latitude == null || longitude == null) return;
    const asked = new AbortController();
    fetchDeliveryPriceFrom(storeId, { latitude, longitude }, asked.signal)
      .then((amount) => setHeld({ key, amount }))
      // The page is whole without it.
      .catch(() => undefined);
    return () => asked.abort();
  }, [key, latitude, longitude, storeId]);
  return key && held?.key === key ? held.amount : null;
}
