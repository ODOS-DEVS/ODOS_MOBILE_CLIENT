import { ProductTile } from "@/components/cards/ProductTile";
import { HomeCampaigns } from "@/components/home/HomeCampaigns";
import { HomeCategories } from "@/components/home/HomeCategories";
import { HomeDeals } from "@/components/home/HomeDeals";
import { HomeFeed } from "@/components/home/HomeFeed";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeLinks } from "@/components/home/HomeLinks";
import { HomeMarkets } from "@/components/home/HomeMarkets";
import { HomeNewArrivals } from "@/components/home/HomeNewArrivals";
import { HomeRecentlyViewed } from "@/components/home/HomeRecentlyViewed";
import { HomeServices } from "@/components/home/HomeServices";
import { HomeStores } from "@/components/home/HomeStores";
import { HomeHeader } from "@/components/HomeHeader";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { PendingPaymentBanner } from "@/components/payment/PendingPaymentBanner";
import SearchField from "@/components/search/SearchField";
import { Button, CardSkeleton, ErrorState, IconButton, SectionHeader } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useHomeLayout } from "@/hooks/useHomeLayout";
import { useHomeProducts } from "@/hooks/useHomeProducts";
import { useHomeRefresh } from "@/hooks/useHomeRefresh";
import { PRODUCT_CARD_GAP_X, PRODUCT_CARD_GAP_Y, useResponsive } from "@/styles/responsive";
import type { HomeSectionConfig, SectionKey } from "@/utils/homeLayout";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Row =
  | { key: string; kind: "header" | "search" | "links" | "more" | "waiting" | "failed" | "end" }
  | { key: string; kind: "section"; section: HomeSectionConfig }
  | { key: string; kind: "products"; products: CatalogProductItem[] };

/** The search box, which stays while the rest scrolls away. */
const STUCK = [1];
/** Banners share one row, where the first of the two was put. */
const BANNERS = new Set<string>(["hero", "promo_banners"]);
/** The order on a phone, until an administrator publishes one of their own. Then theirs is used here and on the website. */
const ORDER: SectionKey[] = ["hero", "promo_banners", "deals", "categories", "feed", "stores", "markets", "services", "campaigns", "new_arrivals", "recently_viewed"];

function Section({ config, inset, width, on }: { config: HomeSectionConfig; inset: number; width: number; on: Set<string> }) {
  const props = { config, inset };
  switch (config.key) {
    case "hero":
    case "promo_banners":
      return <HomeHero {...props} width={width} campaigns={on.has("hero")} banners={on.has("promo_banners")} />;
    case "campaigns":
      return <HomeCampaigns {...props} width={width} afterHero={on.has("hero")} />;
    case "feed":
      return <HomeFeed {...props} width={width} />;
    case "new_arrivals":
      return <HomeNewArrivals {...props} />;
    case "categories":
      return <HomeCategories {...props} />;
    case "deals":
      return <HomeDeals {...props} />;
    case "stores":
      return <HomeStores {...props} />;
    case "recently_viewed":
      return <HomeRecentlyViewed {...props} />;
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
  const { width, horizontalPadding: pad, responsiveColumns: columns } = useResponsive();
  const bottom = useTabBarContentInsetFromContext();
  const { layout, refresh: refreshLayout } = useHomeLayout();
  const refreshSections = useHomeRefresh();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const enabled = useMemo(() => {
    const sections = layout.sections.filter((section) => section.enabled);
    if (!layout.isDefault) return sections;
    return ORDER.flatMap((key) => sections.filter((section) => section.key === key));
  }, [layout]);
  const on = useMemo(() => new Set<string>(enabled.map((section) => section.key)), [enabled]);
  const { products, isLoading, problem } = useHomeProducts();
  const tile = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);

  const rows = useMemo<Row[]>(() => {
    const top = enabled.filter((section, index) => !BANNERS.has(section.key) || enabled.findIndex(({ key }) => BANNERS.has(key)) === index);
    const list: Row[] = [
      { key: "header", kind: "header" },
      { key: "search", kind: "search" },
      { key: "links", kind: "links" },
      // Sections that failed leave no gap, so without this a phone with no signal shows an empty page.
      ...(problem ? [{ key: "failed", kind: "failed" as const }] : []),
      ...top.map((section) => ({ key: section.key, kind: "section" as const, section })),
    ];
    if (!products.length) return isLoading ? [...list, { key: "more", kind: "more" }, { key: "waiting", kind: "waiting" }] : list;
    list.push({ key: "more", kind: "more" });
    for (let at = 0; at < products.length; at += columns) {
      list.push({ key: products[at].id, kind: "products", products: products.slice(at, at + columns) });
    }
    list.push({ key: "end", kind: "end" });
    return list;
  }, [columns, enabled, isLoading, problem, products]);

  const refresh = async () => {
    setIsRefreshing(true);
    const worked = await Promise.all([refreshLayout(), refreshSections()]);
    setIsRefreshing(false);
    if (!worked.every(Boolean)) showErrorToast("We couldn't refresh Home. Check your connection and try again.");
  };

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      switch (item.kind) {
        case "header":
          return (
            <>
              <HomeHeader />
              <PendingPaymentBanner style={{ marginHorizontal: pad }} />
            </>
          );
        case "search":
          return (
            <View style={[styles.search, { backgroundColor: colors.background, paddingHorizontal: pad }]}>
              <SearchField embedded placeholder="Search products and shops" onPress={() => router.push("/(root)/screens/search")} />
              <IconButton
                icon="sparkles"
                size={36}
                iconSize={19}
                label="Ask ODOS"
                onPress={() => router.push({ pathname: "/(root)/screens/assistant", params: { screen: "home" } })}
                style={[styles.ask, { right: pad + 5 }]}
              />
            </View>
          );
        case "links":
          return <HomeLinks inset={pad} />;
        case "section":
          return <Section config={item.section} inset={pad} width={width} on={on} />;
        case "more":
          return (
            <View style={[styles.more, { paddingHorizontal: pad }]}>
              <SectionHeader title="More to explore" />
            </View>
          );
        case "waiting":
          return (
            <View accessibilityLabel="Loading products" style={[styles.products, styles.waiting, { paddingHorizontal: pad }]}>
              {Array.from({ length: columns * 2 }, (_, index) => (
                <CardSkeleton key={index} width={tile} />
              ))}
            </View>
          );
        case "failed":
          return <ErrorState compact error={problem} onRetry={() => void refreshSections()} />;
        case "end":
          return (
            <View style={{ paddingHorizontal: pad }}>
              <Button full variant="outline" label="See all products" onPress={() => router.push("/(root)/screens/products")} />
            </View>
          );
        case "products":
          return (
            <View style={[styles.products, { paddingHorizontal: pad }]}>
              {item.products.map((product) => (
                <ProductTile
                  key={product.id}
                  product={product}
                  width={tile}
                  onPress={() => openProductDetail(product, { sourceScreen: "home_more", storeId: product.storeId })}
                />
              ))}
            </View>
          );
      }
    },
    [colors.background, columns, on, pad, problem, refreshSections, tile, width],
  );

  return (
    <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderItem}
        stickyHeaderIndices={STUCK}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottom + 24 }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} tintColor={colors.accent} colors={[colors.accent]} />}
        // The first screen, then a little ahead. What is far below neither draws nor asks for anything yet.
        initialNumToRender={6}
        maxToRenderPerBatch={4}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  search: { justifyContent: "center", paddingTop: 2, paddingBottom: 10 },
  // Inside the field's right end, though a target of its own.
  ask: { position: "absolute", top: 7 },
  products: { flexDirection: "row", gap: PRODUCT_CARD_GAP_X, marginBottom: PRODUCT_CARD_GAP_Y },
  waiting: { flexWrap: "wrap" },
  more: { marginTop: 28 },
});
