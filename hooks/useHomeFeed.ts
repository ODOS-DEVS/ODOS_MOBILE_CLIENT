import { API_BASE_URL } from "@/constants/auth";
import { useAuth } from "@/context/AuthContext";
import { mapProduct, type CatalogProductItem, type ProductApiItem } from "@/hooks/useCatalog";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { useMemo } from "react";

export type FeedSection = {
  key: string;
  title: string;
  subtitle?: string;
  /** Set on a row about one category. */
  category?: string;
  products: CatalogProductItem[];
};

type FeedApi = {
  sections: Record<
    string,
    { title: string; subtitle?: string | null; category?: string | null; products?: ProductApiItem[] } | null
  >;
};

/** Most personal first. */
const ORDER = ["recommended", "trending", "recently_viewed", "wishlist", "category_spotlight"];
const NONE: FeedSection[] = [];

/** The rows ODOS picks for this shopper, or for anyone when signed out. */
export function useHomeFeed({ enabled = true }: { enabled?: boolean } = {}) {
  const { user, accessToken } = useAuth();
  // The part after the hash never leaves the phone. It keeps one person's rows out of another's.
  const { data, isLoading, problem, refresh } = useCachedQuery<FeedApi>(
    enabled && (!user || accessToken) ? `${API_BASE_URL}/home-feed/?full_products=true&limit_per_section=8#${user?.id ?? "guest"}` : null,
    { staleTimeMs: 2 * 60_000, accessToken },
  );
  const sections = useMemo(() => {
    if (!data) return NONE;
    return ORDER.flatMap((key): FeedSection[] => {
      const section = data.sections?.[key];
      const products = (section?.products ?? []).map(mapProduct).filter((product) => product.stock !== 0);
      if (!section || !products.length) return [];
      return [
        {
          key,
          title: section.title,
          subtitle: section.subtitle ?? undefined,
          category: section.category ?? undefined,
          products,
        },
      ];
    });
  }, [data]);
  return { sections, isLoading, problem, refresh };
}
