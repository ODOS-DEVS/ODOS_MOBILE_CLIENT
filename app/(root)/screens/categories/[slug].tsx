import { FilterBar } from "@/components/catalog/FilterBar";
import { PageIntro } from "@/components/catalog/PageIntro";
import { ProductList } from "@/components/catalog/ProductList";
import { ProductShelf } from "@/components/home/ProductForms";
import { Chip, ChipRow, IconButton, Media, ScreenHeader, SectionHeader } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useCatalogCategories, useCatalogProducts } from "@/hooks/useCatalog";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { countWords, showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { activeCount, needsEverything, type ProductFilters } from "@/utils/productFilters";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

const NEW_IN = 8;

/** One category: what it is, the types inside it, what is new, then all of it. */
export default function CategoryScreen() {
  const params = useLocalSearchParams<{ slug: string; title?: string; image?: string; subcategory?: string }>();
  const { colors } = useTheme();
  const { width, horizontalPadding: pad } = useResponsive();
  const { categories } = useCatalogCategories();
  const { stores, freeStores } = useFilterStores();
  const [type, setType] = useState<string | undefined>(params.subcategory || undefined);
  const [filters, setFilters] = useState<ProductFilters>({});

  const category = categories.find(({ slug }) => slug === params.slug);
  const title = category?.title ?? params.title ?? "Category";
  const photo = category?.imageUrl ?? params.image;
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
  const plain = !type && !activeCount(filters) && !everything;
  const recent = useCatalogProducts({ category: params.slug, maxAgeDays: 90, limit: NEW_IN });
  // On a short list the new things are already in view below.
  const showNew = plain && pages.hasMore && recent.products.length >= 3;
  const waiting = pages.isLoading || (pages.isCollecting && !products.length);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={title}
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
            {photo ? (
              <View style={{ paddingHorizontal: pad, paddingTop: 4 }}>
                <Media source={photo} name={title} width={width - pad * 2} style={styles.photo} />
              </View>
            ) : null}
            {category?.subtitle ? <PageIntro message={category.subtitle} inset={pad} /> : null}
            {types.length ? (
              <ChipRow inset={pad} style={styles.types}>
                <Chip label="All" selected={!type} onPress={() => setType(undefined)} />
                {types.map((name) => (
                  <Chip key={name} label={name} selected={name === type} onPress={() => setType(name === type ? undefined : name)} />
                ))}
              </ChipRow>
            ) : null}
            {showNew ? (
              <View style={styles.recent}>
                <View style={{ paddingHorizontal: pad }}>
                  <SectionHeader title="New in" />
                </View>
                <ProductShelf products={recent.products} inset={pad} sourceScreen="category_new" />
              </View>
            ) : null}
            <View style={{ paddingHorizontal: pad }}>
              <SectionHeader title={type ?? `All ${title}`} description={waiting ? undefined : countWords(products.length, pages.hasMore)} />
            </View>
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
  photo: { aspectRatio: 2, borderRadius: radius.lg, marginBottom: 8 },
  types: { marginBottom: 24 },
  recent: { marginBottom: 36 },
});
