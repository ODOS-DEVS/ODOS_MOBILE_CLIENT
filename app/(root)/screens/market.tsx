import MarketCard from "@/components/cards/MarketCard";
import { PageIntro } from "@/components/catalog/PageIntro";
import { EmptyState, ErrorState, ScreenHeader, Skeleton } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useMarketsWithCounts } from "@/hooks/useMarketsWithCounts";
import { PRODUCT_CARD_GAP_X, useResponsive } from "@/styles/responsive";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

export default function MarketsScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad, responsiveColumns: columns } = useResponsive();
  const { markets, isLoading, problem, refresh } = useMarketsWithCounts();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const card = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);
  // Markets with someone trading in them come first; the rest are still named.
  const sorted = useMemo(() => [...markets].sort((a, b) => Number(b.storeCount > 0) - Number(a.storeCount > 0)), [markets]);

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader />
      <FlatList
        key={columns}
        data={sorted}
        keyExtractor={(market) => market.id}
        numColumns={columns}
        columnWrapperStyle={[styles.row, { paddingHorizontal: pad }]}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <MarketCard market={item} width={card} />}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
        ListHeaderComponent={<PageIntro title="Markets" message="Pick a market and walk its stalls." inset={pad} />}
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading markets" style={[styles.waiting, { paddingHorizontal: pad }]}>
              {Array.from({ length: columns * 2 }, (_, index) => (
                <Skeleton key={index} width={card} height={card / 0.75} round={radius.xl} />
              ))}
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : (
            <EmptyState icon="store" title="No markets yet" message="They will appear here as vendors join from them." />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingBottom: 96 },
  row: { gap: PRODUCT_CARD_GAP_X, marginBottom: PRODUCT_CARD_GAP_X },
  waiting: { flexDirection: "row", flexWrap: "wrap", gap: PRODUCT_CARD_GAP_X },
});
