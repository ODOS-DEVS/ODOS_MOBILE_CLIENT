import { FilterBar } from "@/components/catalog/FilterBar";
import { PageBar, PageIntro } from "@/components/catalog/PageIntro";
import { ProductList } from "@/components/catalog/ProductList";
import { IconButton } from "@/components/ui";
import { cloth } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useCatalogCategories } from "@/hooks/useCatalog";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { countWords, showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { activeCount, filtersFromRoute, needsEverything, type ProductFilters } from "@/utils/productFilters";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { View } from "react-native";

/** Products from the catalogue, with every filter. A link can arrive with the website's own filters in it. */
export function ProductsView({ preset }: { preset?: "new" | "popular" }) {
  const params = useLocalSearchParams<Record<string, string>>();
  const tag = preset ?? params.tag;
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { categories } = useCatalogCategories();
  const { stores, freeStores, idFor } = useFilterStores();
  const [chosen, setChosen] = useState<ProductFilters>(() => filtersFromRoute(params));
  // A link names a shop by its address, which only the list of shops can turn into an id.
  const filters = useMemo(() => (chosen.store ? { ...chosen, store: idFor(chosen.store) } : chosen), [chosen, idFor]);
  const flashEvent = params.flash_event || undefined;
  const everything = needsEverything(filters);

  const pages = useInfiniteCatalogProducts({
    category: filters.category,
    subcategory: filters.subcategory,
    storeId: filters.store,
    flashEvent,
    maxAgeDays: tag === "new" ? 90 : undefined,
    placement: tag === "popular" ? "popular" : undefined,
    pageSize: everything ? 100 : 20,
    everything,
  });
  // The server has already matched these; asking again on the phone could only lose some.
  const onPhone = useMemo(() => ({ ...filters, category: undefined, subcategory: undefined, store: undefined }), [filters]);
  const products = useFilteredProducts(pages.products, onPhone, freeStores);
  const more = pages.hasMore;

  const title =
    filters.subcategory ??
    categories.find(({ slug }) => slug === filters.category)?.title ??
    (filters.store ? `Products from ${stores.find(({ id }) => id === filters.store)?.title ?? "this store"}` : undefined) ??
    (tag === "new" ? "New arrivals" : tag === "popular" ? "Popular products" : flashEvent ? "Flash sale" : "All products");
  // A shelf with a character of its own opens on cloth. A plain list gets straight to the products.
  const colour = tag === "new" ? cloth.sky : tag === "popular" ? cloth.rose : undefined;
  const waiting = pages.isLoading || (pages.isCollecting && !products.length);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageBar cloth={colour} actions={<IconButton icon="search" variant="soft" label="Search" onPress={() => router.push("/(root)/screens/search")} />} />
      <ProductList
        {...pages}
        products={products}
        isLoading={waiting}
        onRetry={pages.retry}
        onMore={() => void pages.loadMore()}
        onRefresh={() => void pages.refresh()}
        isLoadingMore={pages.isLoadingMore || pages.isCollecting}
        sourceScreen="products"
        endLabel={!more && products.length > 20 ? `All ${products.length} products shown` : undefined}
        empty={{
          icon: "search-x",
          title: activeCount(filters) ? "Nothing matches those filters" : "No products here yet",
          message: activeCount(filters) ? "Take a filter off to see more." : "Vendors add products every day. Check back soon.",
          action: activeCount(filters) ? { label: "Clear all filters", onPress: () => setChosen({ sort: filters.sort }) } : undefined,
        }}
        header={
          <>
            <PageIntro
              title={title}
              message={waiting ? "Looking…" : countWords(products.length, more)}
              inset={horizontalPadding}
              cloth={colour}
              photo={colour ? products[0]?.image : undefined}
            />
            <FilterBar
              filters={filters}
              onChange={setChosen}
              inset={horizontalPadding}
              options={{ categories, stores }}
              resultLabel={showWords(products.length, more)}
            />
          </>
        }
      />
    </View>
  );
}
