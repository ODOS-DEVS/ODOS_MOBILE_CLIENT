import { API_BASE_URL } from "@/constants/auth";
import { mapProduct, type CatalogProductItem, type ProductApiItem } from "@/hooks/useCatalog";
import { CACHE_STALE, CachedFetchError, fetchJsonCached } from "@/utils/fetchCache";
import { useCallback, useEffect, useMemo, useState } from "react";

/** `gone` when the shop has taken it down. */
export type LiveProduct = CatalogProductItem | "gone";

const AT_ONCE = 4;

/** Today's price and stock of products saved some time ago. One that cannot be read is left out. */
export function useLiveProducts(ids: string[]) {
  const key = ids.join("|");
  const [live, setLive] = useState<ReadonlyMap<string, LiveProduct>>(new Map());

  const read = useCallback(
    async (force: boolean, stopped: () => boolean) => {
      const waiting = key ? key.split("|") : [];
      const next = async (): Promise<void> => {
        const id = waiting.shift();
        if (!id || stopped()) return;
        let answer: LiveProduct | null = null;
        try {
          const url = `${API_BASE_URL}/catalog/products/${encodeURIComponent(id)}`;
          answer = mapProduct(await fetchJsonCached<ProductApiItem>(url, { force, staleTimeMs: CACHE_STALE.detail }));
        } catch (error) {
          if (error instanceof CachedFetchError && error.status === 404) answer = "gone";
        }
        if (answer && !stopped()) setLive((known) => new Map(known).set(id, answer));
        return next();
      };
      await Promise.all(Array.from({ length: AT_ONCE }, next));
    },
    [key],
  );

  useEffect(() => {
    let left = false;
    void read(false, () => left);
    return () => {
      left = true;
    };
  }, [read]);

  return { live, refresh: useMemo(() => () => read(true, () => false), [read]) };
}
