import MarketCard from "@/components/cards/MarketCard";
import { EmptyState, ErrorState, ScreenHeader, Skeleton } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useMarketsWithCounts } from "@/hooks/useMarketsWithCounts";
import { useResponsive } from "@/styles/responsive";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

/** Every market, one to a line, or two on a tablet. */
export default function MarketsScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad, isTablet } = useResponsive();
  const { markets, isLoading, problem, refresh } = useMarketsWithCounts();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const columns = isTablet ? 2 : 1;
  const card = Math.floor((width - pad * 2 - GAP * (columns - 1)) / columns);
  // Markets with someone trading in them come first; the rest are still named.
  const sorted = useMemo(() => [...markets].sort((a, b) => Number(b.storeCount > 0) - Number(a.storeCount > 0)), [markets]);

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Markets" subtitle={markets.length ? `${markets.length} ${markets.length === 1 ? "market" : "markets"}` : undefined} />
      <FlatList
        key={columns}
        data={sorted}
        keyExtractor={(market) => market.id}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: GAP } : undefined}
        contentContainerStyle={[styles.list, { paddingHorizontal: pad }]}
        ItemSeparatorComponent={Space}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <MarketCard market={item} width={card} />}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading markets" style={styles.waiting}>
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} height={90} round={radius.lg} />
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

const GAP = 12;
const Space = () => <View style={styles.space} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingTop: 4, paddingBottom: 96 },
  space: { height: GAP },
  waiting: { gap: GAP },
});
