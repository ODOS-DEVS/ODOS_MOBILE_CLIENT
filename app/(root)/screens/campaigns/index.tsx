import { CampaignCard } from "@/components/campaign/CampaignCard";
import { EmptyState, ErrorState, ScreenHeader, Skeleton } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useMerchandisingCampaigns } from "@/hooks/useMerchandisingCampaigns";
import { useResponsive } from "@/styles/responsive";
import { router } from "expo-router";
import React, { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

export default function CampaignsScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad, isTablet } = useResponsive();
  const { campaigns, isLoading, problem, refresh } = useMerchandisingCampaigns();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const columns = isTablet ? 2 : 1;
  const card = Math.floor((width - pad * 2 - GAP * (columns - 1)) / columns);

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Campaigns" subtitle={campaigns.length ? `${campaigns.length} running now` : undefined} />
      <FlatList
        key={columns}
        data={campaigns}
        keyExtractor={(campaign) => campaign.id}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: GAP } : undefined}
        contentContainerStyle={[styles.list, { paddingHorizontal: pad }]}
        ItemSeparatorComponent={Space}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <CampaignCard campaign={item} width={card} sourceScreen="campaigns" />}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading campaigns" style={styles.waiting}>
              <Skeleton width={card} height={card * 0.7} round={radius.lg} />
              <Skeleton width={card} height={card * 0.7} round={radius.lg} />
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : (
            <EmptyState
              icon="calendar-range"
              title="Nothing on right now"
              message="Seasonal sales and shopping events will appear here when they go live."
              action={{ label: "See today’s deals", onPress: () => router.push("/(root)/screens/deals") }}
            />
          )
        }
      />
    </View>
  );
}

const GAP = 14;
const Space = () => <View style={styles.space} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingTop: 4, paddingBottom: 96 },
  space: { height: GAP },
  waiting: { gap: GAP },
});
