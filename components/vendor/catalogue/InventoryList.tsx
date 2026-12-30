import { Chip, ChipRow, EmptyState, ErrorState, formatPrice, IconButton, Notice, Txt } from "@/components/ui";
import { MovementsSheet } from "@/components/vendor/catalogue/MovementsSheet";
import { StockRow } from "@/components/vendor/catalogue/StockRow";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { SellerSkeleton, useSellerBottom } from "@/components/vendor/SellerScreen";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useCatalogue } from "@/hooks/useCatalogue";
import { useStoreStore } from "@/stores/storeStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorProduct } from "@/types/store";
import { plural } from "@/utils/sellerFigures";
import { getVendorStockSignal, sortByRestockUrgency } from "@/utils/vendorInventoryIntelligence";
import { isLowStockProduct, isOutOfStockProduct } from "@/utils/vendorProductCatalog";
import { shareStockFile } from "@/utils/shareStockFile";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";

export type StockFilter = "all" | "low" | "out" | "reorder";

/** Stock counts, what sells fast enough to need more, and what each change was. */
export function InventoryList({ initialFilter = "all" }: { initialFilter?: StockFilter }) {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const bottom = useSellerBottom();
  const { showSuccessToast, showErrorToast } = useToast();
  const { session, products, complete, loading, error, performance, windowDays, isRefreshing, refresh } = useCatalogue();
  const patchStock = useStoreStore((state) => state.patchProductStock);
  const [filter, setFilter] = useState<StockFilter>(initialFilter);
  const [query, setQuery] = useState("");
  const [movements, setMovements] = useState(false);
  const [exporting, setExporting] = useState(false);

  const facts = useMemo(() => {
    const reorder = new Set<string>();
    const notes = new Map<string, string>();
    let units = 0;
    let value = 0;
    let low = 0;
    let out = 0;
    for (const product of products) {
      const signal = getVendorStockSignal(product, performance[product.id], windowDays);
      const count = Math.max(0, product.stock);
      units += count;
      value += count * product.price;
      if (isOutOfStockProduct(product)) out += 1;
      else if (isLowStockProduct(product)) low += 1;
      if (signal.urgency === "reorder_now" || signal.urgency === "reorder_soon") reorder.add(product.id);
      if (signal.unitsSold > 0) {
        const left = signal.daysOfCover !== null && product.stock > 0 ? `, about ${plural(Math.max(1, Math.round(signal.daysOfCover)), "day")} left` : "";
        const more = signal.suggestedReorder > 0 ? `. Order ${signal.suggestedReorder} more` : "";
        notes.set(product.id, `${signal.unitsSold} sold in ${windowDays} days${left}${more}`);
      }
    }
    return { reorder, notes, units, value, low, out };
  }, [performance, products, windowDays]);

  const rows = useMemo(() => {
    const words = query.trim().toLowerCase();
    const found = products.filter((product) => {
      if (filter === "low" && !isLowStockProduct(product)) return false;
      if (filter === "out" && !isOutOfStockProduct(product)) return false;
      if (filter === "reorder" && !facts.reorder.has(product.id)) return false;
      return !words || product.name.toLowerCase().includes(words);
    });
    return filter === "reorder" ? sortByRestockUrgency(found, performance, windowDays) : found.sort((a, b) => a.name.localeCompare(b.name));
  }, [facts.reorder, filter, performance, products, query, windowDays]);

  const save = useCallback(
    async (product: VendorProduct, stock: number) => {
      try {
        await patchStock(session, product.id, stock);
        showSuccessToast(`${product.name}: ${stock} in stock`);
        return true;
      } catch (failure) {
        showErrorToast(failure instanceof Error ? failure.message : "That count didn’t save. Try again.");
        return false;
      }
    },
    [patchStock, session, showErrorToast, showSuccessToast],
  );

  const download = async () => {
    setExporting(true);
    try {
      await shareStockFile(products, performance, windowDays);
    } catch (failure) {
      showErrorToast(failure instanceof Error ? failure.message : "The file couldn’t be made. Try again.");
    } finally {
      setExporting(false);
    }
  };

  if (!products.length && !complete) return error ? <ErrorState error={error} onRetry={() => void refresh()} /> : <SellerSkeleton />;
  if (!products.length) {
    return (
      <EmptyState
        icon="boxes"
        title="No products yet"
        message="Add your first product and its stock is kept here."
        action={{ label: "Add a product", onPress: () => router.push("/vendor/products/new" as never) }}
        style={styles.center}
      />
    );
  }

  const filters: { value: StockFilter; label: string; count: number }[] = [
    { value: "all", label: "All", count: products.length },
    { value: "out", label: "Out of stock", count: facts.out },
    { value: "low", label: "Running low", count: facts.low },
    { value: "reorder", label: "Buy more", count: facts.reorder.size },
  ];
  // A file missing products would be reconciled as if it were the whole shop.
  const canExport = complete && !error;

  return (
    <View style={styles.fill}>
      <FlatList
        data={rows}
        keyExtractor={(product) => product.id}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        initialNumToRender={10}
        windowSize={9}
        contentContainerStyle={{ paddingBottom: bottom }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} tintColor={colors.muted} colors={[colors.accent]} />}
        ListHeaderComponent={
          <View style={styles.head}>
            <View style={[styles.tools, { paddingHorizontal: horizontalPadding }]}>
              <View style={styles.fill}>
                <Txt variant={width < 360 ? "heading" : "title"} tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                  {formatPrice(facts.value)}
                </Txt>
                <Txt variant="small" color="muted" tabular>
                  {`of stock at today’s prices, ${plural(facts.units, "unit")}`}
                </Txt>
              </View>
              <IconButton icon="history" variant="soft" label="Stock movements" onPress={() => setMovements(true)} />
              <IconButton
                icon="download"
                variant="soft"
                label={canExport ? "Save stock as a spreadsheet" : "Save stock as a spreadsheet, waiting for all products to load"}
                disabled={!canExport || exporting}
                onPress={() => void download()}
              />
            </View>
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <SearchBox value={query} onChange={setQuery} label="Search stock" placeholder="Search products" />
            </View>
            <ChipRow inset={horizontalPadding}>
              {filters
                .filter(({ value, count }) => value === "all" || count > 0 || value === filter)
                .map(({ value, label, count }) => (
                  <Chip key={value} label={label} count={count} selected={filter === value} onPress={() => setFilter(value)} />
                ))}
            </ChipRow>
            {error ? (
              <View style={{ paddingHorizontal: horizontalPadding }}>
                <Notice tone="warning" message="We couldn’t read all your products, so these totals may be short. Pull down to try again." />
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon={query ? "search" : "badge-check"}
            title={query ? "No products match" : "Nothing here"}
            message={query ? "Try another word." : "Every product has enough stock for this list to be empty."}
          />
        }
        ListFooterComponent={
          loading && !complete ? (
            <Txt variant="small" color="muted" align="center" style={styles.foot}>
              Loading the rest of your products
            </Txt>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: horizontalPadding }}>
            <StockRow product={item} note={facts.notes.get(item.id) ?? null} onSave={save} />
          </View>
        )}
      />
      <MovementsSheet open={movements} onClose={() => setMovements(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, justifyContent: "center" },
  head: { gap: 14, paddingTop: 4, paddingBottom: 6 },
  tools: { flexDirection: "row", alignItems: "center", gap: 8 },
  foot: { paddingVertical: 20 },
});
