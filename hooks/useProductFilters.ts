import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useStores } from "@/hooks/useCommerce";
import { filterProducts, type ProductFilters } from "@/utils/productFilters";
import { useMemo } from "react";

/** The shops a filter needs: their names, and which deliver for nothing. */
export function useFilterStores() {
  const { stores } = useStores({});
  return useMemo(
    () => ({
      stores,
      freeStores: new Set(stores.filter((store) => store.deliveryFeeFrom === 0 || store.deliveryBadge === "Free delivery").map((store) => store.id)),
      idFor: (slugOrId: string) => stores.find((store) => store.slug === slugOrId || store.id === slugOrId)?.id ?? slugOrId,
      slugFor: (id: string) => stores.find((store) => store.id === id)?.slug ?? id,
    }),
    [stores],
  );
}

export function useFilteredProducts(products: CatalogProductItem[], filters: ProductFilters, freeStores: ReadonlySet<string>) {
  return useMemo(() => filterProducts(products, filters, freeStores), [filters, freeStores, products]);
}

/** "24 products", or "More than 20 products" while only some have been fetched. */
export function countWords(count: number, more = false) {
  if (more && count > 0) return `More than ${count} products`;
  if (!count) return "Nothing yet";
  return `${count} ${count === 1 ? "product" : "products"}`;
}

export const showWords = (count: number, more = false) => (more ? "Show products" : count ? `Show ${countWords(count)}` : "Nothing matches yet");
