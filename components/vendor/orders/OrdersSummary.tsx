import { formatPrice, haptic, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { VendorOrderQueue, VendorOrderSummary } from "@/types/vendorOrder";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The day's work in one line of numbers, counted by the server over every order. */
export function OrdersSummary({
  summary,
  onOpen,
}: {
  summary: VendorOrderSummary;
  onOpen: (queue: VendorOrderQueue) => void;
}) {
  const { colors } = useTheme();
  const { byStatus } = summary;
  const processing = byStatus.processing ?? 0;
  const counts: { label: string; value: number; queue: VendorOrderQueue }[] = [
    { label: "To confirm", value: byStatus.pending ?? 0, queue: "new" },
    { label: "To prepare", value: (byStatus.confirmed ?? 0) + processing, queue: processing > 0 ? "active" : "new" },
    { label: "Ready", value: byStatus.ready ?? 0, queue: "active" },
    { label: "On the way", value: byStatus.out_for_delivery ?? 0, queue: "active" },
  ];
  return (
    <View style={styles.wrap}>
      <View style={styles.counts}>
        {counts.map((count) => (
          <Press
            key={count.label}
            onPress={() => {
              haptic.tap();
              onOpen(count.queue);
            }}
            accessibilityLabel={`${count.label}, ${count.value}`}
            accessibilityHint="Shows these orders"
            style={styles.count}
          >
            <Txt variant="heading" weight="bold" tabular color={count.value ? "foreground" : "muted"} maxFontSizeMultiplier={1.4}>
              {count.value}
            </Txt>
            <Txt variant="caption" color="muted" maxFontSizeMultiplier={1.3}>
              {count.label}
            </Txt>
          </Press>
        ))}
      </View>
      {summary.openValue > 0 ? (
        <Txt variant="small" color="muted" style={[styles.open, { borderTopColor: colors.line }]}>
          {formatPrice(summary.openValue)} of goods still to deliver
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 12 },
  counts: { flexDirection: "row", gap: 8, paddingTop: 4, paddingBottom: 12 },
  count: { flex: 1, minWidth: 0, minHeight: 48 },
  open: { borderTopWidth: 1, paddingTop: 10 },
});
