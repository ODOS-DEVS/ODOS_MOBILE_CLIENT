import { closedWords, deliveryWords, openStore } from "@/components/cards/StoreCard";
import { FilterBar } from "@/components/catalog/FilterBar";
import { PageIntro } from "@/components/catalog/PageIntro";
import { ProductList } from "@/components/catalog/ProductList";
import SearchField from "@/components/search/SearchField";
import { Button, Icon, Media, Press, ScreenHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useMarkets, useStores, type StoreItem } from "@/hooks/useCommerce";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { showWords, useFilteredProducts } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { activeCount, needsEverything, type ProductFilters } from "@/utils/productFilters";
import { queryMatchesSearchableText } from "@/utils/searchMatching";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

const NO_STORES: ReadonlySet<string> = new Set();

/** A row of stalls. The one being looked at has a ring; a closed one is faded. */
function Stalls({ stores, chosen, inset, onPick }: { stores: StoreItem[]; chosen: string; inset: number; onPick: (id: string) => void }) {
  const { colors } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.stalls, { paddingHorizontal: inset }]}>
      {stores.map((store) => {
        const on = store.id === chosen;
        return (
          <Press
            key={store.id}
            onPress={() => onPick(store.id)}
            accessibilityState={{ selected: on }}
            accessibilityLabel={[store.title, closedWords(store)].filter(Boolean).join(", ")}
            style={styles.stall}
          >
            <View style={[styles.ring, { borderColor: on ? colors.foreground : "transparent" }]}>
              <Media source={store.image} name={store.title} width={60} style={[styles.sign, closedWords(store) ? styles.closed : null]} />
            </View>
            <Txt variant="caption" align="center" weight={on ? "semibold" : "regular"} numberOfLines={2}>
              {store.title}
            </Txt>
          </Press>
        );
      })}
    </ScrollView>
  );
}

/** One market: walk its stalls, with the chosen shop's products underneath. */
export default function MarketScreen() {
  const params = useLocalSearchParams<{ slug: string; title?: string }>();
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const { markets } = useMarkets();
  const { stores, isLoading, problem, refresh } = useStores({ marketSlug: params.slug });
  const [picked, setPicked] = useState<string>();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ProductFilters>({});
  const store = stores.find(({ id }) => id === picked) ?? stores[0];
  const words = query.trim();
  const everything = needsEverything(filters) || words.length > 0;
  const pages = useInfiniteCatalogProducts({ storeId: store?.id, enabled: Boolean(store), pageSize: everything ? 100 : 20, everything });
  const kept = useFilteredProducts(pages.products, filters, NO_STORES);
  const products = useMemo(
    () => (words ? kept.filter((product) => queryMatchesSearchableText(words, `${product.title} ${product.category ?? ""}`)) : kept),
    [kept, words],
  );
  const title = markets.find(({ slug }) => slug === params.slug)?.title ?? params.title ?? "Market";
  const waiting = isLoading || (Boolean(store) && (pages.isLoading || (pages.isCollecting && !products.length)));
  const narrowed = Boolean(words) || activeCount(filters) > 0;
  const clear = () => {
    setQuery("");
    setFilters({});
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader />
      <ProductList
        products={store ? products : []}
        isLoading={waiting}
        isChanging={pages.isChanging}
        problem={problem ?? pages.problem}
        onRetry={() => {
          void refresh();
          void pages.retry();
        }}
        isLoadingMore={pages.isLoadingMore || pages.isCollecting}
        moreProblem={pages.moreProblem}
        onMore={() => void pages.loadMore()}
        isRefreshing={pages.isRefreshing}
        onRefresh={() => {
          void refresh();
          void pages.refresh();
        }}
        sourceScreen="market"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        empty={
          !store
            ? {
                icon: "store",
                title: "No vendors here yet",
                message: `No store from ${title} has joined so far.`,
                action: { label: "Browse all stores", onPress: () => router.push("/(root)/screens/stores/stores") },
              }
            : narrowed
              ? { icon: "search-x", title: "Nothing matches that", message: "Try a different search, or clear the filters.", action: { label: "Clear search and filters", onPress: clear } }
              : { icon: "package", title: "No products yet", message: `${store.title} hasn’t listed any products yet.` }
        }
        header={
          <>
            <PageIntro
              title={title}
              message={stores.length ? `${stores.length} ${stores.length === 1 ? "vendor trades" : "vendors trade"} here.` : undefined}
              inset={pad}
            />
            {store ? (
              <>
                {stores.length > 1 ? (
                  <Stalls
                    stores={stores}
                    chosen={store.id}
                    inset={pad}
                    onPick={(id) => {
                      setPicked(id);
                      clear();
                    }}
                  />
                ) : null}
                <View style={[styles.shop, { paddingHorizontal: pad }]}>
                  <View style={styles.grow}>
                    <View style={styles.name}>
                      <Txt variant="heading" numberOfLines={2} style={styles.shrink}>
                        {store.title}
                      </Txt>
                      {store.verified ? <Icon name="badge-check" size={18} color={colors.accentInk} /> : null}
                    </View>
                    <Txt variant="small" color="muted">
                      {closedWords(store) ?? deliveryWords(store) ?? store.category ?? "Open"}
                    </Txt>
                  </View>
                  <Button label="Visit store" size="sm" variant="outline" onPress={() => openStore(store)} />
                </View>
                <View style={[styles.search, { paddingHorizontal: pad }]}>
                  <SearchField embedded value={query} onChangeText={setQuery} placeholder={`Search ${store.title}`} />
                </View>
                <FilterBar
                  filters={filters}
                  onChange={setFilters}
                  inset={pad}
                  options={{ freeDelivery: false }}
                  resultLabel={showWords(products.length, pages.hasMore)}
                />
              </>
            ) : null}
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  stalls: { gap: 8, paddingBottom: 20 },
  stall: { width: 76, alignItems: "center", gap: 6 },
  ring: { borderWidth: 2, borderRadius: radius.sheet + 2, padding: 3 },
  sign: { width: 60, height: 60, borderRadius: radius.sheet - 2 },
  closed: { opacity: 0.45 },
  shop: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  grow: { flex: 1, gap: 2 },
  name: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1 },
  search: { marginBottom: 12 },
});
