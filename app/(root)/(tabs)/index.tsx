import { HomeCampaigns } from "@/components/home/HomeCampaigns";
import { HomeCategories } from "@/components/home/HomeCategories";
import { HomeDeals } from "@/components/home/HomeDeals";
import { HomeFeed } from "@/components/home/HomeFeed";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeMarkets } from "@/components/home/HomeMarkets";
import { HomeNewArrivals } from "@/components/home/HomeNewArrivals";
import { HomePromos } from "@/components/home/HomePromos";
import { HomeRecentlyViewed } from "@/components/home/HomeRecentlyViewed";
import { HomeServices } from "@/components/home/HomeServices";
import { HomeStores } from "@/components/home/HomeStores";
import { HomeHeader } from "@/components/HomeHeader";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { PendingPaymentBanner } from "@/components/payment/PendingPaymentBanner";
import SearchField from "@/components/search/SearchField";
import { Icon, Press } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useHomeLayout } from "@/hooks/useHomeLayout";
import { useHomeRefresh } from "@/hooks/useHomeRefresh";
import { useResponsive } from "@/styles/responsive";
import type { HomeSectionConfig } from "@/utils/homeLayout";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Row = { key: string; section?: HomeSectionConfig };

const TOP: Row[] = [{ key: "header" }, { key: "search" }];
/** The search box, which stays while the rest scrolls away. */
const STUCK = [1];
/** Explanations live under Help. Home is for shopping. */
const IN_HELP = new Set<string>(["how_it_works", "faq"]);

function Section({ config, inset, width }: { config: HomeSectionConfig; inset: number; width: number }) {
  const props = { config, inset };
  switch (config.key) {
    case "hero":
      return <HomeHero {...props} width={width} />;
    case "categories":
      return <HomeCategories {...props} />;
    case "deals":
      return <HomeDeals {...props} width={width} />;
    case "promo_banners":
      return <HomePromos {...props} width={width} />;
    case "stores":
      return <HomeStores {...props} />;
    case "campaigns":
      return <HomeCampaigns {...props} width={width} />;
    case "feed":
      return <HomeFeed {...props} width={width} />;
    case "recently_viewed":
      return <HomeRecentlyViewed {...props} />;
    case "new_arrivals":
      return <HomeNewArrivals {...props} />;
    case "services":
      return <HomeServices {...props} />;
    case "markets":
      return <HomeMarkets {...props} />;
    default:
      return null;
  }
}

export default function Home() {
  const { colors } = useTheme();
  const { showErrorToast } = useToast();
  const { width, horizontalPadding } = useResponsive();
  const bottom = useTabBarContentInsetFromContext();
  const { layout, refresh: refreshLayout } = useHomeLayout();
  const refreshSections = useHomeRefresh();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const rows = useMemo<Row[]>(
    () => [...TOP, ...layout.sections.filter((section) => section.enabled && !IN_HELP.has(section.key)).map((section) => ({ key: section.key, section }))],
    [layout],
  );

  const refresh = async () => {
    setIsRefreshing(true);
    const worked = await Promise.all([refreshLayout(), refreshSections()]);
    setIsRefreshing(false);
    if (!worked.every(Boolean)) showErrorToast("We couldn't refresh Home. Check your connection and try again.");
  };

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      if (item.key === "header") {
        return (
          <>
            <HomeHeader />
            <PendingPaymentBanner style={{ marginHorizontal: horizontalPadding }} />
          </>
        );
      }
      if (item.key === "search") {
        return (
          <View style={[styles.search, { backgroundColor: colors.background, paddingHorizontal: horizontalPadding }]}>
            <View style={styles.grow}>
              <SearchField embedded placeholder="What are you after?" onPress={() => router.push("/(root)/screens/search")} />
            </View>
            {/* The dot answers questions. */}
            <Press
              sink={0.9}
              onPress={() => router.push({ pathname: "/(root)/screens/assistant", params: { screen: "home" } })}
              accessibilityLabel="Ask ODOS"
              accessibilityHint="Opens the assistant"
              style={[styles.ask, { backgroundColor: colors.accent }]}
            >
              <Icon name="sparkles" size={24} strokeWidth={2.2} color={colors.accentForeground} />
            </Press>
          </View>
        );
      }
      return item.section ? <Section config={item.section} inset={horizontalPadding} width={width} /> : null;
    },
    [colors.background, horizontalPadding, width],
  );

  return (
    <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderItem}
        stickyHeaderIndices={STUCK}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottom + 40 }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} tintColor={colors.accent} colors={[colors.accent]} />}
        // The first screen, then a little ahead. What is far below neither draws nor asks for anything yet.
        initialNumToRender={4}
        maxToRenderPerBatch={2}
        windowSize={5}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  search: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 6, paddingBottom: 12 },
  grow: { flex: 1 },
  ask: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
});
