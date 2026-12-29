import { useMarkets, useStores, type MarketItem } from "@/hooks/useCommerce";
import { useMemo } from "react";

export type CountedMarket = MarketItem & { storeCount: number };

/** Markets and how many shops trade in each. The API gives the shops their market, not the markets their shops. */
export function useMarketsWithCounts() {
  const { markets, isLoading, problem, refresh } = useMarkets();
  const { stores, isLoading: storesLoading, refresh: refreshStores } = useStores({});
  const counted = useMemo<CountedMarket[]>(() => {
    const counts = new Map<string, number>();
    for (const { marketSlug } of stores) if (marketSlug) counts.set(marketSlug, (counts.get(marketSlug) ?? 0) + 1);
    return markets.map((market) => ({ ...market, storeCount: counts.get(market.slug) ?? 0 }));
  }, [markets, stores]);
  return {
    markets: counted,
    isLoading: isLoading || (storesLoading && markets.length > 0),
    problem,
    refresh: async () => (await Promise.all([refresh(), refreshStores()])).every(Boolean),
  };
}
