import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import { Chip, ChipRow, IconButton, ScreenHeader } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useAisles } from "@/hooks/useStockedCategories";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { countWords, showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { activeCount, needsEverything, type ProductFilters } from "@/utils/productFilters";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

/** One category: the types inside it, then all of it. */
export default function CategoryScreen() {
  const params = useLocalSearchParams<{ slug: string; title?: string; image?: string; subcategory?: string }>();
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const { aisles, empty } = useAisles();
  const { stores, freeStores } = useFilterStores();
  const [type, setType] = useState<string | undefined>(params.subcategory || undefined);
  const [filters, setFilters] = useState<ProductFilters>({});

  const place = aisles.findIndex(({ slug }) => slug === params.slug);
  const category = place < 0 ? empty.find(({ slug }) => slug === params.slug) : aisles[place];
  const title = category?.title ?? params.title ?? "Category";
  const types = category?.subcategories ?? [];
  const everything = needsEverything(filters);

  const pages = useInfiniteCatalogProducts({
    category: params.slug,
    subcategory: type,
    storeId: filters.store,
    pageSize: everything ? 100 : 20,
    everything,
  });
  const onPhone = useMemo(() => ({ ...filters, store: undefined }), [filters]);
  const products = useFilteredProducts(pages.products, onPhone, freeStores);
  const waiting = pages.isLoading || (pages.isCollecting && !products.length);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={title}
        subtitle={waiting ? undefined : countWords(products.length, pages.hasMore)}
        actions={<IconButton icon="search" label="Search" onPress={() => router.push("/(root)/screens/search")} />}
      />
      <ProductList
        {...pages}
        products={products}
        isLoading={waiting}
        onRetry={pages.retry}
        onMore={() => void pages.loadMore()}
        onRefresh={() => void pages.refresh()}
        isLoadingMore={pages.isLoadingMore || pages.isCollecting}
        sourceScreen="category"
        empty={
          activeCount(filters)
            ? {
                icon: "search-x",
                title: "Nothing matches those filters",
                message: "Take a filter off to see more.",
                action: { label: "Clear all filters", onPress: () => setFilters({ sort: filters.sort }) },
              }
            : type
              ? {
                  icon: "package-search",
                  title: `No ${type} in ${title} right now`,
                  message: "No vendor has listed under this type yet. Try another type, or see everything in this category.",
                  action: { label: `See all ${title}`, onPress: () => setType(undefined) },
                }
              : {
                  icon: "package-search",
                  title: `Nothing in ${title} yet`,
                  message: "No vendor has listed in this category so far.",
                  action: { label: "All categories", onPress: () => router.navigate("/(root)/(tabs)/category") },
                }
        }
        header={
          <>
            {types.length ? (
              <ChipRow inset={pad} style={styles.types}>
                <Chip label="All" selected={!type} onPress={() => setType(undefined)} />
                {types.map((name) => (
                  <Chip key={name} label={name} selected={name === type} onPress={() => setType(name === type ? undefined : name)} />
                ))}
              </ChipRow>
            ) : null}
            <FilterBar
              filters={filters}
              onChange={setFilters}
              inset={pad}
              options={{ stores }}
              resultLabel={showWords(products.length, pages.hasMore)}
            />
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  types: { marginTop: 4, marginBottom: 10 },
});
