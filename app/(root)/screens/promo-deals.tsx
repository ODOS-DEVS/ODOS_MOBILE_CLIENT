import { FilterBar } from "@/components/catalog/FilterBar";
import { PageBar, PageIntro } from "@/components/catalog/PageIntro";
import { ProductList } from "@/components/catalog/ProductList";
import { cloth } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useDealProducts } from "@/hooks/useDealProducts";
import { countWords, showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { activeCount, needsEverything, SORTS, type ProductFilters } from "@/utils/productFilters";
import { useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";

const SORTS_HERE = [...SORTS.slice(0, 1), { value: "discount" as const, label: "Biggest discount" }, ...SORTS.slice(2)];

/** Everything reduced, or what one banner promised: "at least 20% off". */
export default function PromoDealsScreen() {
  const params = useLocalSearchParams<{ title?: string; subtitle?: string; minDiscount?: string; campaign?: string }>();
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const { stores, freeStores } = useFilterStores();
  const [filters, setFilters] = useState<ProductFilters>({});
  const least = Number(params.minDiscount) || undefined;
  // This list has no shop filter on the server, so choosing one needs all of it.
  const everything = needsEverything(filters) || Boolean(filters.store);
  const pages = useDealProducts({ minDiscountPercent: least, campaignTag: params.campaign || undefined, everything });
  const products = useFilteredProducts(pages.products, filters, freeStores);
  const waiting = pages.isLoading || (pages.isCollecting && !products.length);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageBar cloth={cloth.maize} />
      <ProductList
        {...pages}
        products={products}
        isLoading={waiting}
        onRetry={pages.retry}
        onMore={() => void pages.loadMore()}
        onRefresh={() => void pages.refresh()}
        isLoadingMore={pages.isLoadingMore || pages.isCollecting}
        sourceScreen="promo_deals"
        empty={
          activeCount(filters)
            ? {
                icon: "search-x",
                title: "Nothing matches those filters",
                message: "Take a filter off to see more.",
                action: { label: "Clear all filters", onPress: () => setFilters({ sort: filters.sort }) },
              }
            : {
                icon: "badge-percent",
                title: "Nothing reduced right now",
                message: "Stores change their prices all the time. Check back soon.",
              }
        }
        header={
          <>
            <PageIntro
              title={params.title || "Price cuts"}
              message={params.subtitle || (waiting ? "Looking…" : countWords(products.length, pages.hasMore))}
              inset={pad}
              cloth={cloth.maize}
            />
            <FilterBar
              filters={filters}
              onChange={setFilters}
              inset={pad}
              options={{ stores, onSale: false, sorts: SORTS_HERE }}
              resultLabel={showWords(products.length, pages.hasMore)}
            />
          </>
        }
      />
    </View>
  );
}
