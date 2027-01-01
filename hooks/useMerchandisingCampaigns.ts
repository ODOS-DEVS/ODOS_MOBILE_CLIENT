import { API_BASE_URL } from "@/constants/auth";
import type { ProductApiItem } from "@/hooks/useCatalog";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { useProductPages } from "@/hooks/useProductPages";
import { resolveApiMediaUrl } from "@/utils/media";
import { useMemo } from "react";

export type MerchandisingCampaignItem = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  description?: string;
  bannerImageUrl?: string;
  thumbnailImageUrl?: string;
  iconKey?: string;
  themeColor?: string;
  isFeatured: boolean;
  startsAt?: string;
  endsAt?: string;
  displayPriority: number;
  productCount: number;
  secondsRemaining: number;
};

export type CampaignApiItem = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  banner_image_url?: string | null;
  thumbnail_image_url?: string | null;
  icon_key?: string | null;
  theme_color?: string | null;
  is_featured?: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
  display_priority?: number;
  product_count?: number;
  seconds_remaining?: number;
  products?: ProductApiItem[];
  has_more?: boolean;
};

export const mapCampaign = (item: CampaignApiItem): MerchandisingCampaignItem => ({
  id: item.id,
  slug: item.slug,
  title: item.title,
  subtitle: item.subtitle ?? undefined,
  description: item.description ?? undefined,
  bannerImageUrl: resolveApiMediaUrl(item.banner_image_url),
  thumbnailImageUrl: resolveApiMediaUrl(item.thumbnail_image_url),
  iconKey: item.icon_key ?? undefined,
  themeColor: item.theme_color ?? undefined,
  isFeatured: Boolean(item.is_featured),
  startsAt: item.starts_at ?? undefined,
  endsAt: item.ends_at ?? undefined,
  displayPriority: item.display_priority ?? 0,
  productCount: item.product_count ?? 0,
  secondsRemaining: item.seconds_remaining ?? 0,
});

const NONE: MerchandisingCampaignItem[] = [];

export function useMerchandisingCampaigns({ limit = 40, enabled = true }: { limit?: number; enabled?: boolean } = {}) {
  const { data, isLoading, problem, refresh } = useCachedQuery<CampaignApiItem[]>(
    enabled ? `${API_BASE_URL}/catalog/campaigns?featured=false&limit=${limit}` : null,
    { staleTimeMs: 2 * 60_000 },
  );
  const campaigns = useMemo(() => data?.map(mapCampaign) ?? NONE, [data]);
  return { campaigns, isLoading, problem, refresh };
}

const readCampaign = (payload: CampaignApiItem) => ({
  products: payload.products ?? [],
  hasMore: Boolean(payload.has_more),
});

/** One campaign and its products. The API sends both together, a page at a time. */
export function useMerchandisingCampaignDetail(slug: string, everything = false) {
  const url = useMemo(
    () =>
      slug.trim()
        ? (offset: number, limit: number) =>
            `${API_BASE_URL}/catalog/campaigns/${encodeURIComponent(slug.trim())}?limit=${limit}&offset=${offset}`
        : null,
    [slug],
  );
  const pages = useProductPages<CampaignApiItem>({ url, read: readCampaign, everything });
  const campaign = useMemo(() => (pages.first ? mapCampaign(pages.first) : null), [pages.first]);
  return { ...pages, campaign };
}
