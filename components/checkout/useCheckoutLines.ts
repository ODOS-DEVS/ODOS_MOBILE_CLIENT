import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { bringUpToDate, readCartFacts } from "@/services/cartRefresh";
import { addLine, setLineQuantity, type CartLine, type CartLineInput } from "@/utils/cartLines";
import { useCallback, useEffect, useState } from "react";

export type CheckoutLines = {
  lines: CartLine[];
  /** Prices and stock have been read again since this screen opened. */
  isReady: boolean;
  failed: boolean;
  refresh: () => Promise<void>;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
};

/**
 * What is being bought: the cart, or one thing straight from its page. Either
 * way today's price and any agreed price are read before it can be paid for.
 */
export function useCheckoutLines(buyNow: CartLineInput | null): CheckoutLines {
  const { user, accessToken } = useAuth();
  const { cart, refreshCart, setQuantity: setCartQuantity, removeItem, cartLoadError } = useCart();
  const [single, setSingle] = useState<CartLine[]>(() => (buyNow ? addLine([], buyNow) : []));
  const [singleFailed, setSingleFailed] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const alone = Boolean(buyNow);
  const productId = buyNow?.id;
  const signedIn = Boolean(user);

  const refresh = useCallback(async () => {
    if (!productId) {
      await refreshCart();
    } else {
      const facts = await readCartFacts([productId], accessToken, signedIn);
      setSingle((lines) => bringUpToDate(lines, facts));
      setSingleFailed(Boolean(facts.failure));
    }
    setIsReady(true);
  }, [accessToken, productId, refreshCart, signedIn]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the requests answer
    void refresh();
  }, [refresh]);

  return {
    lines: alone ? single : cart,
    isReady,
    failed: alone ? singleFailed : Boolean(cartLoadError),
    refresh,
    setQuantity: (key, quantity) => (alone ? setSingle((lines) => setLineQuantity(lines, key, quantity)) : setCartQuantity(key, quantity)),
    remove: (key) => (alone ? setSingle((lines) => lines.filter((line) => line.key !== key)) : void removeItem(key)),
  };
}
