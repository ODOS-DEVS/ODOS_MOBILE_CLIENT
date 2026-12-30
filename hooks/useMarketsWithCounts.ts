import { useMarkets, useStores, type MarketItem, type StoreItem } from "@/hooks/useCommerce";
import { useMemo } from "react";

export type CountedMarket = MarketItem & { stores: StoreItem[] };

const NONE: StoreItem[] = [];

/**
 * Markets, each with the shops trading in it. The API gives the shops their
 * market, not the markets their shops, and leaves out shops with nothing on sale.
 */
export function useMarketsWithCounts() {
  const { markets, isLoading, problem, refresh } = useMarkets();
  const { stores, isLoading: storesLoading, refresh: refreshStores } = useStores({});
  const counted = useMemo<CountedMarket[]>(() => {
    const trading = new Map<string, StoreItem[]>();
    for (const store of stores) if (store.marketSlug) trading.set(store.marketSlug, [...(trading.get(store.marketSlug) ?? []), store]);
    return markets.map((market) => ({ ...market, stores: trading.get(market.slug) ?? NONE }));
  }, [markets, stores]);
  return {
    markets: counted,
    isLoading: isLoading || (storesLoading && markets.length > 0),
    problem,
    refresh: async () => (await Promise.all([refresh(), refreshStores()])).every(Boolean),
  };
}
