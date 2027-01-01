import type { ProductApiItem } from "@/hooks/useCatalog";
import { useProductPages } from "@/hooks/useProductPages";
import { buildDealProductsUrl } from "@/utils/fetchCache";
import { useMemo } from "react";

/** Everything on offer, past the few the deals page shows. */
export function useDealProducts({
  minDiscountPercent,
  campaignTag,
  everything,
}: {
  minDiscountPercent?: number;
  campaignTag?: string;
  everything?: boolean;
}) {
  const url = useMemo(
    () => (offset: number, limit: number) => buildDealProductsUrl({ minDiscountPercent, campaignTag, limit, offset }),
    [campaignTag, minDiscountPercent],
  );
  return useProductPages<ProductApiItem[]>({ url, everything });
}
