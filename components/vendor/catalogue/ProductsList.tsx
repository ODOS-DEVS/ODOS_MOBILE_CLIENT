import { BottomBar, Button, Chip, ChipRow, EmptyState, ErrorState, haptic, IconButton, Notice, Press, Sheet, Txt } from "@/components/ui";
import { ClothButton, ClothPanel } from "@/components/vendor/ClothPanel";
import { ProductActions } from "@/components/vendor/catalogue/ProductActions";
import { CountStepper } from "@/components/vendor/catalogue/CountStepper";
import { ProductRow } from "@/components/vendor/catalogue/ProductRow";
import { QuickEditSheet, type QuickEdit } from "@/components/vendor/catalogue/QuickEditSheet";
import { Choice, ChoiceGroup } from "@/components/vendor/orders/Choice";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { SellerSkeleton, useSellerBottom } from "@/components/vendor/SellerScreen";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useCatalogue } from "@/hooks/useCatalogue";
import { useStoreStore } from "@/stores/storeStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorProduct } from "@/types/store";
import { countByFilter, pickProducts, PRODUCT_FILTERS, PRODUCT_SORTS, type ProductFilter, type ProductSort } from "@/utils/sellerProducts";
import { plural } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

/** The most products the server changes in one request. */
const BULK = 50;
const add = () => router.push("/vendor/products/new" as never);

export function ProductsList({ initialFilter = "all" }: { initialFilter?: ProductFilter }) {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const bottom = useSellerBottom();
  const { showSuccessToast, showErrorToast, showInfoToast } = useToast();
  const { session, products, complete, loading, error, performance, isRefreshing, refresh } = useCatalogue();
  const bulkUpdate = useStoreStore((state) => state.bulkUpdateProducts);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ProductFilter>(initialFilter);
  const [sort, setSort] = useState<ProductSort>("recent");
  const [sorting, setSorting] = useState(false);
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState<VendorProduct | null>(null);
  const [edit, setEdit] = useState<QuickEdit | null>(null);
  const [editing, setEditing] = useState(false);
  const [counting, setCounting] = useState(false);
  const [count, setCount] = useState("10");

  const counts = useMemo(() => countByFilter(products), [products]);
  const rows = useMemo(() => pickProducts(products, { filter, sort, query, performance }), [filter, performance, products, query, sort]);
  const selecting = selected !== null;

  const toggle = useCallback((product: VendorProduct) => {
    haptic.tap();
    setSelected((now) => {
      const next = new Set(now ?? []);
      if (!next.delete(product.id)) next.add(product.id);
      return next.size ? next : null;
    });
  }, []);
  const open = useCallback(
    (product: VendorProduct) =>
      selecting ? toggle(product) : router.push({ pathname: "/vendor/products/new", params: { productId: product.id } } as never),
    [selecting, toggle],
  );

  const startEdit = useCallback((next: QuickEdit) => {
    setEdit(next);
    setEditing(true);
  }, []);

  /** The same change to everything selected. */
  const setAll = async (change: { status: "active" | "hidden" } | { stock: number }, words: string) => {
    const chosen = products.filter((product) => selected?.has(product.id));
    // The server refuses a whole batch over one product still under review.
    const ids = chosen.filter((product) => product.status !== "pending" && product.status !== "suspended").map((product) => product.id);
    const left = chosen.length - ids.length;
    if (!ids.length) {
      showInfoToast("Products under review or suspended can’t be changed until ODOS decides.");
      return;
    }
    setBusy(true);
    let saved = 0;
    try {
      for (let at = 0; at < ids.length; at += BULK) {
        const part = ids.slice(at, at + BULK);
        await bulkUpdate(session, { productIds: part, ...change });
        saved += part.length;
      }
      showSuccessToast(
        `${plural(saved, "product")} ${words}${left ? `. ${left} left out while ODOS reviews them` : ""}`,
      );
      setSelected(null);
    } catch (failure) {
      const reason = failure instanceof Error ? failure.message : "Try again.";
      showErrorToast(saved ? `${saved} of ${ids.length} changed. ${reason}` : reason);
    } finally {
      setBusy(false);
    }
  };

  if (!products.length && !complete) return error ? <ErrorState error={error} onRetry={() => void refresh()} /> : <SellerSkeleton />;
  if (!products.length) {
    return (
      <View style={{ paddingHorizontal: horizontalPadding, paddingTop: 12 }}>
        <ClothPanel tone="maize" title="Put your first product on sale" body="Take a photo, set a price and say how many you have. ODOS checks each product before shoppers see it.">
          <ClothButton tone="maize" icon="camera" label="Add a product" onPress={add} />
        </ClothPanel>
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <FlatList
        data={rows}
        keyExtractor={(product) => product.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={10}
        windowSize={9}
        contentContainerStyle={{ paddingBottom: selecting ? 24 : bottom }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refresh()} tintColor={colors.muted} colors={[colors.accent]} />}
        ListHeaderComponent={
          <View style={styles.head}>
            <View style={[styles.tools, { paddingHorizontal: horizontalPadding }]}>
              <SearchBox value={query} onChange={setQuery} label="Search products" placeholder="Search by name or category" style={styles.fill} />
              <IconButton icon="arrow-up-down" variant="soft" size={52} label={`Sort: ${PRODUCT_SORTS.find((entry) => entry.value === sort)!.label}`} onPress={() => setSorting(true)} />
            </View>
            <ChipRow inset={horizontalPadding}>
              {PRODUCT_FILTERS.filter(({ value }) => value === "all" || counts[value] > 0 || value === filter).map(({ value, label }) => (
                <Chip key={value} label={label} count={counts[value]} selected={filter === value} onPress={() => setFilter(value)} />
              ))}
            </ChipRow>
            <View style={{ paddingHorizontal: horizontalPadding, gap: 12 }}>
              {error ? <Notice tone="warning" message="We couldn’t read all your products, so these counts may be short. Pull down to try again." /> : null}
              {filter === "pending" && counts.pending > 0 ? (
                <Notice message="ODOS is checking these products. Shoppers can’t see them until they’re approved." />
              ) : null}
              {sort !== "recent" || query ? (
                <Txt variant="small" color="muted" tabular>
                  {`${plural(rows.length, "product")}${sort !== "recent" ? `, ${PRODUCT_SORTS.find((entry) => entry.value === sort)!.label.toLowerCase()} first` : ""}`}
                </Txt>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="search"
            title={sort === "unsold" ? "Everything here has sold lately" : "No products match"}
            message="Try a different search or filter."
            action={{
              label: "Show all products",
              onPress: () => {
                setQuery("");
                setFilter("all");
                setSort("recent");
              },
            }}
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
          <View style={{ paddingLeft: horizontalPadding, paddingRight: selecting ? horizontalPadding : horizontalPadding - 10 }}>
            <ProductRow
              product={item}
              sold={performance[item.id]?.unitsSold ?? 0}
              selecting={selecting}
              selected={Boolean(selected?.has(item.id))}
              onPress={open}
              onLongPress={toggle}
              onMore={setMore}
              onEdit={startEdit}
            />
          </View>
        )}
      />

      {selecting ? (
        <BottomBar
          style={{ paddingBottom: Math.max(12, bottom - 20) }}
          note={
            <View style={styles.selected}>
              <Txt weight="medium" style={styles.fill} accessibilityLiveRegion="polite">{`${selected.size} selected`}</Txt>
              <Press onPress={() => setSelected(new Set(rows.map((product) => product.id)))} accessibilityLabel="Select all" hitSlop={8} style={styles.link}>
                <Txt variant="label">Select all</Txt>
              </Press>
              <IconButton icon="x" label="Stop selecting" onPress={() => setSelected(null)} />
            </View>
          }
        >
          <Button label="Hide" variant="outline" disabled={busy} onPress={() => void setAll({ status: "hidden" }, "hidden")} style={styles.act} />
          <Button label="Stock" variant="outline" disabled={busy} onPress={() => setCounting(true)} style={styles.act} />
          <Button label="On sale" accessibilityLabel="Put on sale" loading={busy} onPress={() => void setAll({ status: "active" }, "back on sale")} style={styles.act} />
        </BottomBar>
      ) : null}

      <Sheet open={sorting} onClose={() => setSorting(false)} title="Sort products">
        <ChoiceGroup title="Show first" titleHidden>
          {PRODUCT_SORTS.map((entry) => (
            <Choice
              key={entry.value}
              label={entry.label}
              picked={entry.value === sort}
              onPick={() => {
                setSort(entry.value);
                setSorting(false);
              }}
            />
          ))}
        </ChoiceGroup>
      </Sheet>
      <ProductActions product={more} session={session} onClose={() => setMore(null)} onEdit={startEdit} />
      <QuickEditSheet edit={edit} open={editing} session={session} onClose={() => setEditing(false)} />
      <Sheet
        open={counting}
        onClose={() => setCounting(false)}
        title={`Stock for ${plural(selected?.size ?? 0, "product")}`}
        description="Each one is set to this count."
        footer={
          <Button
            full
            size="lg"
            variant="accent"
            label="Set the stock"
            disabled={!count}
            onPress={() => {
              setCounting(false);
              void setAll({ stock: Number(count) }, `set to ${count} in stock`);
            }}
          />
        }
      >
        <CountStepper wide name="the selected products" text={count} onStep={(next) => setCount(String(next))} onType={setCount} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { gap: 14, paddingTop: 8 },
  tools: { flexDirection: "row", alignItems: "center", gap: 10 },
  foot: { paddingVertical: 20 },
  selected: { flexDirection: "row", alignItems: "center", gap: 8 },
  link: { minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
  act: { flex: 1, paddingHorizontal: 8 },
});
