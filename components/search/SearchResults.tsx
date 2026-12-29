import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import { openResource } from "@/components/help/resources/ResourceRow";
import { Button, Press, SectionHeader, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useCatalogCategories } from "@/hooks/useCatalog";
import { countWords, showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
import { MOST_RESULTS, useSearchResults } from "@/hooks/useSearch";
import { useSaveSearch } from "@/hooks/useShopperAlerts";
import { BEHAVIOR_EVENT_TYPES, trackBehaviorEvent } from "@/services/behaviorTracking";
import { useResponsive } from "@/styles/responsive";
import { activeCount, routeFromFilters, type ProductFilters } from "@/utils/productFilters";
import { filtersFromParams } from "@/utils/savedSearch";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

/** Products the server found for these words, with filters and a way to keep the search. */
export function SearchResults({
  query,
  filters,
  onFilters,
  onSearch,
}: {
  query: string;
  filters: ProductFilters;
  onFilters: (filters: ProductFilters) => void;
  onSearch: (words: string) => void;
}) {
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const { products: found, isLoading, problem, refresh, isCut, guides, didYouMean } = useSearchResults(query);
  const { categories } = useCatalogCategories();
  const { stores, freeStores, idFor, slugFor } = useFilterStores();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const resolved = useMemo(() => (filters.store ? { ...filters, store: idFor(filters.store) } : filters), [filters, idFor]);
  const products = useFilteredProducts(found, resolved, freeStores);
  const kept = useMemo(() => filtersFromParams(routeFromFilters(resolved, slugFor)), [resolved, slugFor]);
  const { isSaved, isSaving, save } = useSaveSearch(query, kept);

  // Only what these results hold: a filter that leaves nothing is no use.
  const options = useMemo(() => {
    const inStores = new Set(found.map((product) => product.storeId));
    const slugs = new Set(found.flatMap((product) => product.categorySlugs ?? []));
    const names = new Set(found.map((product) => product.category));
    return {
      categories: categories.filter((category) => slugs.has(category.slug) || names.has(category.title)),
      stores: stores.filter((store) => inStores.has(store.id)),
    };
  }, [categories, found, stores]);

  useEffect(() => {
    if (isLoading) return;
    trackBehaviorEvent({
      eventType: BEHAVIOR_EVENT_TYPES.SEARCH_QUERY,
      searchQuery: query,
      sourceScreen: "search",
      metadata: { result_count: found.length },
    });
    // Once for each search, not each time a filter changes.
  }, [found.length, isLoading, query]);

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };
  const narrowed = activeCount(filters) > 0;

  return (
    <ProductList
      products={products}
      isLoading={isLoading}
      problem={problem}
      onRetry={() => void refresh()}
      isRefreshing={isRefreshing}
      onRefresh={() => void pull()}
      sourceScreen="search"
      searchQuery={query}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      endLabel={isCut ? `The ${MOST_RESULTS} closest matches. Add a word to narrow them.` : undefined}
      empty={
        narrowed
          ? {
              icon: "search-x",
              title: "Nothing matches those filters",
              message: "Take a filter off to see more.",
              action: { label: "Clear all filters", onPress: () => onFilters({ sort: filters.sort }) },
            }
          : {
              icon: "search-x",
              title: `No products for “${query}”`,
              message: "Check the spelling, or search for something broader.",
              action: { label: "Browse categories", onPress: () => router.navigate("/(root)/(tabs)/category") },
            }
      }
      header={
        <>
          <View style={[styles.top, { paddingHorizontal: pad }]}>
            <Txt variant="heading">Results for “{query}”</Txt>
            <Txt variant="small" color="muted" accessibilityLiveRegion="polite">
              {isLoading ? "Searching…" : isCut && !narrowed ? `The ${MOST_RESULTS} closest matches` : countWords(products.length)}
            </Txt>
            {didYouMean ? (
              <Press onPress={() => onSearch(didYouMean)} accessibilityLabel={`Search for ${didYouMean} instead`} style={styles.mean}>
                <Txt>
                  Did you mean{" "}
                  <Txt weight="semibold" color="accentInk">
                    {didYouMean}
                  </Txt>
                  ?
                </Txt>
              </Press>
            ) : null}
            <Button
              label={isSaved ? "Search saved" : "Save this search"}
              icon={isSaved ? "check" : "bookmark-outline"}
              size="sm"
              variant="outline"
              loading={isSaving}
              onPress={() => (isSaved ? router.push("/(root)/screens/saved-searches") : void save())}
              accessibilityHint={isSaved ? "Opens your saved searches" : "Tells you when something new matches"}
              style={styles.save}
            />
          </View>
          {found.length > 1 ? (
            <FilterBar filters={resolved} onChange={onFilters} options={options} inset={pad} resultLabel={showWords(products.length)} />
          ) : null}
        </>
      }
      footer={
        guides.length ? (
          <View style={[styles.guides, { paddingHorizontal: pad }]}>
            <SectionHeader title="From Resources" actionLabel="All guides" onAction={() => router.push("/(root)/screens/resources/browse")} />
            {guides.map((item, index) => (
              <Press
                key={item.id}
                sink={0.99}
                onPress={() => openResource(item.slug)}
                style={[styles.guide, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}
              >
                <Txt variant="label" weight="semibold">
                  {item.title}
                </Txt>
                {item.detail ? (
                  <Txt variant="small" color="muted" numberOfLines={2}>
                    {item.detail}
                  </Txt>
                ) : null}
              </Press>
            ))}
          </View>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  top: { gap: 4, paddingTop: 8, paddingBottom: 16 },
  mean: { minHeight: 44, justifyContent: "center" },
  save: { alignSelf: "flex-start", marginTop: 8 },
  guides: { marginTop: 32 },
  guide: { gap: 2, minHeight: 56, justifyContent: "center", paddingVertical: 12 },
});
