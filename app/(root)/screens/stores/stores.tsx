import StoreCard from "@/components/cards/StoreCard";
import { PageIntro } from "@/components/catalog/PageIntro";
import SearchField from "@/components/search/SearchField";
import { CardSkeleton, Chip, ChipRow, EmptyState, ErrorState, IconButton, ScreenHeader, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useStores } from "@/hooks/useCommerce";
import { NEARBY_PROBLEM, useNearby } from "@/hooks/useNearby";
import { PRODUCT_CARD_GAP_X, useResponsive } from "@/styles/responsive";
import { formatDistanceKm, sortStoresByDistance } from "@/utils/location";
import { queryMatchesSearchableText } from "@/utils/searchMatching";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

const storesWord = (count: number) => `${count} ${count === 1 ? "store" : "stores"}`;

/** Every shop, to search, narrow by what it sells, or sort by how near it is. */
export default function StoresScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad, responsiveColumns: columns } = useResponsive();
  const { stores, isLoading, problem, refresh } = useStores({});
  const { coords, state, find, forget } = useNearby();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const card = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);

  // The names shops gave themselves, most common first.
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { category: name } of stores) if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [stores]);

  const shown = useMemo(() => {
    const kept = stores.filter(
      (store) =>
        (!category || store.category === category) &&
        (!query.trim() || queryMatchesSearchableText(query, [store.title, store.category, store.city].filter(Boolean).join(" "))),
    );
    return coords
      ? sortStoresByDistance(kept, coords).map(({ store, distanceKm }) => ({ store, distance: formatDistanceKm(distanceKm) }))
      : kept.map((store) => ({ store, distance: null }));
  }, [category, coords, query, stores]);

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };
  const clear = () => {
    setQuery("");
    setCategory(undefined);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader actions={<IconButton icon="bookmark-outline" label="Saved stores" onPress={() => router.push("/(root)/screens/saved-stores")} />} />
      <FlatList
        key={columns}
        data={shown}
        keyExtractor={({ store }) => store.id}
        numColumns={columns}
        columnWrapperStyle={[styles.row, { paddingHorizontal: pad }]}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={columns * 4}
        windowSize={7}
        renderItem={({ item }) => <StoreCard store={item.store} distance={item.distance} width={card} />}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
        ListHeaderComponent={
          <>
            <PageIntro title="Stores" message="Every store on ODOS packs its own orders and sets its own delivery rates." inset={pad} />
            <View style={{ paddingHorizontal: pad }}>
              <SearchField embedded value={query} onChangeText={setQuery} placeholder="Search stores" />
            </View>
            <ChipRow inset={pad} style={styles.chips}>
              <Chip
                label={state === "finding" ? "Finding you…" : "Near me"}
                icon="locate-fixed"
                selected={Boolean(coords)}
                onPress={() => (coords ? forget() : void find())}
              />
              {categories.length > 1
                ? categories.map(([name, count]) => (
                    <Chip key={name} label={name} count={count} selected={name === category} onPress={() => setCategory(name === category ? undefined : name)} />
                  ))
                : null}
            </ChipRow>
            {state === "denied" || state === "failed" ? (
              <Txt variant="small" color="muted" accessibilityLiveRegion="polite" style={{ paddingHorizontal: pad, marginBottom: 12 }}>
                {NEARBY_PROBLEM[state]}
              </Txt>
            ) : null}
            {shown.length ? (
              <Txt variant="small" color="muted" style={{ paddingHorizontal: pad, marginBottom: 14 }}>
                {coords ? `${storesWord(shown.length)}, nearest first` : storesWord(shown.length)}
              </Txt>
            ) : null}
          </>
        }
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading stores" style={[styles.waiting, { paddingHorizontal: pad }]}>
              {Array.from({ length: columns * 3 }, (_, index) => (
                <CardSkeleton key={index} width={card} ratio={16 / 11} />
              ))}
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : query || category ? (
            <EmptyState icon="search-x" title="No stores match that" message="Check the spelling, or look through all of them." action={{ label: "Show all stores", onPress: clear }} />
          ) : (
            <EmptyState icon="store" title="No stores yet" message="Stores will appear here as they open." />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingBottom: 96 },
  row: { gap: PRODUCT_CARD_GAP_X, marginBottom: 26 },
  chips: { marginTop: 12, marginBottom: 14 },
  waiting: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: 26 },
});
