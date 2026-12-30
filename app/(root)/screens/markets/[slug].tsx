import { MarketCover, openWords } from "@/components/cards/MarketCard";
import StoreCard, { closedWords, deliveryWords, openStore } from "@/components/cards/StoreCard";
import { FilterBar } from "@/components/catalog/FilterBar";
import { PAGE_TABS, PageTabs, PhotoHeader, type PageTab } from "@/components/catalog/PhotoHeader";
import { ProductList } from "@/components/catalog/ProductList";
import SearchField from "@/components/search/SearchField";
import { coverHeight, PlaceCard, type Figure } from "@/components/store/PlaceCard";
import { PlaceWaiting } from "@/components/store/PlaceWaiting";
import { StoreShelves } from "@/components/store/StoreShelves";
import { Button, formatPrice, Icon, Media, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useMarkets, useStores, type StoreItem } from "@/hooks/useCommerce";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { useMarketProducts } from "@/hooks/useMarketProducts";
import { usePinnedTabs } from "@/hooks/usePinnedTabs";
import { showWords, useFilteredProducts } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { goBackOr } from "@/utils/navigation";
import { activeCount, needsEverything, type ProductFilters } from "@/utils/productFilters";
import { queryMatchesSearchableText } from "@/utils/searchMatching";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const LOGO = 44;
const ALL = "all";
const GAP = 12;
const NO_STORES: ReadonlySet<string> = new Set();

type Side = "products" | "shops";
const SIDES: PageTab<Side>[] = [
  { key: "products", label: "Products" },
  { key: "shops", label: "Shops" },
];

const back = () => goBackOr(router, { fallback: "/(root)/screens/market" });

/** The shop whose products are showing, with a way into its own page. */
function Chosen({ store, inset }: { store: StoreItem; inset: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.shop, { marginHorizontal: inset, borderColor: colors.line }]}>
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
  );
}

/** One market: what all its shops sell, or one of them, and the shops themselves. */
export default function MarketScreen() {
  const params = useLocalSearchParams<{ slug: string; title?: string }>();
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const { width, horizontalPadding: pad, isTablet } = useResponsive();
  const { markets } = useMarkets();
  const { stores, isLoading, problem, refresh } = useStores({ marketSlug: params.slug });
  const { scrollY, listRef, covered, pinned, onTabsLayout, toTabs } = usePinnedTabs<CatalogProductItem>();
  const [side, setSide] = useState<Side>("products");
  const [picked, setPicked] = useState(ALL);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ProductFilters>({});

  // A market with one shop is that shop's products, page by page.
  const one = stores.length === 1 ? stores[0] : stores.find(({ id }) => id === picked);
  const words = query.trim();
  const everything = needsEverything(filters) || words.length > 0;
  const size = everything ? 100 : 20;
  const mixed = useMarketProducts(stores, { perShop: size, enabled: stores.length > 1 });
  const pages = useInfiniteCatalogProducts({ storeId: one?.id, enabled: Boolean(one), pageSize: size, everything });
  const kept = useFilteredProducts(one ? pages.products : mixed.products, filters, NO_STORES);
  const products = useMemo(
    () => (words ? kept.filter((product) => queryMatchesSearchableText(words, `${product.title} ${product.category ?? ""}`)) : kept),
    [kept, words],
  );

  const market = markets.find(({ slug }) => slug === params.slug);
  const title = market?.title ?? params.title ?? "Market";
  if (isLoading && !stores.length) return <PlaceWaiting label="Loading the market" inset={pad} width={width} onBack={back} />;

  const waiting = one ? pages.isLoading || (pages.isCollecting && !products.length) : mixed.isLoading && !mixed.products.length;
  const narrowed = Boolean(words) || activeCount(filters) > 0;
  const hasMore = one ? pages.hasMore : mixed.isPartial;
  const clear = () => {
    setQuery("");
    setFilters({});
  };
  const go = (next: Side, bring = pinned) => {
    setSide(next);
    if (bring) toTabs(!pinned);
  };

  const total = stores.length === 1 ? pages.products.length : mixed.products.length;
  const more = stores.length === 1 ? pages.hasMore : mixed.isPartial;
  const fees = stores.flatMap(({ deliveryFeeFrom }) => (typeof deliveryFeeFrom === "number" ? [deliveryFeeFrom] : []));
  const cheapest = fees.length ? Math.min(...fees) : null;
  const figures: Figure[] = [
    { value: String(stores.length), label: stores.length === 1 ? "Shop" : "Shops", onPress: () => go("shops", true) },
    ...(total ? [{ value: `${total}${more ? "+" : ""}`, label: total === 1 ? "Product" : "Products", onPress: () => go("products", true) }] : []),
    ...(cheapest === null ? [] : [{ value: cheapest > 0 ? `${formatPrice(cheapest)}+` : "Free", label: "Delivery", onPress: () => go("shops", true) }]),
  ];
  const trades = [...new Set(stores.flatMap(({ category }) => category ?? []))].slice(0, 2).join(", ");
  const card = Math.floor((width - pad * 2 - (isTablet ? GAP : 0)) / (isTablet ? 2 : 1));
  const selling = side === "products" && stores.length > 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <PhotoHeader title={title} scrollY={scrollY} solidAt={coverHeight(width, top) - covered} onBack={back}>
        {pinned && stores.length ? <PageTabs tabs={SIDES} at={side} onPick={go} /> : null}
      </PhotoHeader>
      <ProductList
        listRef={listRef}
        scrollY={scrollY}
        hideSeller={Boolean(one)}
        products={selling ? products : []}
        isLoading={selling && waiting}
        isChanging={one ? pages.isChanging : mixed.isLoading}
        problem={problem ?? (selling ? (one ? pages.problem : mixed.problem) : null)}
        onRetry={() => {
          void refresh();
          void (one ? pages.retry() : mixed.refresh());
        }}
        isLoadingMore={Boolean(one) && (pages.isLoadingMore || pages.isCollecting)}
        moreProblem={one ? pages.moreProblem : undefined}
        onMore={one ? () => void pages.loadMore() : undefined}
        endLabel={!one && mixed.isPartial && !narrowed ? "Pick a shop to see everything it sells" : undefined}
        isRefreshing={pages.isRefreshing}
        onRefresh={() => {
          void refresh();
          void (one ? pages.refresh() : mixed.refresh());
        }}
        sourceScreen="market"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        empty={
          !stores.length
            ? {
                icon: "store",
                title: "No shops here yet",
                message: `No shop from ${title} has joined so far.`,
                action: { label: "See other markets", onPress: back },
              }
            : side === "shops"
              ? null
              : narrowed
                ? { icon: "search-x", title: "Nothing matches that", message: "Try a different search, or clear the filters.", action: { label: "Clear search and filters", onPress: clear } }
                : {
                    icon: "package",
                    title: "Nothing on sale yet",
                    message: one ? `${one.title} hasn’t listed any products yet.` : "These shops haven’t listed any products yet.",
                    action: { label: "See other markets", onPress: back },
                  }
        }
        header={
          <View style={styles.header}>
            <MarketCover stores={stores} name={title} width={width} height={coverHeight(width, top)} />
            <PlaceCard
              title={title}
              logo={market?.image}
              about={trades || undefined}
              hours={openWords(stores)}
              isOpen={stores.some((store) => !closedWords(store))}
              figures={stores.length ? figures : []}
              inset={pad}
            />
            {stores.length ? (
              <View style={styles.tabs} onLayout={onTabsLayout}>
                <PageTabs tabs={SIDES} at={side} onPick={go} />
              </View>
            ) : null}
            {selling ? (
              <View style={styles.block}>
                {stores.length > 1 ? (
                  <StoreShelves
                    shelves={[
                      { key: ALL, label: "All shops", photo: market?.image },
                      ...stores.map((store) => ({ key: store.id, label: store.title, photo: store.logoImage ?? store.image, closed: Boolean(closedWords(store)) })),
                    ]}
                    at={one?.id ?? ALL}
                    onPick={(id) => {
                      setPicked(id);
                      clear();
                    }}
                    inset={pad}
                  />
                ) : null}
                {one ? <Chosen store={one} inset={pad} /> : null}
                {total > 0 || narrowed ? (
                  <>
                    <View style={[styles.search, { paddingHorizontal: pad }]}>
                      <SearchField embedded value={query} onChangeText={setQuery} placeholder={`Search ${one?.title ?? title}`} />
                    </View>
                    <FilterBar filters={filters} onChange={setFilters} inset={pad} options={{ freeDelivery: false }} resultLabel={showWords(products.length, hasMore)} />
                  </>
                ) : null}
              </View>
            ) : stores.length ? (
              <View style={[styles.block, styles.shops, { paddingHorizontal: pad, minHeight: height - covered - PAGE_TABS }]}>
                {stores.map((store) => (
                  <StoreCard key={store.id} store={store} width={card} ratio={2.4} />
                ))}
              </View>
            ) : null}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingBottom: 4 },
  tabs: { marginTop: 8 },
  block: { marginTop: 18 },
  shops: { flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start", gap: GAP },
  shop: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", marginBottom: 12, padding: 12 },
  logo: { width: LOGO, height: LOGO, borderRadius: LOGO / 2 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  name: { flexDirection: "row", alignItems: "center", gap: 4 },
  shrink: { flexShrink: 1 },
  search: { marginBottom: 10 },
});
