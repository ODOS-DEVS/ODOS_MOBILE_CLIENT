import { CampaignCard } from "@/components/campaign/CampaignCard";
import { PageIntro } from "@/components/catalog/PageIntro";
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
        ListHeaderComponent={<PageIntro title="On now" message="Shopping events across ODOS." inset={0} />}
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading campaigns" style={styles.waiting}>
              <Skeleton width={card} height={card * 0.95} round={radius.xl} />
              <Skeleton width={card} height={card * 0.95} round={radius.xl} />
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

const GAP = 16;
const Space = () => <View style={styles.space} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingBottom: 96 },
  space: { height: 16 },
  waiting: { gap: 16 },
});
