import { PageIntro } from "@/components/catalog/PageIntro";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { CardSkeleton, EmptyState, ErrorState, IconButton, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useCatalogCategories, type CatalogCategoryItem } from "@/hooks/useCatalog";
import { useStockedCategories } from "@/hooks/useStockedCategories";
import { PRODUCT_CARD_GAP_X, useResponsive } from "@/styles/responsive";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function CategoryTile({ category, photo, width }: { category: CatalogCategoryItem; photo?: string; width: number }) {
  return (
    <Press sink={0.98} onPress={() => openCategory(category)} accessibilityLabel={category.title} accessibilityHint="Opens the category" style={{ width }}>
      <Media source={category.imageUrl ?? photo} name={initialsFrom(category.title)} width={width} style={styles.photo} />
      <Txt variant="subheading" numberOfLines={2} style={styles.name}>
        {category.title}
      </Txt>
      {category.subtitle ? (
        <Txt variant="small" color="muted" numberOfLines={2}>
          {category.subtitle}
        </Txt>
      ) : null}
    </Press>
  );
}

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad, responsiveColumns: columns } = useResponsive();
  const bottom = useTabBarContentInsetFromContext();
  const { categories, isLoading, problem, refresh } = useCatalogCategories();
  // An empty category stays in the list, without a photo.
  const { categories: stocked } = useStockedCategories();
  const photos = useMemo(() => new Map(stocked.map(({ slug, productPhoto }) => [slug, productPhoto])), [stocked]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const tile = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        key={columns}
        data={categories}
        keyExtractor={(category) => category.id}
        numColumns={columns}
        columnWrapperStyle={[styles.row, { paddingHorizontal: pad }]}
        contentContainerStyle={{ paddingBottom: bottom + 32 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <CategoryTile category={item} photo={photos.get(item.slug)} width={tile} />}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
        ListHeaderComponent={
          <View style={styles.top}>
            <View style={styles.intro}>
              <PageIntro
                title="All categories"
                message={categories.length ? `${categories.length} categories across every store on ODOS.` : undefined}
                inset={pad}
              />
            </View>
            <IconButton icon="search" label="Search" onPress={() => router.push("/(root)/screens/search")} style={{ marginRight: pad - 12 }} />
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading categories" style={[styles.waiting, { paddingHorizontal: pad }]}>
              {Array.from({ length: columns * 3 }, (_, index) => (
                <CardSkeleton key={index} width={tile} ratio={4 / 3} />
              ))}
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : (
            <EmptyState icon="layout-grid" title="No categories yet" message="They will appear here as vendors list their products." />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { flexDirection: "row", alignItems: "flex-start", paddingTop: 8 },
  intro: { flex: 1 },
  row: { gap: PRODUCT_CARD_GAP_X, marginBottom: 24 },
  photo: { aspectRatio: 4 / 3, borderRadius: radius.lg },
  name: { marginTop: 10 },
  waiting: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: 24 },
});
