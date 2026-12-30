import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import { ScreenHeader, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { countWords, showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
import { useForYouRecommendations } from "@/hooks/useRecommendations";
import { useResponsive } from "@/styles/responsive";
import { activeCount, type ProductFilters } from "@/utils/productFilters";
import { router } from "expo-router";
import React, { useState } from "react";
import { View } from "react-native";

/** Picks for this shopper. The server says how it chose them, so its own title is used. */
export default function RecommendationScreen() {
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const { feed, isLoading, problem, refresh } = useForYouRecommendations({ limit: 48 });
  const { stores, freeStores } = useFilterStores();
  const [filters, setFilters] = useState<ProductFilters>({});
  const [isRefreshing, setIsRefreshing] = useState(false);
  const products = useFilteredProducts(feed.products, filters, freeStores);

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title={feed.title} subtitle={isLoading || !feed.products.length ? undefined : countWords(products.length)} />
      <ProductList
        products={products}
        isLoading={isLoading}
        problem={problem}
        onRetry={() => void refresh()}
        isRefreshing={isRefreshing}
        onRefresh={() => void pull()}
        sourceScreen="recommendation"
        empty={
          activeCount(filters)
            ? {
                icon: "search-x",
                title: "Nothing matches those filters",
                message: "Take a filter off to see more.",
                action: { label: "Clear all filters", onPress: () => setFilters({ sort: filters.sort }) },
              }
            : {
                icon: "package-search",
                title: "Nothing picked out yet",
                message: "Look at a few products and we’ll find more like them.",
                action: { label: "Browse products", onPress: () => router.push("/(root)/screens/products") },
              }
        }
        header={
          <>
            {feed.subtitle ? (
              <Txt variant="small" color="muted" style={{ paddingHorizontal: pad, marginBottom: 10 }}>
                {feed.subtitle}
              </Txt>
            ) : null}
            {feed.products.length ? (
              <FilterBar filters={filters} onChange={setFilters} inset={pad} options={{ stores }} resultLabel={showWords(products.length)} />
            ) : null}
          </>
        }
      />
    </View>
  );
}
