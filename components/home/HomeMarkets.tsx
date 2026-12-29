import MarketCard from "@/components/cards/MarketCard";
import { HomeSection, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { useMarketsWithCounts } from "@/hooks/useMarketsWithCounts";
import { MARKETS_SHOWN, pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";

export function HomeMarkets({ config, inset }: HomeSectionProps) {
  const { markets } = useMarketsWithCounts();
  const open = markets.filter((market) => market.storeCount > 0);
  if (!open.length) return null;
  const shown = pinned(open, config.featured, (market) => market.slug).slice(0, Math.min(config.limit ?? MARKETS_SHOWN, MARKETS_SHOWN));
  return (
    <HomeSection
      config={config}
      inset={inset}
      title="Shop by market"
      subtitle="The physical markets ODOS vendors trade in."
      actionLabel="All markets"
      onAction={() => router.push("/(root)/screens/market")}
    >
      <Shelf inset={inset}>
        {shown.map((market) => (
          <MarketCard key={market.id} market={market} width={164} />
        ))}
      </Shelf>
    </HomeSection>
  );
}
