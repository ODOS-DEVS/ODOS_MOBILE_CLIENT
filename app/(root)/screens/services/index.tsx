import ServiceCard, { ServiceCardSkeleton } from "@/components/cards/ServiceCard";
import { ServiceFilterSheet, ServiceSortSheet } from "@/components/services/ServiceFilterSheet";
import { ServiceRail } from "@/components/services/ServiceRail";
import { ServiceSearchBox } from "@/components/services/ServiceSearchBox";
import { Steps } from "@/components/services/Steps";
import { TradeDirectory } from "@/components/services/TradeDirectory";
import { TradeTabs } from "@/components/services/TradeTabs";
import { Button, Chip, EmptyState, ErrorState, Icon, Press, Rule, ScreenHeader, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSaveServiceSearch, useServiceBrowse, useServiceCategories, useServiceList } from "@/hooks/useServices";
import { useResponsive } from "@/styles/responsive";
import type { ServiceSort, ServiceSummary } from "@/types/service";
import { countByCategory } from "@/utils/serviceTrades";
import { chosenOption, countFilters, FACETS, NO_FILTERS, SERVICE_SORTS, type ServiceFilters } from "@/utils/serviceFilters";
import { classifyFetchError } from "@/utils/fetchCache";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Fewer than this and the page also shows how booking works and every trade. */
const FEW = 6;
const RAILS_FROM = 12;

const HOW = [
  { title: "Choose a provider", body: "Compare their past work, packages and prices, and read reviews left by customers who booked through ODOS." },
  { title: "Book and pay ODOS", body: "Pick a time or ask for a quote. When you pay, the money is held by ODOS, not sent to the provider." },
  {
    title: "Confirm the work is done",
    body: "The provider is paid once you confirm, or 48 hours after they mark the job complete. If it doesn’t go ahead, you’re refunded to your ODOS wallet.",
  },
];

type Params = { q?: string; category_id?: string; category?: string; city?: string; min_price?: string; max_price?: string; min_rating?: string; sort?: string };
const number = (value?: string) => (value && Number.isFinite(Number(value)) ? Number(value) : null);

export default function ServicesScreen() {
  const params = useLocalSearchParams<Params>();
  // Opened again from another link, such as a saved search, it starts from that link.
  return <Services key={JSON.stringify([params.q, params.category_id, params.category, params.city, params.min_price, params.max_price, params.min_rating, params.sort])} given={params} />;
}

function Services({ given }: { given: Params }) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const { horizontalPadding } = useResponsive();
  const { bottom } = useSafeAreaInsets();
  const list = useRef<FlatList<ServiceSummary>>(null);
  const resultsAt = useRef(0);

  const [category, setCategory] = useState<string | null>(given.category_id ?? given.category ?? null);
  const [typed, setTyped] = useState(given.q ?? "");
  const [query, setQuery] = useState(given.q ?? "");
  const [place, setPlace] = useState(given.city ?? "");
  const [filters, setFilters] = useState<ServiceFilters>({
    ...NO_FILTERS,
    minPrice: number(given.min_price),
    maxPrice: number(given.max_price),
    minRating: number(given.min_rating),
  });
  const [sort, setSort] = useState<ServiceSort>(SERVICE_SORTS.find((option) => option.value === given.sort)?.value ?? "relevance");
  const [sheet, setSheet] = useState<"filters" | "sort" | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const { categories, problem: tradesProblem, refresh: refreshTrades } = useServiceCategories();
  const { services: everything } = useServiceList();
  const search = useMemo(() => ({ q: query, categoryId: category, city: place, ...filters, sort }), [category, filters, place, query, sort]);
  const results = useServiceBrowse(search);
  const counts = useMemo(() => countByCategory(categories, everything), [categories, everything]);

  const chosen = countFilters(filters);
  const browsing = Boolean(query || category || place || chosen);
  const current = categories.find((item) => item.id === category) ?? null;
  const { items, total } = results;

  const saveFilters: Record<string, string> = {};
  if (category) saveFilters.category_id = category;
  if (place) saveFilters.city = place;
  if (filters.minPrice !== null) saveFilters.min_price = String(filters.minPrice);
  if (filters.maxPrice !== null) saveFilters.max_price = String(filters.maxPrice);
  if (filters.minRating !== null) saveFilters.min_rating = String(filters.minRating);
  if (sort !== "relevance") saveFilters.sort = sort;
  const saving = useSaveServiceSearch(query, saveFilters);

  const clear = () => {
    setTyped("");
    setQuery("");
    setPlace("");
    setCategory(null);
    setFilters(NO_FILTERS);
  };
  const offer = () => router.push((user?.vendorStatus === "approved" ? "/vendor/services" : "/vendor/apply") as never);

  const columns = width >= 1000 ? 3 : width >= 600 ? 2 : 1;
  const topRated = items.filter((item) => item.rating !== null && item.reviewCount > 0).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 10);
  const instant = items.filter((item) => item.bookingType === "instant").slice(0, 10);
  const showRails = !browsing && total >= RAILS_FROM;
  const heading = current?.title ?? (query ? `Results for “${query}”` : browsing ? "Matching services" : "All services");

  const chips = [
    query ? { key: "q", label: `“${query}”`, off: () => { setTyped(""); setQuery(""); } } : null,
    place ? { key: "city", label: `In ${place}`, off: () => setPlace("") } : null,
    ...FACETS.map((facet) => {
      const option = chosenOption(filters, facet);
      return option ? { key: facet.id, label: option.label, off: () => setFilters({ ...filters, ...facet.reset }) } : null;
    }),
  ].filter((chip) => chip !== null);

  if (results.error && tradesProblem && classifyFetchError(results.error) !== "network") {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title="Services" />
        <EmptyState
          icon="wrench"
          title="Services aren’t open yet"
          message="The ODOS services marketplace isn’t available right now. In the meantime you can shop products from local vendors."
          action={{ label: "Browse products", onPress: () => router.replace("/(root)/(tabs)") }}
        />
      </View>
    );
  }

  const inset = { paddingHorizontal: horizontalPadding };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Services" />
      <FlatList
        ref={list}
        key={columns}
        data={items}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottom + 40 }}
        columnWrapperStyle={columns > 1 ? [styles.columns, inset] : undefined}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.muted}
            onRefresh={() => {
              setRefreshing(true);
              void Promise.all([results.refresh(), refreshTrades()]).finally(() => setRefreshing(false));
            }}
          />
        }
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (!results.moreFailed) void results.loadMore();
        }}
        ListHeaderComponent={
          <View>
            <View style={[inset, styles.intro]}>
              <Txt variant="title">Hire local professionals</Txt>
              <Txt color="muted">Repairs, cleaning, events, beauty, lessons and more, from providers who list their work, prices and reviews on ODOS.</Txt>
              <View style={styles.search}>
                <ServiceSearchBox query={typed} onQuery={setTyped} place={place} onPlace={setPlace} />
              </View>
              <View style={styles.held}>
                <Icon name="shield-check" size={18} color={colors.success} />
                <Txt variant="small" color="muted" style={styles.fill}>
                  You pay ODOS, not the provider. We hold the money until you confirm the work is done.
                </Txt>
              </View>
            </View>

            <TradeTabs categories={categories} selected={category} onSelect={setCategory} inset={horizontalPadding} />

            {showRails && topRated.length >= 4 ? (
              <View style={styles.rail}>
                <ServiceRail title="Highly rated" description="Providers customers rated well after booking." services={topRated} inset={horizontalPadding} />
              </View>
            ) : null}
            {showRails && instant.length >= 4 ? (
              <View style={styles.rail}>
                <ServiceRail title="Book instantly" description="Pick a time and it is held straight away." services={instant} inset={horizontalPadding} showBooking={false} />
              </View>
            ) : null}

            <View
              style={[inset, styles.results]}
              onLayout={(event) => {
                resultsAt.current = event.nativeEvent.layout.y;
              }}
            >
              <View style={styles.tools}>
                <Chip icon="sliders-horizontal" label="Filters" count={chosen || undefined} onPress={() => setSheet("filters")} />
                <Chip icon="arrow-up-down" label={SERVICE_SORTS.find((option) => option.value === sort)!.label} onPress={() => setSheet("sort")} style={styles.shrink} />
              </View>
              <View style={styles.head}>
                <Txt variant="heading" style={styles.fill}>
                  {heading}
                </Txt>
                {browsing ? (
                  <Button
                    size="sm"
                    variant="outline"
                    icon={saving.isSaved ? "bookmark-check" : "bookmark-plus"}
                    label={saving.isSaved ? "Saved" : "Save search"}
                    disabled={saving.isSaved}
                    loading={saving.isSaving}
                    onPress={() => void saving.save()}
                  />
                ) : null}
              </View>
              {results.isLoading || results.error ? null : (
                <Txt variant="label" weight="regular" color="muted" accessibilityLiveRegion="polite">
                  {`${total} ${total === 1 ? "service" : "services"}${place ? ` in ${place}` : ""}`}
                </Txt>
              )}
              {chips.length ? (
                <View style={styles.chips}>
                  {chips.map((chip) => (
                    <Chip key={chip.key} label={chip.label} onRemove={chip.off} />
                  ))}
                  {chips.length > 1 ? <Button size="sm" variant="ghost" label="Clear all" onPress={clear} /> : null}
                </View>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[columns === 1 ? inset : styles.cell, styles.card, { opacity: results.isStale ? 0.55 : 1 }]}>
            <ServiceCard service={item} />
          </View>
        )}
        ListEmptyComponent={
          results.error ? (
            <ErrorState error={results.error} onRetry={() => void results.refresh()} />
          ) : results.isLoading || results.isStale ? (
            <View accessibilityLabel="Loading services" style={[inset, styles.loading]}>
              <ServiceCardSkeleton />
              <ServiceCardSkeleton />
            </View>
          ) : browsing ? (
            <EmptyState
              compact
              icon="search"
              title="No services match"
              message={
                place
                  ? `Nothing listed${current ? ` under ${current.title}` : ""} covers ${place} with these filters yet. Try a nearby town, a broader trade, or fewer filters.`
                  : "Try different words, a broader trade, or fewer filters."
              }
              action={{ label: "Clear search and filters", variant: "outline", onPress: clear }}
            />
          ) : (
            <EmptyState
              compact
              icon="wrench"
              title="No services are listed yet"
              message="Providers are still joining ODOS. If you do this kind of work, you can list it and take bookings here."
              action={{ label: "Offer your services", variant: "outline", onPress: offer }}
            />
          )
        }
        ListFooterComponent={
          <View>
            {results.isLoadingMore ? <ActivityIndicator color={colors.muted} style={styles.more} /> : null}
            {results.moreFailed ? (
              <Press onPress={() => void results.loadMore()} style={styles.more}>
                <Txt variant="label" align="center">
                  More services couldn’t be loaded. Try again.
                </Txt>
              </Press>
            ) : null}
            {!results.isLoading && !results.hasMore && (!browsing || total < FEW) ? (
              <View style={[inset, styles.after]}>
                <View style={styles.how}>
                  <Txt variant="heading">How booking works</Txt>
                  <Steps steps={HOW} />
                </View>
                <TradeDirectory
                  categories={categories}
                  counts={counts}
                  onSelect={(id) => {
                    setCategory(id);
                    list.current?.scrollToOffset({ offset: Math.max(0, resultsAt.current - 12), animated: true });
                  }}
                />
              </View>
            ) : null}
            {results.isLoading ? null : (
              <View style={[inset, styles.join]}>
                <Rule />
                <Txt variant="subheading" style={styles.joinTitle}>
                  Do you do this work?
                </Txt>
                <Txt variant="label" weight="regular" color="muted">
                  List your trade and take bookings on ODOS. Already run a shop here? Add services alongside your products from the same account.
                </Txt>
                <Button label="Offer your services" variant="outline" onPress={offer} style={styles.joinButton} />
              </View>
            )}
          </View>
        }
      />
      <ServiceFilterSheet open={sheet === "filters"} onClose={() => setSheet(null)} filters={filters} onChange={setFilters} total={total} />
      <ServiceSortSheet open={sheet === "sort"} onClose={() => setSheet(null)} sort={sort} onSort={setSort} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  intro: { gap: 8, paddingTop: 8, paddingBottom: 26 },
  search: { marginTop: 10 },
  held: { flexDirection: "row", gap: 8, marginTop: 4 },
  rail: { marginTop: 32 },
  results: { paddingTop: 20, paddingBottom: 18, gap: 8 },
  tools: { flexDirection: "row", gap: 8, marginBottom: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 6 },
  columns: { gap: 16 },
  cell: { flex: 1 },
  card: { marginBottom: 30 },
  loading: { gap: 30 },
  more: { minHeight: 56, justifyContent: "center" },
  after: { gap: 44, paddingTop: 20 },
  how: { gap: 18 },
  join: { paddingTop: 40 },
  joinTitle: { marginTop: 24, marginBottom: 4 },
  joinButton: { alignSelf: "flex-start", marginTop: 14 },
});
