import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import SearchField from "@/components/search/SearchField";
import { Chip, ChipRow, Media, ScreenHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useStore } from "@/hooks/useCommerce";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { countWords, showWords, useFilteredProducts } from "@/hooks/useProductFilters";
import { useStoreSections } from "@/hooks/useStoreSections";
import { useResponsive } from "@/styles/responsive";
import { activeCount, needsEverything, type ProductFilters } from "@/utils/productFilters";
import { queryMatchesSearchableText } from "@/utils/searchMatching";
import { useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

const NO_STORES: ReadonlySet<string> = new Set();

/** One shop's products to search and narrow: all of them, or one of its sections. */
export default function StoreProductsScreen() {
  const params = useLocalSearchParams<{ id: string; title?: string; sectionId?: string; categorySlug?: string }>();
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const { store } = useStore({ storeId: params.id });
  const [sectionId, setSectionId] = useState(params.sectionId || undefined);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ProductFilters>(params.categorySlug ? { category: params.categorySlug } : {});

  const words = query.trim();
  const collects = needsEverything(filters) || Boolean(filters.category) || words.length > 0;
  const onShelf = Boolean(sectionId);
  const everything = collects && !onShelf;
  const pages = useInfiniteCatalogProducts({ storeId: params.id, pageSize: everything ? 100 : 20, everything });
  const { sections, isLoading: sectionsLoading, problem: sectionsProblem, refresh: refreshSections } = useStoreSections(params.id, pages.products);
  const section = sections.find((item) => item.id === sectionId || item.slug === sectionId);
  const source = onShelf ? (section?.products ?? []) : pages.products;
  const kept = useFilteredProducts(source, filters, NO_STORES);
  const products = useMemo(
    () =>
      words
        ? kept.filter((product) => queryMatchesSearchableText(words, [product.title, product.category, product.subcategory].filter(Boolean).join(" ")))
        : kept,
    [kept, words],
  );
  const more = !onShelf && pages.hasMore;
  const waiting = onShelf ? sectionsLoading : pages.isLoading || (pages.isCollecting && !products.length);
  const storeName = store?.title ?? params.title ?? "This shop";
  const narrowed = Boolean(words) || activeCount(filters) > 0;

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const { category, categorySlugs } of pages.products) if (category) seen.set(categorySlugs?.[0] ?? category, category);
    return seen.size > 1 ? [...seen].map(([slug, title]) => ({ slug, title })) : undefined;
  }, [pages.products]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title={section?.title ?? storeName} subtitle={waiting ? undefined : countWords(products.length, more)} />
      <ProductList
        hideSeller
        viewOnly={store?.isOnVacation}
        products={products}
        isLoading={waiting}
        isChanging={!onShelf && pages.isChanging}
        problem={onShelf ? sectionsProblem : pages.problem}
        onRetry={() => void (onShelf ? refreshSections() : pages.retry())}
        isLoadingMore={!onShelf && (pages.isLoadingMore || pages.isCollecting)}
        moreProblem={onShelf ? undefined : pages.moreProblem}
        onMore={onShelf ? undefined : () => void pages.loadMore()}
        isRefreshing={pages.isRefreshing}
        onRefresh={() => void (onShelf ? refreshSections() : pages.refresh())}
        sourceScreen="store_products"
        searchQuery={words || undefined}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        empty={
          narrowed
            ? {
                icon: "search-x",
                title: "Nothing matches that",
                message: "Try a different search, or clear the filters.",
                action: {
                  label: "Clear search and filters",
                  onPress: () => {
                    setQuery("");
                    setFilters({ sort: filters.sort });
                  },
                },
              }
            : onShelf
              ? {
                  icon: "package",
                  title: "This section is empty",
                  message: `See what else ${storeName} sells.`,
                  action: { label: "All products", onPress: () => setSectionId(undefined) },
                }
              : { icon: "package", title: "No products yet", message: "This shop hasn’t listed any products yet." }
        }
        header={
          <>
            <View style={[styles.search, { paddingHorizontal: pad }]}>
              <SearchField embedded value={query} onChangeText={setQuery} placeholder={`Search ${section?.title ?? storeName}`} />
            </View>
            {sections.length ? (
              <ChipRow inset={pad} style={styles.shelves}>
                <Chip label="All products" selected={!sectionId} onPress={() => setSectionId(undefined)} />
                {sections.map((item) => (
                  <Chip key={item.id} label={item.title} selected={item === section} onPress={() => setSectionId(item.id)} />
                ))}
              </ChipRow>
            ) : null}
            {section?.coverUrl || section?.description ? (
              <View style={[styles.section, { paddingHorizontal: pad }]}>
                {section.coverUrl ? <Media source={section.coverUrl} name={section.title} style={styles.cover} /> : null}
                {section.description ? (
                  <Txt variant="small" color="muted">
                    {section.description}
                  </Txt>
                ) : null}
              </View>
            ) : null}
            <FilterBar
              filters={filters}
              onChange={setFilters}
              inset={pad}
              options={{ categories, freeDelivery: false }}
              resultLabel={showWords(products.length, more)}
            />
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  search: { marginTop: 4, marginBottom: 10 },
  shelves: { marginBottom: 10 },
  section: { gap: 8, marginBottom: 12 },
  cover: { aspectRatio: 3, borderRadius: radius.lg, borderCurve: "continuous" },
});
