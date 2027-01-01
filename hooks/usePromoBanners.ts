import { API_BASE_URL } from "@/constants/auth";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { resolveApiMediaUrl } from "@/utils/media";
import { useMemo } from "react";

export type PromoBannerItem = {
  id: string;
  title: string;
  subtitle?: string | null;
  ctaLabel: string;
  ctaLink?: string | null;
  imageUrl?: string | null;
  /** The colour behind the words: any hex an administrator chose. */
  accent?: string | null;
  sortOrder: number;
  campaignTag?: string | null;
  linkType?: string | null;
  placement?: string | null;
};

export type PromoBannerApiItem = {
  id: string;
  title: string;
  subtitle?: string | null;
  cta_label?: string | null;
  cta_link?: string | null;
  image_url?: string | null;
  accent?: string | null;
  sort_order?: number;
  campaign_tag?: string | null;
  link_type?: string | null;
  placement?: string | null;
};

export const mapPromoBanner = (item: PromoBannerApiItem): PromoBannerItem => ({
  id: item.id,
  title: item.title,
  subtitle: item.subtitle,
  ctaLabel: item.cta_label?.trim() || "See the offer",
  ctaLink: item.cta_link,
  imageUrl: resolveApiMediaUrl(item.image_url),
  accent: item.accent,
  sortOrder: item.sort_order ?? 0,
  campaignTag: item.campaign_tag,
  linkType: item.link_type,
  placement: item.placement,
});

const NONE: PromoBannerItem[] = [];

export function usePromoBanners(placement = "home", enabled = true) {
  const { data, isLoading, problem, refresh } = useCachedQuery<PromoBannerApiItem[]>(
    enabled ? `${API_BASE_URL}/catalog/promo-banners?placement=${encodeURIComponent(placement)}` : null,
    { staleTimeMs: 2 * 60_000 },
  );
  const banners = useMemo(() => data?.map(mapPromoBanner) ?? NONE, [data]);
  return { banners, isLoading, problem, refresh };
}
