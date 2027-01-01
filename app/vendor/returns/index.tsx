import { Badge, EmptyState, ErrorState, Media, Press, Segmented, Txt } from "@/components/ui";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { listVendorReturns, type VendorReturn } from "@/services/vendorMoneyService";
import { resolveApiMediaUrl } from "@/utils/media";
import { shortDay } from "@/utils/shortDate";
import { vendorReturnIsOpen, vendorReturnLook } from "@/utils/vendorReturns";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

export default function VendorReturnsScreen() {
  return (
    <SellerScreen title="Returns" requires="products">
      <Returns />
    </SellerScreen>
  );
}

function Returns() {
  const query = useSellerQuery("returns", listVendorReturns);
  const [queue, setQueue] = useState<"open" | "resolved">("open");

  if (!query.data) {
    return query.error ? (
      <ErrorState error={query.error} title="We couldn’t load your returns" onRetry={() => void query.refresh()} />
    ) : (
      <SellerSkeleton />
    );
  }
  const open = query.data.filter((item) => vendorReturnIsOpen(item.status));
  const rows = queue === "open" ? open : query.data.filter((item) => !vendorReturnIsOpen(item.status));

  return (
    <SellerScroll gap={14} isRefreshing={query.isRefreshing} onRefresh={() => void query.refresh()}>
      <Segmented
        value={queue}
        onChange={setQueue}
        options={[
          { value: "open", label: "Open", count: open.length },
          { value: "resolved", label: "Resolved" },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState
          icon="undo-2"
          title={queue === "open" ? "No open returns" : "No resolved returns yet"}
          message={
            queue === "open"
              ? "When a customer asks to return one of your products, it shows here for you to decide."
              : "Returns you’ve refunded, exchanged or declined show here."
          }
        />
      ) : (
        <View style={styles.rows}>
          {rows.map((item) => (
            <ReturnRow key={item.id} item={item} />
          ))}
        </View>
      )}
    </SellerScroll>
  );
}

function ReturnRow({ item }: { item: VendorReturn }) {
  const { colors } = useTheme();
  const look = vendorReturnLook(item.status);
  return (
    <Press
      sink={0.99}
      onPress={() => router.push({ pathname: "/vendor/returns/[returnId]", params: { returnId: item.id } })}
      accessibilityLabel={`${item.productTitle}, ${look.label}, ${item.reason}, order ${item.orderNumber}`}
      style={[styles.row, { borderColor: colors.line }]}
    >
      <Media source={resolveApiMediaUrl(item.productImageUrl)} name={item.productTitle} width={64} style={styles.photo} />
      <View style={styles.words}>
        <Txt variant="label" numberOfLines={2}>
          {item.productTitle}
        </Txt>
        <Txt variant="small" numberOfLines={2}>
          {item.reason}
        </Txt>
        <Txt variant="small" color="muted" tabular>
          {item.customerName ?? "Customer"}, {shortDay(item.createdAt)}
        </Txt>
        <Badge label={look.label} tone={look.tone} />
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 10 },
  row: { flexDirection: "row", gap: 12, borderWidth: 1, padding: 12, borderRadius: radius.lg, borderCurve: "continuous" },
  photo: { width: 64, height: 64, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 3, alignItems: "flex-start" },
});
