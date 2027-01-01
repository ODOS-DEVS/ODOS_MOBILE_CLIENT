import StoreCard, { closedWords } from "@/components/cards/StoreCard";
import SearchField from "@/components/search/SearchField";
import { canDrawMap, StoresMap } from "@/components/store/StoreLocationExperience";
import { CardSkeleton, Chip, ChipRow, EmptyState, ErrorState, IconButton, ScreenHeader, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useStores, type StoreItem } from "@/hooks/useCommerce";
import { NEARBY_PROBLEM, useNearby } from "@/hooks/useNearby";
import { PRODUCT_CARD_GAP_X, useResponsive } from "@/styles/responsive";
import { formatDistanceKm, hasStoreCoordinates, sortStoresByDistance } from "@/utils/location";
import { queryMatchesSearchableText } from "@/utils/searchMatching";
import { router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

const shopsWord = (count: number) => `${count} ${count === 1 ? "shop" : "shops"}`;

const freeDelivery = ({ deliveryFeeFrom, deliveryBadge }: StoreItem) => deliveryFeeFrom === 0 || deliveryBadge === "Free delivery";

/** Shops on the map, with the same shops as cards to swipe through. The two follow each other. */
function OnTheMap({ stores, inset, width }: { stores: Shown[]; inset: number; width: number }) {
  const [chosen, setChosen] = useState(stores[0]?.store.id);
  const cards = useRef<FlatList<Shown>>(null);
  const placed = useMemo(() => stores.filter(({ store }) => hasStoreCoordinates(store.latitude, store.longitude)), [stores]);
  const card = Math.min(260, width * 0.66);
  const step = card + PRODUCT_CARD_GAP_X;
  if (!placed.length) return <EmptyState icon="map-pin-off" title="None of these are on the map" message="These shops haven’t shared where they are. See them in the list." />;
  return (
    <View style={styles.screen}>
      <StoresMap
        stores={placed.map(({ store }) => store)}
        chosenId={chosen}
        onPick={(id) => {
          setChosen(id);
          cards.current?.scrollToOffset({ offset: placed.findIndex(({ store }) => store.id === id) * step });
        }}
      />
      <FlatList
        ref={cards}
        horizontal
        data={placed}
        keyExtractor={({ store }) => store.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        style={styles.cards}
        contentContainerStyle={{ gap: PRODUCT_CARD_GAP_X, paddingHorizontal: inset, paddingBottom: 28 }}
        onMomentumScrollEnd={({ nativeEvent }) => setChosen(placed[Math.min(placed.length - 1, Math.round(nativeEvent.contentOffset.x / step))]?.store.id)}
        renderItem={({ item }) => <StoreCard store={item.store} distance={item.distance} width={card} />}
      />
    </View>
  );
}

type Shown = { store: StoreItem; distance: string | null };

/** Every shop, to search, narrow, sort by how near it is, or see on the map. */
export default function StoresScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad, isTablet } = useResponsive();
  const { stores, isLoading, problem, refresh } = useStores({});
  const { coords, state, find, forget } = useNearby();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>();
  const [open, setOpen] = useState(false);
  const [free, setFree] = useState(false);
  const [onMap, setOnMap] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const columns = isTablet ? 2 : 1;
  const card = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);

  // The names shops gave themselves, most common first.
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { category: name } of stores) if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [stores]);

  const shown = useMemo<Shown[]>(() => {
    const kept = stores.filter(
      (store) =>
        (!category || store.category === category) &&
        (!open || !closedWords(store)) &&
        (!free || freeDelivery(store)) &&
        (!query.trim() || queryMatchesSearchableText(query, [store.title, store.category, store.city].filter(Boolean).join(" "))),
    );
    return coords
      ? sortStoresByDistance(kept, coords).map(({ store, distanceKm }) => ({ store, distance: formatDistanceKm(distanceKm) }))
      : kept.map((store) => ({ store, distance: null }));
  }, [category, coords, free, open, query, stores]);

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };
  const clear = () => {
    setQuery("");
    setCategory(undefined);
    setOpen(false);
    setFree(false);
  };

  const narrow = (
    <ChipRow inset={pad} style={styles.chips}>
      <Chip
        label={state === "finding" ? "Finding you…" : "Near me"}
        icon="locate-fixed"
        selected={Boolean(coords)}
        onPress={() => (coords ? forget() : void find())}
      />
      <Chip label="Open now" selected={open} onPress={() => setOpen(!open)} />
      {stores.some(freeDelivery) ? <Chip label="Free delivery" selected={free} onPress={() => setFree(!free)} /> : null}
      {categories.length > 1
        ? categories.map(([name, count]) => (
            <Chip key={name} label={name} count={count} selected={name === category} onPress={() => setCategory(name === category ? undefined : name)} />
          ))
        : null}
    </ChipRow>
  );
  const header = (
    <ScreenHeader
      title="Shops"
      subtitle={shown.length ? `${shopsWord(shown.length)}${coords ? ", nearest first" : ""}` : undefined}
      actions={
        <>
          {canDrawMap() ? <IconButton icon={onMap ? "list" : "map"} label={onMap ? "Show as a list" : "Show on the map"} onPress={() => setOnMap(!onMap)} /> : null}
          <IconButton icon="bookmark-outline" label="Saved shops" onPress={() => router.push("/(root)/screens/saved-stores")} />
        </>
      }
    />
  );

  if (onMap) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        {header}
        {narrow}
        <OnTheMap key={`${category} ${open} ${free}`} stores={shown} inset={pad} width={width} />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {header}
      <FlatList
        key={columns}
        data={shown}
        keyExtractor={({ store }) => store.id}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? styles.row : undefined}
        contentContainerStyle={[styles.list, { paddingHorizontal: pad }]}
        ItemSeparatorComponent={Space}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={columns * 5}
        windowSize={7}
        renderItem={({ item }) => <StoreCard store={item.store} distance={item.distance} width={card} ratio={WIDE} />}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
        ListHeaderComponent={
          <>
            <SearchField embedded value={query} onChangeText={setQuery} placeholder="Search shops" />
            {/* The chips run to the edges of the screen, past the list's own margin. */}
            <View style={{ marginHorizontal: -pad }}>{narrow}</View>
            {state === "denied" || state === "failed" ? (
              <Txt variant="small" color="muted" accessibilityLiveRegion="polite" style={styles.problem}>
                {NEARBY_PROBLEM[state]}
              </Txt>
            ) : null}
          </>
        }
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading shops" style={styles.waiting}>
              {Array.from({ length: columns * 3 }, (_, index) => (
                <CardSkeleton key={index} width={card} ratio={WIDE} />
              ))}
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : query || category || open || free ? (
            <EmptyState icon="search-x" title="No shops match that" message="Check the spelling, or look through all of them." action={{ label: "Show all shops", onPress: clear }} />
          ) : (
            <EmptyState icon="store" title="No shops yet" message="Shops will appear here as they open." />
          )
        }
      />
    </View>
  );
}

/** Covers as wide as the page, kept low so three shops fit on a screen. */
const WIDE = 2.6;
const Space = () => <View style={styles.space} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingTop: 4, paddingBottom: 96 },
  row: { gap: PRODUCT_CARD_GAP_X },
  space: { height: 14 },
  chips: { marginTop: 10, marginBottom: 14 },
  problem: { marginBottom: 12 },
  cards: { flexGrow: 0, position: "absolute", left: 0, right: 0, bottom: 0 },
  waiting: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: 14 },
});
