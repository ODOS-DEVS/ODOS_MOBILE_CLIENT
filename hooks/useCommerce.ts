import { API_BASE_URL } from "@/constants/auth";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { buildCatalogStoresUrl, CACHE_STALE } from "@/utils/fetchCache";
import { resolveApiMediaUrl } from "@/utils/media";
import { useMemo } from "react";

export type MarketItem = {
  id: string;
  slug: string;
  title: string;
  image: any;
};

export type StoreItem = {
  id: string;
  slug: string;
  title: string;
  status?: string;
  category?: string;
  audienceSlugs?: string[];
  marketId?: string;
  marketSlug?: string;
  imageKey?: string;
  imageUrl?: string;
  imageBannerKey?: string;
  imageBannerUrl?: string;
  /** The logo, or the banner when there is no logo. */
  image: any;
  /** The logo only. */
  logoImage?: { uri: string } | null;
  imageBanner?: any;
  rating?: number;
  address?: string;
  latitude?: number;
  longitude?: number;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  twitterUrl?: string;
  whatsappUrl?: string;
  websiteUrl?: string;
  phone?: string;
  email?: string;
  city?: string;
  region?: string;
  distanceKm?: string;
  travelMinutes?: string;
  description?: string;
  isOnVacation?: boolean;
  vacationMessage?: string;
  businessHours?: Record<string, { open?: string; close?: string; closed?: boolean }> | null;
  /**
   * "Free delivery" or "Free over GH₵X", computed server-side from this
   * shop's own delivery pricing. Undefined when the shop charges an ordinary
   * fee — a badge announcing that a shop charges money is worse than none.
   */
  deliveryBadge?: string;
  /** Standard delivery fee for this shop, after platform fallback. */
  deliveryFeeFrom?: number;
  /** ODOS has checked the shop's papers. `status` only says the shop is open for business. */
  verified?: boolean;
  /** Books services as well as selling products. */
  offersServices?: boolean;
  offerings?: string[];
};

type MarketApiItem = {
  id: string;
  slug: string;
  title: string;
  image_key: string;
  image_url?: string | null;
};

export type StoreApiItem = {
  id: string;
  slug: string;
  title: string;
  status: string;
  category: string | null;
  audience_slugs?: string[] | null;
  market_id?: string | null;
  market_slug: string | null;
  image_key: string;
  image_url?: string | null;
  image_banner_key: string | null;
  image_banner_url?: string | null;
  rating: number | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  instagram_url: string | null;
  facebook_url: string | null;
  tiktok_url: string | null;
  twitter_url: string | null;
  whatsapp_url: string | null;
  website_url: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  region: string | null;
  distance_km: string | null;
  travel_minutes: string | null;
  description: string | null;
  is_on_vacation?: boolean;
  vacation_message?: string | null;
  business_hours?: Record<string, { open?: string; close?: string; closed?: boolean }> | null;
  delivery_badge?: string | null;
  delivery_fee_from?: number | null;
  verification_status?: string | null;
  offerings?: string[] | null;
};

function mapMarket(item: MarketApiItem): MarketItem {
  const imageUrl = resolveApiMediaUrl(item.image_url);
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    image: imageUrl ? { uri: imageUrl } : null,
  };
}

export function mapStore(item: StoreApiItem): StoreItem {
  const primaryStoreImageUrl = item.image_url ?? item.image_banner_url ?? null;
  const resolvedPrimaryImageUrl = resolveApiMediaUrl(primaryStoreImageUrl);
  const resolvedBannerImageUrl = resolveApiMediaUrl(item.image_banner_url ?? item.image_url);
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    status: item.status,
    category: item.category ?? undefined,
    audienceSlugs: item.audience_slugs ?? undefined,
    marketId: item.market_id ?? undefined,
    marketSlug: item.market_slug ?? undefined,
    imageKey: item.image_key || item.image_banner_key || undefined,
    imageUrl: resolvedPrimaryImageUrl,
    imageBannerKey: item.image_banner_key ?? undefined,
    imageBannerUrl: resolvedBannerImageUrl,
    image: resolvedPrimaryImageUrl ? { uri: resolvedPrimaryImageUrl } : null,
    logoImage: item.image_url && resolvedPrimaryImageUrl ? { uri: resolvedPrimaryImageUrl } : null,
    imageBanner: resolvedBannerImageUrl ? { uri: resolvedBannerImageUrl } : null,
    rating: item.rating ?? undefined,
    address: item.address ?? undefined,
    latitude: item.latitude ?? undefined,
    longitude: item.longitude ?? undefined,
    instagramUrl: item.instagram_url ?? undefined,
    facebookUrl: item.facebook_url ?? undefined,
    tiktokUrl: item.tiktok_url ?? undefined,
    twitterUrl: item.twitter_url ?? undefined,
    whatsappUrl: item.whatsapp_url ?? undefined,
    websiteUrl: item.website_url ?? undefined,
    phone: item.phone ?? undefined,
    email: item.email ?? undefined,
    city: item.city ?? undefined,
    region: item.region ?? undefined,
    distanceKm: item.distance_km ?? undefined,
    travelMinutes: item.travel_minutes ?? undefined,
    description: item.description ?? undefined,
    isOnVacation: item.is_on_vacation ?? undefined,
    vacationMessage: item.vacation_message ?? undefined,
    businessHours: item.business_hours ?? undefined,
    deliveryBadge: item.delivery_badge ?? undefined,
    deliveryFeeFrom: item.delivery_fee_from ?? undefined,
    verified: item.verification_status === "verified",
    offersServices: Boolean(item.offerings?.includes("services")),
    offerings: item.offerings ?? undefined,
  };
}

const NO_MARKETS: MarketItem[] = [];
const NO_STORES: StoreItem[] = [];

export function useMarkets() {
  const { data, isLoading, problem, errorKind, refresh } = useCachedQuery<MarketApiItem[]>(
    `${API_BASE_URL}/catalog/markets`,
    { staleTimeMs: CACHE_STALE.markets, event: "catalog.market.changed" },
  );
  const markets = useMemo(() => data?.map(mapMarket) ?? NO_MARKETS, [data]);

  return {
    markets,
    isLoading,
    error: problem ? "We couldn't load markets right now." : null,
    problem,
    errorKind,
    refresh,
  };
}

export function useStores({
  marketSlug,
  audience,
  enabled = true,
}: {
  marketSlug?: string;
  audience?: string;
  enabled?: boolean;
}) {
  const { data, isLoading, problem, errorKind, refresh } = useCachedQuery<StoreApiItem[]>(
    enabled ? buildCatalogStoresUrl({ marketSlug, audience }) : null,
    { staleTimeMs: CACHE_STALE.stores, event: "catalog.store.changed" },
  );
  const stores = useMemo(() => data?.map(mapStore) ?? NO_STORES, [data]);

  return {
    stores,
    isLoading,
    error: problem ? "We couldn't load stores right now." : null,
    problem,
    errorKind,
    refresh,
  };
}

export function useStore({ storeId, fallback }: { storeId?: string; fallback?: StoreItem | null }) {
  const { data, isLoading, problem, errorKind, refresh } = useCachedQuery<StoreApiItem>(
    storeId ? `${API_BASE_URL}/catalog/stores/${encodeURIComponent(storeId)}` : null,
    {
      staleTimeMs: CACHE_STALE.detail,
      event: "catalog.store.changed",
      concerns: (payload) => (payload as { store_id?: string } | undefined)?.store_id === storeId,
    },
  );
  const store = useMemo(() => (data ? mapStore(data) : (fallback ?? null)), [data, fallback]);

  return {
    store,
    isLoading,
    error: problem ? "We couldn't load this store right now." : null,
    problem,
    errorKind,
    refresh,
  };
}
