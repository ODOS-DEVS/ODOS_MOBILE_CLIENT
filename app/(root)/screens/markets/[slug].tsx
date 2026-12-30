import { marketWords } from "@/components/cards/MarketCard";
import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import { MarketCart } from "@/components/market/MarketCart";
import { MarketStall, StallName } from "@/components/market/MarketStall";
import SearchField from "@/components/search/SearchField";
import { Chip, ChipRow, EmptyState, ErrorState, ScreenHeader, Skeleton } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { MARKET_TASTE, useMarketProducts } from "@/hooks/useMarketProducts";
import { useMarketsWithCounts } from "@/hooks/useMarketsWithCounts";
import { showWords, useFilteredProducts } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { goBackOr } from "@/utils/navigation";
import { activeCount, needsEverything, type ProductFilters } from "@/utils/productFilters";
import { queryMatchesSearchableText } from "@/utils/searchMatching";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const NONE: StoreItem[] = [];
const NO_STORES: ReadonlySet<string> = new Set();

const back = () => goBackOr(router, { fallback: "/(root)/screens/market" });

/** One market, walked stall by stall. Searching, or picking a kind of goods, brings every stall's together. */
export default function MarketScreen() {
  const params = useLocalSearchParams<{ slug: string; title?: string }>();
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { horizontalPadding: pad } = useResponsive();
  const { markets, isLoading, problem, refresh } = useMarketsWithCounts();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProductFilters>({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  const market = markets.find(({ slug }) => slug === params.slug);
  const stores = market?.stores ?? NONE;
  const title = market?.title ?? params.title ?? "Market";
  // A market with one shop is that shop's products, page by page.
  const one = stores.length === 1 ? stores[0] : undefined;
  const words = query.trim();
  const everything = needsEverything(filters) || words.length > 0 || kind !== null;
  const together = !one && everything;

  const taste = useMarketProducts(stores, { perShop: MARKET_TASTE, enabled: stores.length > 1 });
  const all = useMarketProducts(stores, { perShop: 100, enabled: together });
  const pages = useInfiniteCatalogProducts({ storeId: one?.id, enabled: Boolean(one), pageSize: everything ? 100 : 20, everything });

  // What there is to choose from, the most common first.
  const kinds = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { category } of taste.products) if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [taste.products]);

  const found = one ? pages.products : all.products.length ? all.products : taste.products;
  const kept = useFilteredProducts(found, filters, NO_STORES);
  const products = useMemo(
    () =>
      kept.filter(
        (product) =>
          (!kind || product.category === kind) &&
          (!words || queryMatchesSearchableText(words, `${product.title} ${product.category ?? ""} ${stores.find(({ id }) => id === product.storeId)?.title ?? ""}`)),
      ),
    [kept, kind, stores, words],
  );

  const reload = () => Promise.all([refresh(), one ? pages.refresh() : taste.refresh(), together ? all.refresh() : null]);
  const pull = async () => {
    setIsRefreshing(true);
    await reload();
    setIsRefreshing(false);
  };
  const clear = () => {
    setQuery("");
    setKind(null);
    setFilters({});
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title={title} subtitle={stores.length ? marketWords(stores) : undefined} onBack={back} actions={<MarketCart />} />
      {stores.length ? (
        <View style={styles.top}>
          <View style={{ paddingHorizontal: pad }}>
            <SearchField embedded value={query} onChangeText={setQuery} placeholder={`Search ${title}`} />
          </View>
          {kinds.length > 1 ? (
            <ChipRow inset={pad}>
              <Chip label="All stalls" selected={!kind} onPress={() => setKind(null)} />
              {kinds.map((name) => (
                <Chip key={name} label={name} selected={kind === name} onPress={() => setKind(kind === name ? null : name)} />
              ))}
            </ChipRow>
          ) : null}
        </View>
      ) : null}

      {!stores.length ? (
        isLoading ? (
          <View accessibilityLabel="Loading the market" style={[styles.waiting, { paddingHorizontal: pad }]}>
            {[46, 200, 200].map((height, index) => (
              <Skeleton key={index} height={height} />
            ))}
          </View>
        ) : problem ? (
          <ErrorState error={problem} onRetry={() => void refresh()} />
        ) : (
          <EmptyState icon="store" title="Nothing on sale here yet" message={`No shop from ${title} is selling on ODOS so far.`} action={{ label: "See other markets", onPress: back }} />
        )
      ) : one || together ? (
        <ProductList
          products={products}
          hideSeller={Boolean(one)}
          isLoading={one ? pages.isLoading || (pages.isCollecting && !products.length) : all.isLoading && !products.length}
          isChanging={one ? pages.isChanging : all.isLoading}
          problem={one ? pages.problem : all.problem}
          onRetry={() => void reload()}
          isLoadingMore={Boolean(one) && (pages.isLoadingMore || pages.isCollecting)}
          moreProblem={one ? pages.moreProblem : undefined}
          onMore={one ? () => void pages.loadMore() : undefined}
          isRefreshing={isRefreshing}
          onRefresh={() => void pull()}
          sourceScreen="market"
          searchQuery={words || undefined}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          empty={
            everything || activeCount(filters) > 0
              ? { icon: "search-x", title: "Nothing matches that", message: "Try a different search, or clear the filters.", action: { label: "Clear search and filters", onPress: clear } }
              : { icon: "package", title: "No products yet", message: `${one?.title ?? title} may offer services instead. Visit the shop to see.` }
          }
          header={
            <View style={styles.header}>
              {one ? <StallName store={one} inset={pad} /> : null}
              <FilterBar
                filters={filters}
                onChange={setFilters}
                inset={pad}
                options={{ freeDelivery: false }}
                resultLabel={showWords(products.length, one ? pages.hasMore : all.isPartial)}
              />
            </View>
          }
        />
      ) : (
        <FlatList
          data={stores}
          keyExtractor={(store) => store.id}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.stalls, { paddingBottom: bottom + 88 }]}
          ItemSeparatorComponent={() => <View style={[styles.between, { backgroundColor: colors.surfaceMuted }]} />}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
          renderItem={({ item }) => (
            <MarketStall store={item} products={taste.products.filter(({ storeId }) => storeId === item.id)} isLoading={taste.isLoading} inset={pad} />
          )}
          ListFooterComponent={taste.problem ? <ErrorState compact error={taste.problem} onRetry={() => void taste.refresh()} /> : undefined}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { gap: 10, paddingTop: 4, paddingBottom: 12 },
  waiting: { gap: 20, paddingTop: 4 },
  header: { gap: 12, paddingBottom: 12 },
  stalls: { paddingTop: 6 },
  between: { height: 8, marginVertical: 20 },
});
