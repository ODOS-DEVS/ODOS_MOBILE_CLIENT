import { API_BASE_URL } from "@/constants/auth";
import { mapProduct, type CatalogProductItem, type ProductApiItem } from "@/hooks/useCatalog";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { resolveApiMediaUrl } from "@/utils/media";
import { useMemo } from "react";

export type StoreSectionWithProducts = {
  id: string;
  title: string;
  slug: string;
  description?: string;
  coverUrl?: string;
  products: CatalogProductItem[];
};

type StoreSectionApi = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  cover_image_url?: string | null;
  products?: ProductApiItem[];
};

const NONE: StoreSectionWithProducts[] = [];
const NO_PRODUCTS: CatalogProductItem[] = [];

/**
 * The shelves a shop arranged for its own page. The server leaves out hidden and
 * empty ones. A shop page works without them, so a failure reads as none.
 *
 * `current` is the shop's ordinary product list, when the page has it. Shelves
 * come without flash sale prices, so what is in both is shown as it is there.
 */
export function useStoreSections(storeId: string | undefined, current: CatalogProductItem[] = NO_PRODUCTS) {
  const { data, isLoading, problem, refresh } = useCachedQuery<StoreSectionApi[]>(
    storeId ? `${API_BASE_URL}/catalog/stores/${encodeURIComponent(storeId)}/sections` : null,
    { staleTimeMs: 60_000 },
  );
  const sections = useMemo(() => {
    const known = new Map(current.map((product) => [product.id, product]));
    return (
      data?.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        description: item.description ?? undefined,
        coverUrl: resolveApiMediaUrl(item.cover_image_url),
        products: (item.products ?? []).map((product) => known.get(product.id) ?? mapProduct(product)),
      })) ?? NONE
    );
  }, [current, data]);
  return { sections, isLoading, problem, refresh };
}
