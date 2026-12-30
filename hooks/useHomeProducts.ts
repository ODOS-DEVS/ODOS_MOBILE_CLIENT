import { useCatalogProducts, type CatalogProductItem } from "@/hooks/useCatalog";
import { useDealsHub } from "@/hooks/useDealsHub";
import { useMemo } from "react";

const MOST = 60;

function once(products: readonly CatalogProductItem[]) {
  const seen = new Set<string>();
  return products.filter((product) => product.stock !== 0 && !seen.has(product.id) && seen.add(product.id));
}

/** The catalogue at the foot of Home, and everything in it that is reduced. */
export function useHomeProducts() {
  const { products: all, isLoading, problem } = useCatalogProducts({ limit: MOST });
  const { data: deals } = useDealsHub();
  const products = useMemo(() => once(all), [all]);
  const reduced = useMemo(() => once([...(deals?.dealProducts ?? []), ...all.filter((product) => (product.oldPrice ?? 0) > (product.price ?? 0))]), [all, deals]);
  return { products, reduced, isLoading: isLoading && !products.length, problem };
}
