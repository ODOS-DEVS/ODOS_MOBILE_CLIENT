import { EmptyState, ErrorState, RowSkeleton, Sheet, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useSellerPages } from "@/hooks/useSellerPages";
import { useVendorSession } from "@/hooks/useVendorSession";
import { fetchVendorInventoryFeed, type VendorInventoryFeedEntry } from "@/services/sellerStockService";
import { WEEKDAYS } from "@/utils/sellerFigures";
import React from "react";
import { FlatList, StyleSheet, View } from "react-native";

const REASONS: Record<string, string> = {
  manual: "You changed it",
  bulk: "Changed with others",
  order_sale: "Sold",
  return_restock: "Returned to stock",
  system: "Changed by ODOS",
};

const words = (reason: string) => REASONS[reason] ?? reason.replace(/_/g, " ").replace(/^./, (first) => first.toUpperCase());

function when(iso: string) {
  const date = new Date(iso);
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days < 1 && date.getDate() === new Date().getDate()) return `today at ${time}`;
  if (days < 6) return `${WEEKDAYS[(date.getDay() + 6) % 7]} at ${time}`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Every change to stock, newest first: the place to find out why a count is wrong. */
export function MovementsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Stock movements" scroll={false}>
      {open ? <Movements /> : <View />}
    </Sheet>
  );
}

function Movements() {
  const { colors } = useTheme();
  const { session } = useVendorSession();
  const pages = useSellerPages<VendorInventoryFeedEntry>({
    key: "movements",
    load: (_, page) => fetchVendorInventoryFeed(session, page),
    idOf: (entry) => entry.id,
  });
  if (pages.isLoading) {
    return (
      <View style={styles.list}>
        {[0, 1, 2, 3].map((row) => (
          <RowSkeleton key={row} />
        ))}
      </View>
    );
  }
  if (pages.error && !pages.items.length) return <ErrorState error={pages.error} onRetry={() => void pages.refresh()} />;
  return (
    <FlatList
      data={pages.items}
      keyExtractor={(entry) => entry.id}
      contentContainerStyle={styles.list}
      onEndReached={() => void pages.loadMore()}
      onEndReachedThreshold={0.6}
      ListEmptyComponent={<EmptyState icon="history" title="No stock movements yet" message="Sales and your own changes will show up here." />}
      renderItem={({ item }) => (
        <View
          accessible
          accessibilityLabel={`${item.productTitle}, ${words(item.reason)} ${when(item.createdAt)}, ${item.delta > 0 ? "up" : "down"} ${Math.abs(item.delta)}, now ${item.stockAfter}`}
          style={[styles.row, { borderBottomColor: colors.line }]}
        >
          <View style={styles.words}>
            <Txt weight="medium" numberOfLines={2}>
              {item.productTitle}
            </Txt>
            <Txt variant="small" color="muted">
              {[`${words(item.reason)} ${when(item.createdAt)}`, item.note].filter(Boolean).join(". ")}
            </Txt>
          </View>
          <View style={styles.change}>
            <Txt weight="semibold" tabular>
              {item.delta > 0 ? `+${item.delta}` : `−${Math.abs(item.delta)}`}
            </Txt>
            <Txt variant="small" color="muted" tabular>{`now ${item.stockAfter}`}</Txt>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 32, gap: 0 },
  row: { flexDirection: "row", gap: 12, paddingVertical: 13, borderBottomWidth: 1 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  change: { alignItems: "flex-end" },
});
