import { API_BASE_URL } from "@/constants/auth";
import { useAuth } from "@/context/AuthContext";
import { mapProduct, type CatalogProductItem, type ProductApiItem } from "@/hooks/useCatalog";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { useMemo } from "react";

export type RecommendationFeed = {
  title: string;
  subtitle?: string;
  personalized: boolean;
  products: CatalogProductItem[];
};

type RecommendationFeedApi = {
  title: string;
  subtitle?: string | null;
  personalized: boolean;
  products: ProductApiItem[];
};

function useFeed(path: string | null, title: string) {
  const { user, accessToken } = useAuth();
  // The hash stays on the phone, and keeps each person's answer apart.
  const { data, isLoading, problem, errorKind, refresh } = useCachedQuery<RecommendationFeedApi>(
    path && (!user || accessToken) ? `${API_BASE_URL}${path}#${user?.id ?? "guest"}` : null,
    { staleTimeMs: 2 * 60_000, accessToken },
  );
  const feed = useMemo<RecommendationFeed>(
    () => ({
      title: data?.title ?? title,
      subtitle: data?.subtitle ?? undefined,
      personalized: Boolean(data?.personalized),
      products: data?.products.map(mapProduct) ?? [],
    }),
    [data, title],
  );
  return {
    feed,
    products: feed.products,
    isLoading,
    error: problem ? "We couldn't load recommendations." : null,
    problem,
    errorKind,
    refresh,
  };
}

export function useForYouRecommendations({ limit = 12 }: { limit?: number } = {}) {
  return useFeed(`/recommendations/for-you?limit=${limit}`, "For you");
}

export function useSimilarProducts({ productId, limit = 8 }: { productId?: string; limit?: number }) {
  return useFeed(
    productId ? `/recommendations/similar/${encodeURIComponent(productId)}?limit=${limit}` : null,
    "More like this",
  );
}
