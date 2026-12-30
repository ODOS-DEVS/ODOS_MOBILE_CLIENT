import { ProductTile } from "@/components/cards/ProductTile";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import SearchField from "@/components/search/SearchField";
import { Button, CardSkeleton, Chip, ChipRow, EmptyState, ErrorState, haptic, Icon, IconButton, Media, Press, Skeleton, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useCatalogProducts } from "@/hooks/useCatalog";
import { useAisles, type StockedCategory } from "@/hooks/useStockedCategories";
import { useResponsive } from "@/styles/responsive";
import { readDevice, writeDevice } from "@/utils/deviceStorage";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React, { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const RAIL = 88;
/** Whether the side list was folded away, for next time. */
const FOLDED = "odos-categories-folded";
const GAP = 10;
/** Enough to show what a department is like. The rest are on its own page. */
const SHOWN = 12;

/** One department in the list down the side. */
function Department({ category, selected, onPress }: { category: StockedCategory; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Press
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={category.title}
      sink={0.96}
      onPress={() => {
        if (selected) return;
        haptic.tap();
        onPress();
      }}
      style={[styles.department, { backgroundColor: selected ? colors.background : "transparent" }]}
    >
      {selected ? <View style={[styles.mark, { backgroundColor: colors.accent }]} /> : null}
      <Media source={category.imageUrl ?? category.productPhoto} name={initialsFrom(category.title)} width={44} style={styles.round} />
      <Txt variant="caption" weight={selected ? "bold" : "medium"} color={selected ? "foreground" : "muted"} align="center" numberOfLines={2} maxFontSizeMultiplier={1.2}>
        {category.title}
      </Txt>
    </Press>
  );
}

/** What is in the chosen department: its types, then some of its products. */
function Inside({ category, width, bleed }: { category: StockedCategory; width: number; /** The space to its left, which the row of types scrolls over. */ bleed: number }) {
  const { colors } = useTheme();
  const { products, isLoading, problem, refresh } = useCatalogProducts({ category: category.slug, limit: SHOWN });
  const columns = Math.max(2, Math.floor(width / 190));
  const tile = Math.floor((width - GAP * (columns - 1)) / columns);
  const types = category.subcategories ?? [];
  return (
    <>
      <Press onPress={() => openCategory(category)} accessibilityRole="link" hitSlop={2} accessibilityLabel={`${category.title}. See all`} style={styles.title}>
        <Txt variant="heading" numberOfLines={2} style={styles.grow}>
          {category.title}
        </Txt>
        <Txt variant="label" color="muted">
          See all
        </Txt>
        <Icon name="chevron-right" size={15} color={colors.muted} />
      </Press>
      {types.length ? (
        <ChipRow inset={bleed} style={[styles.kinds, { marginLeft: -bleed }]}>
          {types.map((name) => (
            <Chip
              key={name}
              label={name}
              onPress={() => router.push({ pathname: "/(root)/screens/categories/[slug]", params: { slug: category.slug, title: category.title, subcategory: name } })}
              style={styles.type}
            />
          ))}
        </ChipRow>
      ) : null}
      {problem && !products.length ? (
        <ErrorState compact error={problem} onRetry={() => void refresh()} />
      ) : (
        <View style={styles.grid}>
          {isLoading
            ? Array.from({ length: columns * 2 }, (_, index) => <CardSkeleton key={index} width={tile} />)
            : products.map((product) => (
                <ProductTile
                  key={product.id}
                  product={product}
                  width={tile}
                  hideSeller
                  onPress={() => openProductDetail(product, { sourceScreen: "categories", storeId: product.storeId })}
                />
              ))}
        </View>
      )}
      {products.length >= SHOWN ? <Button full variant="outline" label="See all" accessibilityLabel={`See all ${category.title}`} onPress={() => openCategory(category)} /> : null}
    </>
  );
}

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad } = useResponsive();
  const bottom = useTabBarContentInsetFromContext();
  const { aisles, empty, isLoading, problem, refresh } = useAisles();
  const [chosen, setChosen] = useState<string | null>(null);
  const [folded, setFolded] = useState(() => readDevice(FOLDED) === "1");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const category = aisles.find(({ slug }) => slug === chosen) ?? aisles[0];
  const room = folded ? width - pad * 2 : width - RAIL - 12 - pad;

  const fold = () => {
    haptic.tap();
    writeDevice(FOLDED, folded ? "0" : "1");
    setFolded(!folded);
  };

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.search, { paddingLeft: pad - 10, paddingRight: pad }]}>
        <IconButton
          icon="panel-left"
          label={folded ? "Show the category list" : "Hide the category list"}
          onPress={fold}
        />
        <View style={styles.grow}>
          <SearchField embedded placeholder="Search products" onPress={() => router.push("/(root)/screens/search")} />
        </View>
      </View>
      {folded && aisles.length ? (
        <ChipRow inset={pad} style={styles.across}>
          {aisles.map((item) => (
            <Chip key={item.id} label={item.title} selected={item.id === category?.id} onPress={() => setChosen(item.slug)} />
          ))}
        </ChipRow>
      ) : null}
      {isLoading ? (
        <View accessibilityLabel="Loading categories" style={[styles.waiting, { paddingHorizontal: pad }]}>
          <Skeleton height={28} width="60%" />
          <Skeleton height={320} />
        </View>
      ) : problem && !aisles.length ? (
        <ErrorState error={problem} onRetry={() => void refresh()} />
      ) : !category ? (
        <EmptyState icon="layout-grid" title="No categories yet" message="They will appear here as shops list their products." />
      ) : (
        <View style={styles.body}>
          {folded ? null : (
            <ScrollView
              accessibilityRole="tablist"
              showsVerticalScrollIndicator={false}
              style={[styles.rail, { backgroundColor: colors.surfaceMuted }]}
              contentContainerStyle={{ paddingBottom: bottom }}
            >
              {aisles.map((item) => (
                <Department key={item.id} category={item} selected={item.id === category.id} onPress={() => setChosen(item.slug)} />
              ))}
            </ScrollView>
          )}
          <ScrollView
            // Another department starts at its top.
            key={category.slug}
            showsVerticalScrollIndicator={false}
            style={styles.grow}
            contentContainerStyle={[styles.inside, { paddingLeft: folded ? pad : 12, paddingRight: pad, paddingBottom: bottom + 16 }]}
            refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
          >
            <Inside category={category} width={room} bleed={folded ? pad : 12} />
            {empty.length && category === aisles[aisles.length - 1] ? (
              <View style={styles.soon}>
                <Txt variant="label" accessibilityRole="header">
                  Waiting for their first seller
                </Txt>
                <View style={styles.types}>
                  {empty.map((item) => (
                    <Chip key={item.id} label={item.title} onPress={() => openCategory(item)} style={styles.type} />
                  ))}
                </View>
              </View>
            ) : null}
          </ScrollView>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  grow: { flex: 1 },
  across: { marginBottom: 8 },
  search: { flexDirection: "row", alignItems: "center", gap: 4, paddingTop: 6, paddingBottom: 10 },
  waiting: { gap: 14 },
  body: { flex: 1, flexDirection: "row" },
  rail: { width: RAIL, flexGrow: 0, flexShrink: 0 },
  department: { alignItems: "center", justifyContent: "center", gap: 5, minHeight: 86, paddingHorizontal: 6, paddingVertical: 10 },
  mark: { position: "absolute", left: 0, top: 24, bottom: 24, width: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  round: { width: 44, height: 44, borderRadius: 22 },
  inside: { gap: 12, paddingTop: 4 },
  title: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 40 },
  types: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  // Out to the edges of this side of the page.
  kinds: { marginRight: -20 },
  type: { minHeight: 32, paddingHorizontal: 11 },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: GAP, rowGap: 16 },
  soon: { gap: 10, marginTop: 16 },
});
