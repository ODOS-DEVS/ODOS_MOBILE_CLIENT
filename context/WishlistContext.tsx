import { useAuth } from "@/context/AuthContext";
import { apiJson } from "@/services/apiClient";
import { BEHAVIOR_EVENT_TYPES, trackBehaviorEvent } from "@/services/behaviorTracking";
import { readDevice, writeDevice } from "@/utils/deviceStorage";
import { resolveApiMediaUrl } from "@/utils/media";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export interface WishlistProduct {
  id: string;
  image?: any;
  title: string;
  category?: string;
  /** What it cost when it was saved, so the list can say how it has moved. */
  price?: number;
  oldPrice?: number;
  rating?: number;
  reviews?: number;
}

type WishlistContextType = {
  wishlist: WishlistProduct[];
  isSyncingWishlist: boolean;
  /** The list could not be read, and none is on screen. */
  wishlistProblem: unknown;
  /** Both resolve to whether it was kept. A change that fails is put back. */
  addToWishlist: (product: WishlistProduct) => Promise<boolean>;
  removeFromWishlist: (id: string) => Promise<boolean>;
  refreshWishlist: () => Promise<void>;
};

type WishlistApiItem = {
  product_id: string;
  title: string;
  image_url: string | null;
  category: string | null;
  price: string | null;
  old_price: string | null;
  rating: string | null;
  reviews: string | null;
};

const WishlistContext = createContext<WishlistContextType | null>(null);

/** What a guest has saved. Signing in moves it to their account. */
const STORE_KEY = "odos-saved-items";

function numberFrom(value: string | null) {
  if (!value?.trim()) return undefined;
  const number = Number(value);
  return Number.isNaN(number) ? undefined : number;
}

const fromApi = (item: WishlistApiItem): WishlistProduct => ({
  id: item.product_id,
  image: item.image_url ? { uri: resolveApiMediaUrl(item.image_url) ?? item.image_url } : undefined,
  title: item.title,
  category: item.category || undefined,
  price: numberFrom(item.price),
  oldPrice: numberFrom(item.old_price),
  rating: numberFrom(item.rating),
  reviews: numberFrom(item.reviews),
});

const words = (value: unknown) => (value === undefined || value === null ? null : String(value));

const toApi = (product: WishlistProduct) => ({
  product_id: product.id,
  title: product.title,
  image_url: words(product.image?.uri),
  category: words(product.category),
  price: words(product.price),
  old_price: words(product.oldPrice),
  rating: words(product.rating),
  reviews: words(product.reviews),
});

/** Only what the list shows, however much the card passed in. */
const tidy = ({ id, image, title, category, price, oldPrice, rating, reviews }: WishlistProduct): WishlistProduct => ({
  id: String(id),
  image: image?.uri ? { uri: image.uri } : undefined,
  title,
  category,
  price,
  oldPrice,
  rating,
  reviews,
});

function readGuestList(): WishlistProduct[] {
  try {
    const saved: unknown = JSON.parse(readDevice(STORE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((item) => item?.id && item?.title) : [];
  } catch {
    return [];
  }
}

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  const { user, accessToken } = useAuth();
  const owner = user?.id ?? null;
  const [wishlist, setWishlist] = useState<WishlistProduct[]>(readGuestList);
  const [isSyncingWishlist, setIsSyncingWishlist] = useState(false);
  const [wishlistProblem, setProblem] = useState<unknown>(null);
  const listRef = useRef(wishlist);
  const run = useRef(0);

  const show = useCallback((list: WishlistProduct[]) => {
    listRef.current = list;
    setWishlist(list);
  }, []);

  const read = useCallback(async () => {
    if (!owner || !accessToken) return;
    const mine = ++run.current;
    setIsSyncingWishlist(true);
    setProblem(null);
    try {
      // A guest's list goes up first. What cannot be sent stays on the phone for next time.
      const waiting = readGuestList();
      if (waiting.length) {
        const sent = await Promise.allSettled(
          waiting.map((product) => apiJson("/wishlist", { accessToken, method: "POST", json: toApi(product) })),
        );
        const left = waiting.filter((_, index) => sent[index].status === "rejected");
        writeDevice(STORE_KEY, left.length ? JSON.stringify(left) : null);
      }
      const items = await apiJson<WishlistApiItem[]>("/wishlist", { accessToken });
      if (mine === run.current) show(items.map(fromApi));
    } catch (problem) {
      if (mine === run.current) setProblem(problem);
    } finally {
      if (mine === run.current) setIsSyncingWishlist(false);
    }
  }, [accessToken, owner, show]);

  useEffect(() => {
    run.current += 1;
    if (!owner) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- on logging out, the account's list gives way to the phone's
      show(readGuestList());
      setIsSyncingWishlist(false);
      setProblem(null);
      return;
    }
    void read();
  }, [owner, read, show]);

  /** Shows the change, then keeps it: on the phone for a guest, on ODOS for an account. */
  const change = useCallback(
    async (next: WishlistProduct[], send: () => Promise<unknown>, undo: (list: WishlistProduct[]) => WishlistProduct[]) => {
      show(next);
      if (!owner || !accessToken) {
        writeDevice(STORE_KEY, next.length ? JSON.stringify(next) : null);
        return true;
      }
      // A read already on its way would bring the old list back.
      run.current += 1;
      setIsSyncingWishlist(false);
      try {
        await send();
        return true;
      } catch {
        show(undo(listRef.current));
        return false;
      }
    },
    [accessToken, owner, show],
  );

  const addToWishlist = useCallback(
    async (given: WishlistProduct) => {
      const product = tidy(given);
      if (listRef.current.some((item) => item.id === product.id)) return true;
      const kept = await change(
        [product, ...listRef.current],
        () => apiJson("/wishlist", { accessToken: accessToken ?? undefined, method: "POST", json: toApi(product) }),
        (list) => list.filter((item) => item.id !== product.id),
      );
      if (kept) {
        trackBehaviorEvent({
          eventType: BEHAVIOR_EVENT_TYPES.ADD_TO_WISHLIST,
          productId: product.id,
          category: product.category ?? null,
          sourceScreen: "wishlist",
          metadata: { price: product.price },
        });
      }
      return kept;
    },
    [accessToken, change],
  );

  const removeFromWishlist = useCallback(
    async (givenId: string) => {
      const id = String(givenId);
      const at = listRef.current.findIndex((item) => item.id === id);
      if (at < 0) return true;
      const removed = listRef.current[at];
      const kept = await change(
        listRef.current.filter((item) => item.id !== id),
        () => apiJson(`/wishlist/${encodeURIComponent(id)}`, { accessToken: accessToken ?? undefined, method: "DELETE" }),
        (list) => (list.some((item) => item.id === id) ? list : [...list.slice(0, at), removed, ...list.slice(at)]),
      );
      if (kept) {
        trackBehaviorEvent({
          eventType: BEHAVIOR_EVENT_TYPES.REMOVE_FROM_WISHLIST,
          productId: id,
          category: removed.category ?? null,
          sourceScreen: "wishlist",
        });
      }
      return kept;
    },
    [accessToken, change],
  );

  const value = useMemo(
    () => ({
      wishlist,
      isSyncingWishlist,
      wishlistProblem: wishlist.length ? null : wishlistProblem,
      addToWishlist,
      removeFromWishlist,
      refreshWishlist: read,
    }),
    [addToWishlist, isSyncingWishlist, read, removeFromWishlist, wishlist, wishlistProblem],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside WishlistProvider");
  return context;
};
