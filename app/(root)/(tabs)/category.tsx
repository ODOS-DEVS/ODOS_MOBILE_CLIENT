import { Reveal } from "@/components/brand/Reveal";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { Chip, ChipRow, EmptyState, ErrorState, Icon, IconButton, Media, Press, Skeleton, Txt, type IconName } from "@/components/ui";
import { cloth, clothFor, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useAisles, type StockedCategory } from "@/hooks/useStockedCategories";
import { useResponsive } from "@/styles/responsive";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { router, type Href } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const GAP = 10;
const BIG = 188;

const DOORS: { label: string; icon: IconName; to: Href }[] = [
  { label: "Stores", icon: "store", to: "/(root)/screens/stores/stores" },
  { label: "Markets", icon: "map-pin", to: "/(root)/screens/market" },
  { label: "Deals", icon: "badge-percent", to: "/(root)/screens/deals" },
  { label: "New in", icon: "sparkles", to: "/(root)/screens/new-products" },
];

/** A piece of the wall. A big one has room to say what is inside. */
function Tile({ category, index, width, big }: { category: StockedCategory; index: number; width: number; big: boolean }) {
  const { fill, ink } = clothFor(category.slug, index);
  const height = big ? BIG : Math.round(Math.min(width * 1.06, 200));
  const window = Math.round(big ? BIG * 1.02 : height * 0.74);
  const inside = big ? category.subcategories?.slice(0, 3).join(", ") : undefined;
  return (
    <Press
      onPress={() => openCategory(category)}
      sink={0.97}
      accessibilityLabel={category.title}
      accessibilityHint="Opens the category"
      style={[styles.tile, { width, height, backgroundColor: fill }]}
    >
      <Media
        source={category.imageUrl ?? category.productPhoto}
        name={initialsFrom(category.title)}
        width={window}
        style={{ position: "absolute", right: -window * 0.14, bottom: -window * 0.16, width: window, height: window, borderRadius: window / 2 }}
      />
      <Txt
        variant={big ? "title" : "subheading"}
        weight="extrabold"
        accessibilityRole="none"
        numberOfLines={big ? 3 : 2}
        maxFontSizeMultiplier={1.25}
        style={[big ? styles.bigWords : styles.name, { color: ink }]}
      >
        {category.title}
      </Txt>
      {inside ? (
        <Txt variant="small" numberOfLines={3} maxFontSizeMultiplier={1.25} style={[styles.inside, { color: ink }]}>
          {inside}
        </Txt>
      ) : null}
    </Press>
  );
}

type Row = { key: string; start: number; items: StockedCategory[] };

/** One big, then two rows of small, and again. A lone tile at the end takes the whole row. */
function layRows(categories: StockedCategory[], columns: number): Row[] {
  const rows: Row[] = [];
  let at = 0;
  while (at < categories.length) {
    const size = rows.length % 3 === 0 ? 1 : columns;
    rows.push({ key: categories[at].id, start: at, items: categories.slice(at, at + size) });
    at += size;
  }
  return rows;
}

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad, responsiveColumns: columns } = useResponsive();
  const bottom = useTabBarContentInsetFromContext();
  const { aisles, empty, isLoading, problem, refresh } = useAisles();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const rows = useMemo(() => layRows(aisles, columns), [aisles, columns]);
  const full = width - pad * 2;

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={{ paddingBottom: bottom + 24 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: row, index }) => {
          const tile = (full - GAP * (row.items.length - 1)) / row.items.length;
          const wall = (
            <View style={[styles.row, { paddingHorizontal: pad }]}>
              {row.items.map((category, place) => (
                <Tile key={category.id} category={category} index={row.start + place} width={tile} big={row.items.length === 1} />
              ))}
            </View>
          );
          return index < 3 ? <Reveal order={index}>{wall}</Reveal> : wall;
        }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
        ListHeaderComponent={
          <>
            <View style={[styles.top, { paddingHorizontal: pad }]}>
              <Txt variant="title" style={styles.grow}>
                Aisles
              </Txt>
              <IconButton icon="search" variant="soft" label="Search" onPress={() => router.push("/(root)/screens/search")} />
            </View>
            <ChipRow inset={pad} style={styles.doors}>
              {DOORS.map(({ label, icon, to }) => (
                <Chip key={label} label={label} icon={icon} onPress={() => router.push(to)} />
              ))}
            </ChipRow>
          </>
        }
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading categories" style={[styles.waiting, { paddingHorizontal: pad }]}>
              <Skeleton height={BIG} round={radius.xl} />
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} width={(full - GAP) / 2} height={168} round={radius.xl} />
              ))}
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : empty.length ? null : (
            <EmptyState icon="layout-grid" title="No categories yet" message="They will appear here as vendors list their products." />
          )
        }
        ListFooterComponent={
          isLoading || problem ? null : (
            <View style={[styles.end, { paddingHorizontal: pad }]}>
              <Press
                sink={0.98}
                onPress={() => router.push("/(root)/screens/services" as Href)}
                accessibilityLabel="Book a service"
                style={[styles.services, { backgroundColor: cloth.night.fill }]}
              >
                <View style={styles.grow}>
                  <Txt variant="heading" accessibilityRole="none" style={{ color: cloth.night.ink }}>
                    Need someone for a job?
                  </Txt>
                  <Txt variant="small" style={{ color: cloth.night.ink }}>
                    Find people to hire, and pay through ODOS.
                  </Txt>
                </View>
                <View style={[styles.go, { backgroundColor: cloth.maize.fill }]}>
                  <Icon name="arrow-right" size={22} strokeWidth={2.6} color={cloth.maize.ink} />
                </View>
              </Press>
              {empty.length ? (
                <View style={styles.soon}>
                  <Txt variant="subheading" accessibilityRole="header">
                    Waiting for their first seller
                  </Txt>
                  <View style={styles.chips}>
                    {empty.map((category) => (
                      <Chip key={category.id} label={category.title} onPress={() => openCategory(category)} />
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  grow: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 12 },
  doors: { marginTop: 12, marginBottom: 18 },
  row: { flexDirection: "row", gap: GAP, marginBottom: GAP },
  tile: { borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden", padding: 16 },
  name: { fontSize: 17, lineHeight: 21, letterSpacing: -0.5 },
  bigWords: { width: "58%" },
  // Clear of the round photo beside it.
  inside: { width: "44%", marginTop: 6 },
  waiting: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  end: { gap: 32, marginTop: 14 },
  services: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: radius.xl, borderCurve: "continuous", padding: 20 },
  go: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  soon: { gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
