import { useAuth } from "@/context/AuthContext";
import { apiJson } from "@/services/apiClient";
import { BEHAVIOR_EVENT_TYPES, trackBehaviorEvent } from "@/services/behaviorTracking";
import { bringUpToDate, readCartFacts, withPicture } from "@/services/cartRefresh";
import {
  addLine,
  cartCount,
  findLine,
  lineKey,
  readSavedLines,
  saveLines,
  setLineQuantity,
  type CartLine,
  type CartLineInput,
} from "@/utils/cartLines";
import { readDevice, writeDevice } from "@/utils/deviceStorage";
import { CART_KEY, onPhoneHandedOver } from "@/utils/phoneOwner";
import { classifyFetchError, type FetchErrorKind } from "@/utils/fetchCache";
import { resolveApiMediaUrl } from "@/utils/media";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

export { cartLineUnitPrice } from "@/utils/cartLines";
export type CartItem = CartLine;

type CartContextType = {
  cart: CartItem[];
  /** Prices, stock and agreed prices are being read again. */
  isSyncingCart: boolean;
  cartItemCount: number;
  /** The last read failed, so what is shown may be out of date. */
  cartLoadError: string | null;
  cartLoadErrorKind: FetchErrorKind;
  /** All sizes and colours of a product together. */
  getItemQuantity: (productId: string) => number;
  addToCart: (product: Omit<CartLineInput, "quantity">) => Promise<void>;
  addItemsToCart: (products: CartLineInput[]) => Promise<void>;
  /** These take a line's own key, or a product id when it has one line. */
  setQuantity: (keyOrId: string, quantity: number) => void;
  increaseQty: (keyOrId: string) => Promise<void>;
  decreaseQty: (keyOrId: string) => Promise<void>;
  removeItem: (keyOrId: string) => Promise<void>;
  /** Puts back a line that was just removed, where it was. */
  restoreItem: (line: CartItem, index?: number) => void;
  clearCart: () => Promise<void>;
  /** Takes out what an order has just paid for, and leaves anything added since. */
  dropBought: (
    items: { product_id: string; selected_size?: string | null; selected_color?: string | null }[],
    /** Bought outside the cart: only what waited there at the same agreed price goes, as that price is now used. */
    onlyDeals?: boolean,
  ) => void;
  refreshCart: () => Promise<void>;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

/** Coming back to the app is a reason to look again, but not every few seconds. */
const REFRESH_AFTER_MS = 60_000;

type ServerCartItem = {
  product_id: string;
  title: string;
  image_url: string | null;
  image_key: string | null;
  category: string | null;
  price: string;
  quantity: number;
};

/**
 * The cart lives on the phone, as the website's lives in the browser: guests can
 * fill one, and it is sent to ODOS only as an order. Prices and stock are read
 * again from the catalogue, so a line never quotes a price that has changed.
 */
export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const { user, accessToken } = useAuth();
  const [saved] = useState(() => readDevice(CART_KEY));
  const [cart, setCart] = useState<CartItem[]>(() => readSavedLines(saved).map(withPicture));
  const [isSyncingCart, setIsSyncingCart] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);
  const cartRef = useRef(cart);
  const readAt = useRef(0);
  const run = useRef(0);

  /** Every change goes through here, so two in a row both count and both are saved. */
  const change = useCallback((next: (lines: CartItem[]) => CartItem[]) => {
    const lines = next(cartRef.current);
    if (lines === cartRef.current) return;
    cartRef.current = lines;
    writeDevice(CART_KEY, saveLines(lines));
    setCart(lines);
  }, []);

  useEffect(
    () =>
      onPhoneHandedOver(() => {
        const held = readDevice(CART_KEY);
        // A phone that never held a cart stays that way, or the one kept on the server is not brought over below.
        if (held !== null) change(() => readSavedLines(held).map(withPicture));
      }),
    [change],
  );

  const refreshCart = useCallback(async () => {
    const ids = [...new Set(cartRef.current.map((line) => line.id))];
    if (!ids.length) {
      setLoadError(null);
      return;
    }
    const mine = ++run.current;
    readAt.current = Date.now();
    setIsSyncingCart(true);
    const facts = await readCartFacts(ids, user ? accessToken : null, Boolean(user));
    if (mine !== run.current) return;
    change((lines) => bringUpToDate(lines, facts));
    setLoadError(facts.failure);
    setIsSyncingCart(false);
  }, [accessToken, change, user]);

  // Signing in can bring agreed prices, and signing out takes them away.
  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  useEffect(() => {
    const watch = AppState.addEventListener("change", (state) => {
      if (state === "active" && Date.now() - readAt.current > REFRESH_AFTER_MS) void refreshCart();
    });
    return () => watch.remove();
  }, [refreshCart]);

  // Earlier versions kept a signed-in shopper's cart on the server. Bring it over once.
  useEffect(() => {
    if (saved !== null || !user || !accessToken) return;
    let live = true;
    apiJson<ServerCartItem[]>("/cart", { accessToken })
      .then((items) => {
        // Anything put in since then means this phone already has a cart of its own.
        if (!live || readDevice(CART_KEY) !== null) return;
        change((lines) =>
          items
            .reduce(
              (all, item) =>
                addLine(all, {
                  id: item.product_id,
                  title: item.title,
                  category: item.category ?? undefined,
                  price: Number(item.price) || 0,
                  imageKey: item.image_key ?? undefined,
                  imageUrl: resolveApiMediaUrl(item.image_url),
                  quantity: item.quantity,
                }),
              lines,
            )
            .map(withPicture),
        );
        void refreshCart();
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [accessToken, change, refreshCart, saved, user]);

  const addItemsToCart = useCallback(
    async (products: CartLineInput[]) => {
      change((lines) => products.reduce(addLine, lines).map((line) => (line.image ? line : withPicture(line))));
      for (const product of products) {
        trackBehaviorEvent({
          eventType: BEHAVIOR_EVENT_TYPES.ADD_TO_CART,
          productId: product.id,
          category: product.category ?? null,
          sourceScreen: "cart",
          metadata: { quantity: product.quantity ?? 1, price: product.price },
        });
      }
      // A quick add knows little about the product: its shop, stock and any agreed price follow.
      void refreshCart();
    },
    [change, refreshCart],
  );

  const addToCart = useCallback(
    (product: Omit<CartLineInput, "quantity">) => addItemsToCart([{ ...product, quantity: 1 }]),
    [addItemsToCart],
  );

  const setQuantity = useCallback(
    (keyOrId: string, quantity: number) => {
      const line = findLine(cartRef.current, String(keyOrId));
      if (line) change((lines) => setLineQuantity(lines, line.key, quantity));
    },
    [change],
  );

  const step = useCallback(
    async (keyOrId: string, by: number) => {
      const line = findLine(cartRef.current, String(keyOrId));
      if (line) setQuantity(line.key, line.quantity + by);
    },
    [setQuantity],
  );
  const increaseQty = useCallback((keyOrId: string) => step(keyOrId, 1), [step]);
  const decreaseQty = useCallback((keyOrId: string) => step(keyOrId, -1), [step]);

  const removeItem = useCallback(
    async (keyOrId: string) => {
      const line = findLine(cartRef.current, String(keyOrId));
      if (!line) return;
      change((lines) => lines.filter((entry) => entry.key !== line.key));
      trackBehaviorEvent({
        eventType: BEHAVIOR_EVENT_TYPES.REMOVE_FROM_CART,
        productId: line.id,
        category: line.category ?? null,
        sourceScreen: "cart",
      });
    },
    [change],
  );

  const restoreItem = useCallback(
    (line: CartItem, index = cartRef.current.length) =>
      change((lines) =>
        lines.some((entry) => entry.key === line.key) ? lines : [...lines.slice(0, index), line, ...lines.slice(index)],
      ),
    [change],
  );

  const clearCart = useCallback(async () => change((lines) => (lines.length ? [] : lines)), [change]);

  const dropBought = useCallback<CartContextType["dropBought"]>(
    (items, onlyDeals = false) => {
      const bought = new Set(items.map((item) => lineKey(item.product_id, item.selected_size, item.selected_color)));
      change((lines) => lines.filter((line) => !bought.has(line.key) || (onlyDeals && line.negotiatedUnitPrice == null)));
    },
    [change],
  );

  const getItemQuantity = useCallback(
    (productId: string) => cartCount(cart.filter((line) => line.id === String(productId))),
    [cart],
  );

  const value = useMemo(
    () => ({
      cart,
      isSyncingCart,
      cartItemCount: cartCount(cart),
      cartLoadError: loadError ? "We couldn't check the latest prices." : null,
      cartLoadErrorKind: classifyFetchError(loadError),
      getItemQuantity,
      addToCart,
      addItemsToCart,
      setQuantity,
      increaseQty,
      decreaseQty,
      removeItem,
      restoreItem,
      clearCart,
      dropBought,
      refreshCart,
    }),
    [
      addItemsToCart,
      addToCart,
      cart,
      clearCart,
      decreaseQty,
      dropBought,
      getItemQuantity,
      increaseQty,
      isSyncingCart,
      loadError,
      refreshCart,
      removeItem,
      restoreItem,
      setQuantity,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
};
