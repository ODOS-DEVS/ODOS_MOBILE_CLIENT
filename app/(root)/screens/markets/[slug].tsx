import { closedWords, deliveryWords, openStore } from "@/components/cards/StoreCard";
import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import { Shelf } from "@/components/home/HomeSection";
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
import { StyleSheet, View } from "react-native";

const LOGO = 44;
const ROUND = 60;
const NO_STORES: ReadonlySet<string> = new Set();

/** The market's shops, to switch between. The chosen one has a ring; a closed one is faded. */
function Shops({ stores, chosen, inset, onPick }: { stores: StoreItem[]; chosen: string; inset: number; onPick: (id: string) => void }) {
  const { colors } = useTheme();
  return (
    <Shelf inset={inset} gap={10}>
      {stores.map((store) => {
        const on = store.id === chosen;
        const closed = closedWords(store);
        return (
          <Press
            key={store.id}
            onPress={() => onPick(store.id)}
            accessibilityState={{ selected: on }}
            accessibilityLabel={[store.title, closed].filter(Boolean).join(", ")}
            style={styles.choice}
          >
            <View style={[styles.ring, { borderColor: on ? colors.accent : "transparent" }]}>
              <Media source={store.logoImage ?? store.image} name={store.title} width={ROUND} style={[styles.round, closed ? styles.closed : null]} />
            </View>
            <Txt variant="caption" align="center" weight={on ? "bold" : "medium"} color={on ? "foreground" : "muted"} numberOfLines={2} maxFontSizeMultiplier={1.3}>
              {store.title}
            </Txt>
          </Press>
        );
      })}
    </Shelf>
  );
}

/** One market: its shops, then the chosen one's products. */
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
      <ScreenHeader title={title} subtitle={stores.length ? `${stores.length} ${stores.length === 1 ? "shop" : "shops"}` : undefined} />
      <ProductList
        hideSeller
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
                title: "No shops here yet",
                message: `No shop from ${title} has joined so far.`,
                action: { label: "Browse all shops", onPress: () => router.push("/(root)/screens/stores/stores") },
              }
            : narrowed
              ? { icon: "search-x", title: "Nothing matches that", message: "Try a different search, or clear the filters.", action: { label: "Clear search and filters", onPress: clear } }
              : { icon: "package", title: "No products yet", message: `${store.title} hasn’t listed any products yet.` }
        }
        header={
          <>
            {store ? (
              <>
                {stores.length > 1 ? (
                  <Shops
                    stores={stores}
                    chosen={store.id}
                    inset={pad}
                    onPick={(id) => {
                      setPicked(id);
                      clear();
                    }}
                  />
                ) : null}
                <View style={[styles.shop, { marginHorizontal: pad, borderColor: colors.line }]}>
                  <Media source={store.logoImage ?? store.image} name={store.title} width={LOGO} style={styles.logo} />
                  <View style={styles.words}>
                    <View style={styles.name}>
                      <Txt variant="subheading" numberOfLines={1} style={styles.shrink}>
                        {store.title}
                      </Txt>
                      {store.verified ? <Icon name="badge-check" size={14} color={colors.accentInk} strokeWidth={2.25} /> : null}
                    </View>
                    <Txt variant="small" color="muted" numberOfLines={1}>
                      {closedWords(store) ?? deliveryWords(store) ?? store.category ?? "Open"}
                    </Txt>
                  </View>
                  <Button label="Visit" size="sm" variant="outline" accessibilityLabel={`Visit ${store.title}`} onPress={() => openStore(store)} />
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
  choice: { width: ROUND + 16, alignItems: "center", gap: 4, marginTop: 6 },
  ring: { borderWidth: 2, borderRadius: ROUND, padding: 2 },
  round: { width: ROUND, height: ROUND, borderRadius: ROUND / 2 },
  closed: { opacity: 0.5 },
  shop: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", marginTop: 14, marginBottom: 12, padding: 12 },
  logo: { width: LOGO, height: LOGO, borderRadius: LOGO / 2 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  name: { flexDirection: "row", alignItems: "center", gap: 4 },
  shrink: { flexShrink: 1 },
  search: { marginBottom: 10 },
});
