import { FilterBar } from "@/components/catalog/FilterBar";
import { PageSection } from "@/components/catalog/PageSection";
import { ProductList } from "@/components/catalog/ProductList";
import { FlashClock } from "@/components/deals/FlashSaleCountdown";
import { ComingSales } from "@/components/deals/SaleEvents";
import { Chip, ChipRow, Icon, ScreenHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { sellable, type CatalogProductItem } from "@/hooks/useCatalog";
import { useWhenOver } from "@/hooks/useCountdown";
import { useFlashSaleEvents, useUpcomingFlashSaleEvents } from "@/hooks/useFlashSaleEvents";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { countWords, showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { activeCount, needsEverything, type ProductFilters } from "@/utils/productFilters";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const FEW_LEFT = 10;

/** How much of the sale's stock has gone. The count is only said once it changes what someone would do. */
function UnitsLeft({ left, limit }: { left: number; limit?: number }) {
  const { colors } = useTheme();
  const few = left <= FEW_LEFT;
  if (!few && !limit) return null;
  return (
    <View style={styles.units}>
      {limit ? (
        <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
          <View style={[styles.gone, { backgroundColor: colors.accent, width: `${Math.min(100, Math.max(4, ((limit - left) / limit) * 100))}%` }]} />
        </View>
      ) : null}
      <Txt variant="small" weight={few ? "bold" : "medium"} color={few ? "accentInk" : "muted"} tabular>
        {few ? `Only ${left} left` : `${left} of ${limit} left`}
      </Txt>
    </View>
  );
}

const unitsLeft = (product: CatalogProductItem) => {
  const left = sellable(product);
  return product.flashSaleUnitsRemaining && left > 0 ? { footer: <UnitsLeft left={left} limit={product.flashSaleStockLimit} /> } : {};
};

/** One sale and what is in it. With several running, each has a chip. */
export default function FlashSalesScreen() {
  const params = useLocalSearchParams<{ event?: string }>();
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const { events, isLoading, problem, refresh } = useFlashSaleEvents();
  const coming = useUpcomingFlashSaleEvents();
  const { stores, freeStores } = useFilterStores();
  const [picked, setPicked] = useState(params.event);
  const [filters, setFilters] = useState<ProductFilters>({});
  const event = events.find(({ slug }) => slug === picked) ?? events[0];
  const everything = needsEverything(filters) || Boolean(filters.store);
  const pages = useInfiniteCatalogProducts({
    // The server reads `flash_event` only alongside this placement. Alone, it answers with every product.
    placement: "flash-sale",
    flashEvent: event?.slug,
    enabled: Boolean(event),
    pageSize: everything ? 100 : 20,
    everything,
  });
  const products = useFilteredProducts(pages.products, filters, freeStores);

  const refreshAll = () => {
    void refresh();
    void coming.refresh();
    void pages.refresh();
  };
  useWhenOver(event?.endsAt, refreshAll);
  // The next one starts on this page without a pull.
  useWhenOver(coming.events[0]?.startsAt, refreshAll);

  const waiting = isLoading || (Boolean(event) && (pages.isLoading || (pages.isCollecting && !products.length)));

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title={event?.title ?? "Flash sales"} subtitle={waiting || !event ? undefined : countWords(products.length, pages.hasMore)} />
      <ProductList
        products={event ? products : NONE}
        isLoading={waiting}
        isChanging={pages.isChanging}
        problem={problem ?? pages.problem}
        onRetry={() => {
          void refresh();
          void pages.retry();
        }}
        isLoadingMore={pages.isLoadingMore || pages.isCollecting}
        moreProblem={pages.moreProblem}
        onMore={() => void pages.loadMore()}
        isRefreshing={pages.isRefreshing}
        onRefresh={refreshAll}
        sourceScreen="flash_sales"
        extras={unitsLeft}
        empty={
          !event
            ? {
                icon: "zap",
                title: "No flash sale right now",
                message: coming.events.length ? "The next one is below. Set a reminder and be first in." : "When a sale starts, it will be here.",
                action: { label: "See all deals", onPress: () => router.push("/(root)/screens/deals") },
              }
            : activeCount(filters)
              ? {
                  icon: "search-x",
                  title: "Nothing matches those filters",
                  message: "Take a filter off to see more.",
                  action: { label: "Clear all filters", onPress: () => setFilters({ sort: filters.sort }) },
                }
              : { icon: "package-search", title: "Nothing in this sale yet", message: "Shops are still adding products." }
        }
        header={
          <>
            {event ? (
              <View style={[styles.clock, { marginHorizontal: pad, backgroundColor: colors.accentSoft }]}>
                <Icon name="zap" size={18} color={colors.accentInk} filled />
                <Txt variant="label" style={styles.words}>
                  {event.subtitle || "Flash sale"}
                </Txt>
                <View style={styles.ends}>
                  <Txt variant="small">Ends in</Txt>
                  <FlashClock endsAt={event.endsAt} />
                </View>
              </View>
            ) : null}
            {events.length > 1 ? (
              <ChipRow inset={pad} style={styles.events}>
                {events.map(({ id, slug, title }) => (
                  <Chip key={id} label={title} selected={slug === event?.slug} onPress={() => setPicked(slug)} />
                ))}
              </ChipRow>
            ) : null}
            {event && pages.products.length > 1 ? (
              <FilterBar
                filters={filters}
                onChange={setFilters}
                inset={pad}
                options={{ stores, onSale: false }}
                resultLabel={showWords(products.length, pages.hasMore)}
              />
            ) : null}
          </>
        }
        footer={
          coming.events.length ? (
            <View style={styles.coming}>
              <PageSection title="Coming up" description="Get a reminder just before they start." inset={pad}>
                <ComingSales events={coming.events} inset={pad} />
              </PageSection>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const NONE: CatalogProductItem[] = [];

const styles = StyleSheet.create({
  screen: { flex: 1 },
  events: { marginBottom: 10 },
  coming: { marginTop: 26 },
  clock: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.lg, borderCurve: "continuous", marginTop: 4, marginBottom: 14, paddingHorizontal: 14, paddingVertical: 10 },
  words: { flex: 1, minWidth: 0 },
  ends: { alignItems: "center", gap: 3 },
  units: { gap: 4, marginTop: 6 },
  track: { height: 4, borderRadius: radius.full, overflow: "hidden" },
  gone: { height: 4, borderRadius: radius.full },
});
