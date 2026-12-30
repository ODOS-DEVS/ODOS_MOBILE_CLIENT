import MarketCard from "@/components/cards/MarketCard";
import { HomeSection, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { useMarketsWithCounts } from "@/hooks/useMarketsWithCounts";
import { MARKETS_SHOWN, pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export function HomeMarkets({ config, inset }: HomeSectionProps) {
  const { markets } = useMarketsWithCounts();
  const open = markets.filter((market) => market.stores.length > 0);
  if (!open.length) return null;
  const shown = pinned(open, config.featured, (market) => market.slug).slice(0, Math.min(config.limit ?? MARKETS_SHOWN, MARKETS_SHOWN));
  return (
    <HomeSection
      config={config}
      inset={inset}
      title="Markets"
      onAction={() => router.push("/(root)/screens/market")}
    >
      <Shelf inset={inset}>
        {shown.map((market) => (
          <View key={market.id} style={styles.market}>
            <MarketCard market={market} width={252} />
          </View>
        ))}
      </Shelf>
    </HomeSection>
  );
}

const styles = StyleSheet.create({
  // Their photos sit close together, so the markets need more room between them.
  market: { marginRight: 12 },
});
