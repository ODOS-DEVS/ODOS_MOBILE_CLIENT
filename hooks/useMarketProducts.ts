import { mapProduct, type CatalogProductItem, type ProductApiItem } from "@/hooks/useCatalog";
import type { StoreItem } from "@/hooks/useCommerce";
import { buildCatalogProductsUrl, fetchJsonCached, productsStaleTimeMs } from "@/utils/fetchCache";
import { useCallback, useEffect, useRef, useState } from "react";

/** The most shops asked at once. The rest are a tap away. */
const SHOPS = 12;

/** Enough from each shop to fill its row. */
export const MARKET_TASTE = 20;

/** One from each shop in turn, so no shop buries the others. */
function deal(shops: CatalogProductItem[][]) {
  const longest = Math.max(0, ...shops.map((products) => products.length));
  return Array.from({ length: longest }, (_, row) => shops.flatMap((products) => products[row] ?? [])).flat();
}

type Held = { key: string | null; products: CatalogProductItem[]; isPartial: boolean; problem: unknown };

/** What a market's shops sell, mixed. The server lists products by shop, not by market. */
export function useMarketProducts(stores: StoreItem[], { perShop, enabled }: { perShop: number; enabled: boolean }) {
  const ids = stores.slice(0, SHOPS).map(({ id }) => id).join(" ");
  const key = enabled && ids ? `${ids} ${perShop}` : null;
  const [held, setHeld] = useState<Held>({ key: null, products: [], isPartial: false, problem: null });
  const turn = useRef(0);

  const load = useCallback(
    async (force: boolean) => {
      if (!key) return;
      const mine = ++turn.current;
      const answers = await Promise.allSettled(
        ids.split(" ").map((storeId) =>
          fetchJsonCached<ProductApiItem[]>(buildCatalogProductsUrl({ storeId, limit: perShop }), { force, staleTimeMs: productsStaleTimeMs({}) }),
        ),
      );
      if (mine !== turn.current) return;
      const lists = answers.flatMap((answer) => (answer.status === "fulfilled" ? [answer.value] : []));
      const failed = answers.find((answer) => answer.status === "rejected");
      setHeld({
        key,
        products: deal(lists.map((list) => list.map(mapProduct))),
        isPartial: lists.some((list) => list.length >= perShop) || stores.length > SHOPS,
        // One shop that can't be read doesn't empty the market.
        problem: lists.length === 0 ? (failed?.reason ?? null) : null,
      });
    },
    [ids, key, perShop, stores.length],
  );

  useEffect(() => {
    void load(false);
    return () => {
      turn.current += 1;
    };
  }, [load]);

  return { ...held, isLoading: key !== null && held.key !== key, refresh: useCallback(() => load(true), [load]) };
}
