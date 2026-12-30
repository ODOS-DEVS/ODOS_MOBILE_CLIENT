import { API_BASE_URL } from "@/constants/auth";
import { mapProduct, type CatalogProductItem, type ProductApiItem } from "@/hooks/useCatalog";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { resolveApiMediaUrl } from "@/utils/media";
import { normaliseQuery } from "@/utils/savedSearch";
import { useEffect, useMemo, useState } from "react";

/** One letter matches most of the catalogue. */
export const SHORTEST_QUERY = 2;
const PAUSE_MS = 220;
/** The most the server returns for one search. */
export const MOST_RESULTS = 100;
/** Under this many, the words may be misspelt. */
const FEW = 3;

export type Found = { id: string; slug: string; title: string; imageUrl?: string; detail?: string };

type SuggestApi = {
  query: string;
  products?: ProductApiItem[];
  services?: { id: string; slug: string; title: string; image_url?: string | null; provider_name?: string | null }[];
  stores?: { id: string; slug: string; title: string; image_url?: string | null; category?: string | null; city?: string | null }[];
  categories?: { id: string; slug: string; title: string; image_url?: string | null }[];
  resources?: { id: string; slug: string; title: string; summary?: string | null; cover_image_url?: string | null }[];
  did_you_mean?: string | null;
};

const suggestUrl = (query: string, more: string) => `${API_BASE_URL}/search/suggest?q=${encodeURIComponent(query)}${more}`;

const guide = (item: NonNullable<SuggestApi["resources"]>[number]): Found => ({
  id: item.id,
  slug: item.slug,
  title: item.title,
  imageUrl: resolveApiMediaUrl(item.cover_image_url),
  detail: item.summary ?? undefined,
});

const shopsIn = (data?: SuggestApi) =>
  (data?.stores ?? []).slice(0, 3).map((item): Found => ({
    id: item.id,
    slug: item.slug,
    title: item.title,
    imageUrl: resolveApiMediaUrl(item.image_url),
    detail: item.city ?? item.category ?? undefined,
  }));

const servicesIn = (data?: SuggestApi) =>
  (data?.services ?? []).slice(0, 3).map((item): Found => ({
    id: item.id,
    slug: item.slug,
    title: item.title,
    imageUrl: resolveApiMediaUrl(item.image_url),
    detail: item.provider_name ?? undefined,
  }));

/** What the typed words could mean, a moment after the typing stops. */
export function useSearchSuggestions(typed: string) {
  const wanted = normaliseQuery(typed);
  const [query, setQuery] = useState(wanted);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(wanted), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [wanted]);

  const asks = query.length >= SHORTEST_QUERY;
  const { data, isLoading, problem, refresh } = useCachedQuery<SuggestApi>(asks ? suggestUrl(query, "&limit=5") : null, { staleTimeMs: 60_000 });
  const found = useMemo(
    () => ({
      products: (data?.products ?? []).map(mapProduct),
      services: servicesIn(data),
      stores: shopsIn(data),
      categories: (data?.categories ?? []).slice(0, 3).map((item): Found => ({
        id: item.id,
        slug: item.slug,
        title: item.title,
        imageUrl: resolveApiMediaUrl(item.image_url),
      })),
      guides: (data?.resources ?? []).slice(0, 3).map(guide),
      didYouMean: data?.did_you_mean ?? null,
    }),
    [data],
  );
  return { ...found, query, isWaiting: isLoading || query !== wanted, problem, refresh };
}

type SearchApi = { results: { product: ProductApiItem }[]; total_count?: number };
const NONE: CatalogProductItem[] = [];

/** Every product the server matches, best first, not only the ones this phone has already loaded. */
export function useSearchResults(query: string) {
  const words = normaliseQuery(query);
  const { data, isLoading, problem, refresh } = useCachedQuery<SearchApi>(
    words ? `${API_BASE_URL}/catalog/search?q=${encodeURIComponent(words)}&limit=${MOST_RESULTS}` : null,
    { staleTimeMs: 60_000 },
  );
  const products = useMemo(() => data?.results.map(({ product }) => mapProduct(product)) ?? NONE, [data]);
  const around = useCachedQuery<SuggestApi>(words.length >= SHORTEST_QUERY ? suggestUrl(words, "&include=resources,stores,services&limit=3") : null, {
    staleTimeMs: 5 * 60_000,
  }).data;
  const guides = useMemo(() => (around?.resources ?? []).map(guide), [around]);
  const shops = useMemo(() => shopsIn(around), [around]);
  const services = useMemo(() => servicesIn(around), [around]);
  return {
    products,
    isLoading: Boolean(words) && isLoading,
    problem,
    refresh,
    /** The server found more than it sends at once. */
    isCut: products.length >= MOST_RESULTS,
    guides,
    /** Shops and services that answer to the same words. */
    shops,
    services,
    didYouMean: data && products.length < FEW ? (around?.did_you_mean ?? null) : null,
  };
}
