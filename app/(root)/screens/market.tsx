import MarketCard, { QuietMarket } from "@/components/cards/MarketCard";
import { EmptyState, ErrorState, ListRow, RowGroup, ScreenHeader, SectionHeader, Skeleton } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useMarketsWithCounts } from "@/hooks/useMarketsWithCounts";
import { useResponsive } from "@/styles/responsive";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

const GAP = 12;

/** Every market: the ones people sell in by what is on sale there, then the ones still waiting for a shop. */
export default function MarketsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { width, horizontalPadding: pad, isTablet } = useResponsive();
  const { markets, isLoading, problem, refresh } = useMarketsWithCounts();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const room = width - pad * 2;
  const across = (columns: number) => Math.floor((room - GAP * (columns - 1)) / columns);
  // The busiest first.
  const trading = useMemo(() => markets.filter(({ stores }) => stores.length).sort((a, b) => b.stores.length - a.stores.length), [markets]);
  const quiet = useMemo(() => markets.filter(({ stores }) => !stores.length), [markets]);

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Markets" subtitle="Shop your favourite markets from home" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.page, { paddingHorizontal: pad }]}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
      >
        {!markets.length || isLoading ? (
          isLoading ? (
            <View accessibilityLabel="Loading markets" style={styles.grid}>
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} height={140} round={radius.lg} />
              ))}
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : (
            <EmptyState icon="store" title="No markets yet" message="They will appear here as shops join from them." />
          )
        ) : (
          <>
            {trading.length ? (
              <View style={[styles.grid, styles.trading]}>
                {trading.map((market) => (
                  <MarketCard key={market.id} market={market} width={across(isTablet ? 2 : 1)} />
                ))}
              </View>
            ) : null}
            {quiet.length ? (
              <View>
                <SectionHeader title={trading.length ? "More markets" : "Our markets"} description="Nothing on sale here yet." />
                <View style={styles.grid}>
                  {quiet.map((market) => (
                    <QuietMarket key={market.id} market={market} width={across(isTablet ? 3 : 2)} />
                  ))}
                </View>
              </View>
            ) : null}
            {user?.vendorStatus === "approved" ? null : (
              <RowGroup>
                <ListRow
                  icon="store"
                  title="Do you sell in a market?"
                  description="Open your shop on ODOS"
                  onPress={() => router.push(user?.vendorStatus ? "/vendor/application-status" : "/vendor/apply")}
                />
              </RowGroup>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { gap: 26, paddingTop: 4, paddingBottom: 96 },
  trading: { rowGap: 28 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
});
