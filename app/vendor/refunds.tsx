import { Badge, EmptyState, ErrorState, formatMoney, Notice, Press, Segmented, Txt, type BadgeTone } from "@/components/ui";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { listVendorRefunds, type VendorRefund } from "@/services/vendorMoneyService";
import { shortDay } from "@/utils/shortDate";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const LOOK: Record<string, { label: string; tone: BadgeTone }> = {
  pending: { label: "ODOS refunding", tone: "warning" },
  processing: { label: "ODOS refunding", tone: "accent" },
  successful: { label: "Refunded", tone: "success" },
  failed: { label: "Refund failed", tone: "danger" },
};
const inProgress = (refund: VendorRefund) => refund.status !== "successful" && refund.status !== "failed";

/** Refunds on the shop's orders, to read and not to act on: ODOS still holds that money. */
export default function VendorRefundsScreen() {
  return (
    <SellerScreen title="Refunds" requires="products">
      <Refunds />
    </SellerScreen>
  );
}

function Refunds() {
  const query = useSellerQuery("refunds", listVendorRefunds);
  const [filter, setFilter] = useState<"open" | "all">("open");

  if (!query.data) {
    return query.error ? (
      <ErrorState error={query.error} title="We couldn’t load your refunds" onRetry={() => void query.refresh()} />
    ) : (
      <SellerSkeleton />
    );
  }
  const open = query.data.filter(inProgress);
  const rows = filter === "open" ? open : query.data;

  return (
    <SellerScroll gap={14} isRefreshing={query.isRefreshing} onRefresh={() => void query.refresh()}>
      <Notice message="ODOS refunds the customer from the payment it still holds. Nothing here comes out of your earnings." />
      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: "open", label: "In progress", count: open.length },
          { value: "all", label: "All refunds" },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState
          icon="banknote"
          title={filter === "open" ? "No refunds in progress" : "No refunds yet"}
          message="When a customer cancels a paid order, it shows here so you know why it left your orders."
        />
      ) : (
        <View style={styles.rows}>
          {rows.map((refund) => (
            <RefundRow key={refund.id} refund={refund} />
          ))}
        </View>
      )}
    </SellerScroll>
  );
}

function RefundRow({ refund }: { refund: VendorRefund }) {
  const { colors } = useTheme();
  const look = LOOK[refund.status] ?? { label: refund.status.replace(/_/g, " "), tone: "neutral" as const };
  return (
    <Press
      sink={0.99}
      onPress={() => router.push({ pathname: "/vendor/orders/[orderId]", params: { orderId: refund.orderId } })}
      accessibilityLabel={`Order ${refund.orderNumber}, ${formatMoney(refund.amount)}, ${look.label}`}
      style={[styles.row, { backgroundColor: colors.surfaceMuted }]}
    >
      <View style={styles.top}>
        <Txt weight="semibold" style={styles.words}>
          Order {refund.orderNumber}
        </Txt>
        <Txt variant="subheading" tabular>
          {formatMoney(refund.amount)}
        </Txt>
      </View>
      <Txt variant="label" weight="regular" color="muted">
        {refund.customerName ?? "Customer"}, cancelled on {shortDay(refund.createdAt)}
      </Txt>
      {refund.reasonNote ? <Txt variant="label" weight="regular">“{refund.reasonNote}”</Txt> : null}
      <View style={styles.badges}>
        <Badge label={look.label} tone={look.tone} />
        {refund.wholeOrder ? <Txt variant="small" color="muted">Whole order</Txt> : null}
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 10 },
  row: { gap: 5, padding: 18, borderRadius: radius.lg, borderCurve: "continuous" },
  top: { flexDirection: "row", gap: 12 },
  words: { flex: 1 },
  badges: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 3 },
});
