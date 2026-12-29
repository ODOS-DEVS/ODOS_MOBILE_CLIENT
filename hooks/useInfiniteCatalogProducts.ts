import type { ProductApiItem } from "@/hooks/useCatalog";
import { useProductPages } from "@/hooks/useProductPages";
import { buildCatalogProductsUrl, productsStaleTimeMs } from "@/utils/fetchCache";
import { useMemo } from "react";

export const CATALOG_PAGE_SIZE = 20;

export type InfiniteCatalogFilters = {
  audience?: string;
  category?: string;
  section?: string;
  placement?: string;
  flashEvent?: string;
  subcategory?: string;
  storeId?: string;
  maxAgeDays?: number;
};

/** The catalogue, filtered by the server and fetched as the list is scrolled. */
export function useInfiniteCatalogProducts({
  pageSize = CATALOG_PAGE_SIZE,
  enabled = true,
  everything = false,
  audience,
  category,
  section,
  placement,
  flashEvent,
  subcategory,
  storeId,
  maxAgeDays,
}: InfiniteCatalogFilters & { pageSize?: number; enabled?: boolean; everything?: boolean }) {
  const url = useMemo(
    () =>
      enabled
        ? (offset: number, limit: number) =>
            buildCatalogProductsUrl({
              audience,
              category,
              section,
              placement,
              flashEvent,
              subcategory,
              storeId,
              maxAgeDays,
              limit,
              offset,
            })
        : null,
    [audience, category, enabled, flashEvent, maxAgeDays, placement, section, storeId, subcategory],
  );

  return useProductPages<ProductApiItem[]>({
    url,
    pageSize,
    everything,
    staleTimeMs: productsStaleTimeMs({ section, placement }),
  });
}
