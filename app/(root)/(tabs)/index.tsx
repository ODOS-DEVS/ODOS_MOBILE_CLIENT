import { ProductTile } from "@/components/cards/ProductTile";
import { HomeCategories } from "@/components/home/HomeCategories";
import { HomeDeals } from "@/components/home/HomeDeals";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeLinks } from "@/components/home/HomeLinks";
import { HomeMarkets } from "@/components/home/HomeMarkets";
import { HomeRecentlyViewed } from "@/components/home/HomeRecentlyViewed";
import { HomeServices } from "@/components/home/HomeServices";
import { HomeStores } from "@/components/home/HomeStores";
import { HomeTabs } from "@/components/home/HomeTabs";
import { HomeHeader } from "@/components/HomeHeader";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { PendingPaymentBanner } from "@/components/payment/PendingPaymentBanner";
import SearchField from "@/components/search/SearchField";
import { Button, CardSkeleton, IconButton, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useHomeLayout } from "@/hooks/useHomeLayout";
import { HOME_TABS, useHomeProducts, type HomeTab } from "@/hooks/useHomeProducts";
import { useHomeRefresh } from "@/hooks/useHomeRefresh";
import { PRODUCT_CARD_GAP_X, PRODUCT_CARD_GAP_Y, useResponsive } from "@/styles/responsive";
import type { HomeSectionConfig } from "@/utils/homeLayout";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Row =
  | { key: string; kind: "header" | "search" | "links" | "tabs" | "waiting" | "none" | "end" }
  | { key: string; kind: "section"; section: HomeSectionConfig }
  | { key: string; kind: "products"; products: CatalogProductItem[] };

/** The search box, which stays while the rest scrolls away. */
const STUCK = [1];
/** All three are banners, so they share one row, where the first of them was put. */
const BANNERS = new Set<string>(["hero", "promo_banners", "campaigns"]);
/** The tabs at the foot of Home, each switched on by its own section in the admin's layout. */
const TAB_FOR: Record<HomeTab, string> = { you: "feed", new: "new_arrivals", sale: "deals" };

function Section({ config, inset, width, on }: { config: HomeSectionConfig; inset: number; width: number; on: Set<string> }) {
  const props = { config, inset };
  switch (config.key) {
    case "hero":
    case "promo_banners":
    case "campaigns":
      return <HomeHero {...props} width={width} campaigns={on.has("hero") || on.has("campaigns")} banners={on.has("promo_banners")} />;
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
  const [chosen, setChosen] = useState<HomeTab>("you");

  const enabled = useMemo(() => layout.sections.filter((section) => section.enabled), [layout]);
  const on = useMemo(() => new Set<string>(enabled.map((section) => section.key)), [enabled]);
  const tabs = useMemo(() => HOME_TABS.filter(({ key }) => on.has(TAB_FOR[key])), [on]);
  const tab = tabs.some(({ key }) => key === chosen) ? chosen : tabs[0]?.key;
  const { products, isLoading } = useHomeProducts(tab ?? "you");
  const tile = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);

  const rows = useMemo<Row[]>(() => {
    const top = enabled.filter((section, index) => !BANNERS.has(section.key) || enabled.findIndex(({ key }) => BANNERS.has(key)) === index);
    const list: Row[] = [
      { key: "header", kind: "header" },
      { key: "search", kind: "search" },
      { key: "links", kind: "links" },
      ...top.map((section) => ({ key: section.key, kind: "section" as const, section })),
    ];
    if (!tab) return list;
    list.push({ key: "tabs", kind: "tabs" });
    if (!products.length) return [...list, isLoading ? { key: "waiting", kind: "waiting" } : { key: "none", kind: "none" }];
    for (let at = 0; at < products.length; at += columns) {
      list.push({ key: `${tab}-${products[at].id}`, kind: "products", products: products.slice(at, at + columns) });
    }
    list.push({ key: "end", kind: "end" });
    return list;
  }, [columns, enabled, isLoading, products, tab]);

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
        case "tabs":
          return tab ? <HomeTabs tabs={tabs} value={tab} onChange={setChosen} inset={pad} /> : null;
        case "waiting":
          return (
            <View accessibilityLabel="Loading products" style={[styles.products, styles.waiting, { paddingHorizontal: pad }]}>
              {Array.from({ length: columns * 2 }, (_, index) => (
                <CardSkeleton key={index} width={tile} />
              ))}
            </View>
          );
        case "none":
          return (
            <Txt color="muted" align="center" style={styles.none}>
              {tab === "sale" ? "Nothing is reduced right now." : "Nothing here yet. Check back soon."}
            </Txt>
          );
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
                  onPress={() => openProductDetail(product, { sourceScreen: `home_${tab}`, storeId: product.storeId })}
                />
              ))}
            </View>
          );
      }
    },
    [colors.background, columns, on, pad, tab, tabs, tile, width],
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
  none: { paddingVertical: 40, paddingHorizontal: 32 },
});
