import { Awning } from "@/components/brand/Awning";
import { closedWords, deliveryWords, openStore } from "@/components/cards/StoreCard";
import { FilterBar } from "@/components/catalog/FilterBar";
import { PageBar, PageIntro } from "@/components/catalog/PageIntro";
import { ProductList } from "@/components/catalog/ProductList";
import SearchField from "@/components/search/SearchField";
import { Button, Icon, Media, Press, Txt } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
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

const STALL = 92;
const NO_STORES: ReadonlySet<string> = new Set();

/** A row of stalls, each under its own awning. The one being looked at stands taller; a closed one is faded. */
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
            <Media source={store.image} name={store.title} width={STALL} style={[styles.front, on ? styles.frontOn : null, closedWords(store) ? styles.closed : null]}>
              <Awning width={STALL} fill={clothFor(store.id).fill} height={18} strips={5} />
            </Media>
            <Txt variant="caption" weight={on ? "bold" : "medium"} color={on ? "foreground" : "muted"} numberOfLines={2}>
              {store.title}
            </Txt>
            {on ? <View style={[styles.dot, { backgroundColor: colors.accent }]} /> : null}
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
  const cloth = clothFor(params.slug);
  const waiting = isLoading || (Boolean(store) && (pages.isLoading || (pages.isCollecting && !products.length)));
  const narrowed = Boolean(words) || activeCount(filters) > 0;
  const clear = () => {
    setQuery("");
    setFilters({});
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <PageBar cloth={cloth} />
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
              message={stores.length ? `${stores.length} ${stores.length === 1 ? "stall" : "stalls"} to walk past.` : undefined}
              inset={pad}
              cloth={cloth}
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
                <View style={[styles.shop, { marginHorizontal: pad, backgroundColor: clothFor(store.id).fill }]}>
                  <View style={styles.grow}>
                    <View style={styles.name}>
                      <Txt variant="heading" numberOfLines={2} style={[styles.shrink, { color: clothFor(store.id).ink }]}>
                        {store.title}
                      </Txt>
                      {store.verified ? <Icon name="badge-check" size={18} color={clothFor(store.id).ink} /> : null}
                    </View>
                    <Txt variant="small" style={{ color: clothFor(store.id).ink }}>
                      {closedWords(store) ?? deliveryWords(store) ?? store.category ?? "Open"}
                    </Txt>
                  </View>
                  <Button label="Go in" variant="outline" accessibilityLabel={`Go into ${store.title}`} onPress={() => openStore(store)} />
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
  stalls: { alignItems: "flex-end", gap: 12, paddingBottom: 18 },
  stall: { width: STALL, gap: 6 },
  front: { width: STALL, height: 78, borderRadius: radius.md, borderCurve: "continuous" },
  frontOn: { height: 104 },
  closed: { opacity: 0.5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  shop: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.xl, borderCurve: "continuous", marginBottom: 16, padding: 18 },
  grow: { flex: 1, gap: 2 },
  name: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1 },
  search: { marginBottom: 12 },
});
