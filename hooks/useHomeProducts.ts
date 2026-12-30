import { useCatalogProducts, type CatalogProductItem } from "@/hooks/useCatalog";
import { useDealsHub } from "@/hooks/useDealsHub";
import { useMemo } from "react";

const MOST = 60;

function once(products: readonly CatalogProductItem[]) {
  const seen = new Set<string>();
  return products.filter((product) => product.stock !== 0 && !seen.has(product.id) && seen.add(product.id));
}

/** The catalogue comes in the order of its names, which puts one shop's range in a row. This takes the next product from another shop where it can. */
function mixShops(products: CatalogProductItem[]) {
  const waiting = [...products];
  const mixed: CatalogProductItem[] = [];
  while (waiting.length) {
    const last = mixed[mixed.length - 1]?.storeId;
    const next = waiting.findIndex((product) => product.storeId !== last);
    mixed.push(...waiting.splice(Math.max(next, 0), 1));
  }
  return mixed;
}

/** The catalogue at the foot of Home, and everything in it that is reduced. */
export function useHomeProducts() {
  const { products: all, isLoading, problem } = useCatalogProducts({ limit: MOST });
  const { data: deals } = useDealsHub();
  const products = useMemo(() => mixShops(once(all)), [all]);
  const reduced = useMemo(() => once([...(deals?.dealProducts ?? []), ...all.filter((product) => (product.oldPrice ?? 0) > (product.price ?? 0))]), [all, deals]);
  return { products, reduced, isLoading: isLoading && !products.length, problem };
}
