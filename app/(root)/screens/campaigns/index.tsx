import { CampaignCard } from "@/components/campaign/CampaignCard";
import { PageIntro } from "@/components/catalog/PageIntro";
import { CardSkeleton, EmptyState, ErrorState, ScreenHeader } from "@/components/ui";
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
      <ScreenHeader />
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
        ListHeaderComponent={<PageIntro title="Campaigns" message="Shopping events running on ODOS right now." inset={0} />}
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading campaigns" style={styles.waiting}>
              <CardSkeleton width={card} ratio={16 / 9} />
              <CardSkeleton width={card} ratio={16 / 9} />
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : (
            <EmptyState
              icon="calendar-range"
              title="No campaigns running"
              message="Seasonal sales and shopping events will appear here when they go live."
              action={{ label: "See today’s deals", onPress: () => router.push("/(root)/screens/deals") }}
            />
          )
        }
      />
    </View>
  );
}

const GAP = 16;
const Space = () => <View style={styles.space} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingBottom: 96 },
  space: { height: 32 },
  waiting: { gap: 32 },
});
