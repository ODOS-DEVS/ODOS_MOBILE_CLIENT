import { FilterBar } from "@/components/catalog/FilterBar";
import { PageBar, PageIntro } from "@/components/catalog/PageIntro";
import { PageSection } from "@/components/catalog/PageSection";
import { ProductList } from "@/components/catalog/ProductList";
import { FlashClock } from "@/components/deals/FlashSaleCountdown";
import { ComingSales } from "@/components/deals/SaleEvents";
import { Chip, ChipRow, Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useFlashSaleEvents, useUpcomingFlashSaleEvents } from "@/hooks/useFlashSaleEvents";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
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

const unitsLeft = ({ flashSaleUnitsRemaining: left, flashSaleStockLimit: limit }: CatalogProductItem) =>
  typeof left === "number" && left > 0 ? { footer: <UnitsLeft left={left} limit={limit} /> } : {};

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

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <PageBar cloth={cloth.night} />
      <ProductList
        products={event ? products : NONE}
        isLoading={isLoading || (Boolean(event) && (pages.isLoading || (pages.isCollecting && !products.length)))}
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
        onRefresh={() => {
          void refresh();
          void coming.refresh();
          void pages.refresh();
        }}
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
              : { icon: "package-search", title: "Nothing in this sale yet", message: "Stores are still adding products." }
        }
        header={
          <>
            <PageIntro title={event?.title ?? "Flash sales"} message={event?.subtitle ?? undefined} inset={pad} cloth={cloth.night}>
              {event ? (
                <View style={styles.clock}>
                  <FlashClock endsAt={event.endsAt} />
                </View>
              ) : null}
            </PageIntro>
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
  events: { marginBottom: 16 },
  coming: { marginTop: 32 },
  clock: { marginTop: 10 },
  units: { gap: 5, marginTop: 8 },
  track: { height: 6, borderRadius: radius.full, overflow: "hidden" },
  gone: { height: 6, borderRadius: radius.full },
});
