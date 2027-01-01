import { API_BASE_URL } from "@/constants/auth";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { resolveApiMediaUrl } from "@/utils/media";
import { useMemo } from "react";

export type FlashSaleEventItem = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  startsAt?: string | null;
  endsAt: string;
  sortOrder: number;
  productCount: number;
  secondsRemaining: number;
};

export type FlashSaleEventApiItem = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  image_url?: string | null;
  starts_at?: string | null;
  ends_at: string;
  sort_order?: number;
  product_count?: number;
  seconds_remaining?: number;
};

export const mapFlashSaleEvent = (item: FlashSaleEventApiItem): FlashSaleEventItem => ({
  id: item.id,
  slug: item.slug,
  title: item.title,
  subtitle: item.subtitle ?? undefined,
  imageUrl: resolveApiMediaUrl(item.image_url),
  startsAt: item.starts_at ?? undefined,
  endsAt: item.ends_at,
  sortOrder: item.sort_order ?? 0,
  productCount: item.product_count ?? 0,
  secondsRemaining: item.seconds_remaining ?? 0,
});

const NONE: FlashSaleEventItem[] = [];

function useEvents(which: "active" | "upcoming", staleTimeMs: number) {
  const { data, isLoading, problem, refresh } = useCachedQuery<FlashSaleEventApiItem[]>(
    `${API_BASE_URL}/catalog/flash-sale-events/${which}`,
    { staleTimeMs },
  );
  const events = useMemo(() => data?.map(mapFlashSaleEvent) ?? NONE, [data]);
  return { events, isLoading, problem, refresh };
}

/** Sales running now. */
export function useFlashSaleEvents() {
  const { events, isLoading, problem, refresh } = useEvents("active", 30_000);
  return {
    events,
    primaryEvent: events[0] ?? null,
    isLoading,
    error: problem ? "We couldn't load flash sales right now." : null,
    problem,
    refresh,
  };
}

/** Sales with a date that has not come yet, soonest first. */
export function useUpcomingFlashSaleEvents() {
  return useEvents("upcoming", 60_000);
}
