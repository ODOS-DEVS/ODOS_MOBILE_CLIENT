import ServiceCard, { ServiceCardSkeleton } from "@/components/cards/ServiceCard";
import { ServiceFilterSheet } from "@/components/services/ServiceFilterSheet";
import { ProviderRail, ServiceRail } from "@/components/services/ServiceRail";
import { ServiceSearchBox } from "@/components/services/ServiceSearchBox";
import { Steps } from "@/components/services/Steps";
import { TradeChips, TradeGrid } from "@/components/services/TradeGrid";
import { Button, Chip, EmptyState, ErrorState, Icon, IconButton, ListRow, Press, RowGroup, ScreenHeader, Sheet, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSaveServiceSearch, useServiceBrowse, useServiceCategories, useServiceList } from "@/hooks/useServices";
import { PRODUCT_CARD_GAP_X, PRODUCT_CARD_GAP_Y, useResponsive } from "@/styles/responsive";
import type { ServiceSort, ServiceSummary } from "@/types/service";
import { countByCategory, groupTrades } from "@/utils/serviceTrades";
import { chosenOption, countFilters, FACETS, NO_FILTERS, SERVICE_SORTS, type ServiceFilters } from "@/utils/serviceFilters";
import { classifyFetchError } from "@/utils/fetchCache";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
  const { width: screen, horizontalPadding, responsiveColumns: columns } = useResponsive();
  const width = Math.floor((screen - horizontalPadding * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);
  const { bottom } = useSafeAreaInsets();
  const list = useRef<FlatList<ServiceSummary>>(null);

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
  const [sheet, setSheet] = useState<"filters" | "how" | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const { categories, problem: tradesProblem, refresh: refreshTrades } = useServiceCategories();
  const { services: everything } = useServiceList();
  const search = useMemo(() => ({ q: query, categoryId: category, city: place, ...filters, sort }), [category, filters, place, query, sort]);
  const results = useServiceBrowse(search);
  const groups = useMemo(() => groupTrades(categories), [categories]);
  const counts = useMemo(() => countByCategory(categories, everything), [categories, everything]);

  const chosen = countFilters(filters);
  const browsing = Boolean(query || category || place || chosen);
  // The kinds of work make way as soon as someone says what they want.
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
  const choose = (id: string | null) => {
    setCategory(id);
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };
  const offer = () => router.push((user?.vendorStatus === "approved" ? "/vendor/services" : "/vendor/apply") as never);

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
              <ServiceSearchBox query={typed} onQuery={setTyped} place={place} onPlace={setPlace} />
            </View>

            {current ? (
              <TradeChips groups={groups} current={current} counts={counts} onSelect={choose} inset={horizontalPadding} />
            ) : browsing ? null : (
              <View style={[inset, styles.trades]}>
                <TradeGrid groups={groups} counts={counts} onSelect={choose} />
                <Press sink={0.99} onPress={() => setSheet("how")} accessibilityHint="Explains how booking works" style={[styles.held, { borderColor: colors.line }]}>
                  <Icon name="shield-check" size={20} color={colors.accentInk} />
                  <Txt variant="small" weight="medium" style={styles.fill}>
                    ODOS holds your money until the job is done
                  </Txt>
                  <Icon name="chevron-right" size={16} color={colors.muted} />
                </Press>
              </View>
            )}

            {showRails && topRated.length >= 4 ? (
              <View style={styles.rail}>
                <ServiceRail title="Highly rated" services={topRated} inset={horizontalPadding} />
              </View>
            ) : null}
            {showRails && instant.length >= 4 ? (
              <View style={styles.rail}>
                <ServiceRail title="Book instantly" services={instant} inset={horizontalPadding} showBooking={false} />
              </View>
            ) : null}
            {browsing ? null : (
              <View style={styles.rail}>
                <ProviderRail title="Providers" services={everything} inset={horizontalPadding} />
              </View>
            )}

            <View style={[inset, styles.results]}>
              <View style={styles.head}>
                <Txt variant="heading" style={styles.fill}>
                  {heading}
                </Txt>
                {browsing ? (
                  <IconButton
                    icon={saving.isSaved ? "bookmark-check" : "bookmark-plus"}
                    variant="soft"
                    label={saving.isSaved ? "Search saved" : "Save this search"}
                    disabled={saving.isSaved || saving.isSaving}
                    onPress={() => void saving.save()}
                  />
                ) : null}
                <IconButton icon="sliders-horizontal" variant="soft" label="Sort and filter" count={chosen} onPress={() => setSheet("filters")} />
              </View>
              {results.isLoading || results.error ? null : (
                <Txt variant="small" color="muted" accessibilityLiveRegion="polite">
                  {`${total} ${total === 1 ? "service" : "services"}${place ? ` in ${place}` : ""}${sort === "relevance" ? "" : `, ${SERVICE_SORTS.find((option) => option.value === sort)!.label.toLowerCase()} first`}`}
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
          <View style={{ opacity: results.isStale ? 0.55 : 1 }}>
            <ServiceCard service={item} width={width} />
          </View>
        )}
        ListEmptyComponent={
          results.error ? (
            <ErrorState error={results.error} onRetry={() => void results.refresh()} />
          ) : results.isLoading || results.isStale ? (
            <View accessibilityLabel="Loading services" style={[inset, styles.loading]}>
              {Array.from({ length: columns * 2 }, (_, index) => (
                <ServiceCardSkeleton key={index} width={width} />
              ))}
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
            {results.isLoading ? null : (
              <View style={[inset, styles.join]}>
                <RowGroup>
                  <ListRow icon="briefcase" title="Offer your services" description="List the work you do and take bookings on ODOS" onPress={offer} />
                </RowGroup>
              </View>
            )}
          </View>
        }
      />
      <ServiceFilterSheet open={sheet === "filters"} onClose={() => setSheet(null)} filters={filters} onChange={setFilters} sort={sort} onSort={setSort} total={total} />
      <Sheet open={sheet === "how"} onClose={() => setSheet(null)} title="How booking works">
        <Steps steps={HOW} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { flex: 1 },
  intro: { paddingBottom: 8 },
  trades: { gap: 18, paddingTop: 4 },
  held: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 12, paddingVertical: 10 },
  rail: { marginTop: 26 },
  results: { paddingTop: 22, paddingBottom: 12, gap: 2 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 8 },
  columns: { gap: PRODUCT_CARD_GAP_X, marginBottom: PRODUCT_CARD_GAP_Y },
  loading: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: PRODUCT_CARD_GAP_Y },
  more: { minHeight: 56, justifyContent: "center" },
  join: { marginTop: 12 },
});
