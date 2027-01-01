import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import { openResource } from "@/components/help/resources/ResourceRow";
import { Button, ListRow, Press, RowGroup, SectionHeader, Txt } from "@/components/ui";
import { FoundRow, openFoundService, openFoundShop } from "@/components/search/SearchSuggestions";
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
  const { horizontalPadding: pad } = useResponsive();
  const { products: found, isLoading, problem, refresh, isCut, guides, shops, services, didYouMean } = useSearchResults(query);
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
          : shops.length || services.length
          ? { icon: "search-x", title: `No products for “${query}”`, message: "What we found is above.", compact: true }
          : {
              icon: "search-x",
              title: `Nothing for “${query}”`,
              message: "Describe what you need and ODOS will help you find it.",
              action: { label: "Ask ODOS", icon: "sparkles", onPress: () => router.push({ pathname: "/(root)/screens/assistant", params: { screen: "search" } }) },
              secondary: { label: "Browse categories", onPress: () => router.navigate("/(root)/(tabs)/category") },
            }
      }
      header={
        <>
          <View style={[styles.top, { paddingHorizontal: pad }]}>
            <View style={styles.grow}>
              <Txt variant="label" color="muted" accessibilityLiveRegion="polite">
                {isLoading ? "Searching…" : problem && !found.length ? "" : isCut && !narrowed ? `The ${MOST_RESULTS} closest matches` : products.length || !(shops.length || services.length) ? countWords(products.length) : `${shops.length + services.length} found`}
              </Txt>
              {didYouMean ? (
                <Press onPress={() => onSearch(didYouMean)} accessibilityLabel={`Search for ${didYouMean} instead`} style={styles.mean}>
                  <Txt>
                    Did you mean{" "}
                    <Txt weight="bold" color="accentInk">
                      {didYouMean}
                    </Txt>
                    ?
                  </Txt>
                </Press>
              ) : null}
            </View>
            <Button
              size="sm"
              variant="ghost"
              icon={isSaved ? "check" : "bell"}
              loading={isSaving}
              style={styles.save}
              label={isSaved ? "Search saved" : "Save search"}
              accessibilityLabel={isSaved ? "Search saved. Open saved searches" : "Save this search and hear about new matches"}
              onPress={() => (isSaved ? router.push("/(root)/screens/saved-searches") : void save())}
            />
          </View>
          {!narrowed && shops.length + services.length > 0 ? (
            <View style={[styles.others, { paddingHorizontal: pad }]}>
              {shops.map((item) => (
                <FoundRow key={item.id} round image={item.imageUrl} title={item.title} typed={query} detail={["Shop", item.detail].filter(Boolean).join(", ")} onPress={() => openFoundShop(item)} />
              ))}
              {services.map((item) => (
                <FoundRow key={item.id} image={item.imageUrl} title={item.title} typed={query} detail={["Service", item.detail].filter(Boolean).join(", ")} onPress={() => openFoundService(item)} />
              ))}
            </View>
          ) : null}
          {found.length > 1 ? (
            <FilterBar filters={resolved} onChange={onFilters} options={options} inset={pad} resultLabel={showWords(products.length)} />
          ) : null}
        </>
      }
      footer={
        guides.length ? (
          <View style={[styles.guides, { paddingHorizontal: pad }]}>
            <SectionHeader title="Guides" actionLabel="All guides" onAction={() => router.push("/(root)/screens/resources/browse")} />
            <RowGroup>
              {guides.map((item, index) => (
                <ListRow
                  key={item.id}
                  icon="book-open"
                  title={item.title}
                  description={item.detail || undefined}
                  onPress={() => openResource(item.slug)}
                  divider={index < guides.length - 1}
                />
              ))}
            </RowGroup>
          </View>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 6 },
  grow: { flex: 1 },
  // Lines its words up with the edge of the list below.
  save: { marginRight: -12 },
  mean: { minHeight: 40, justifyContent: "center" },
  others: { paddingBottom: 12 },
  guides: { marginTop: 26 },
});
