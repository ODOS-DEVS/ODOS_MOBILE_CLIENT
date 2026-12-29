import { Badge, formatMoney, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { Party, Quotation } from "@/types/service";
import { onShortDay } from "@/utils/orderDates";
import { isQuotationOpen, quotationLabel, quotationTone } from "@/utils/serviceBookings";
import { timeLeft } from "@/utils/timeLeft";
import { router } from "expo-router";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

export const openQuote = (quotationId: string, viewer: Party) =>
  router.push((viewer === "customer" ? `/(root)/screens/services/enquiry/${quotationId}` : `/vendor/quotes/${quotationId}`) as never);

/** One request for a price: what was asked, the number on the table, and whose turn it is. */
export const QuoteRow = memo(function QuoteRow({ quotation, viewer }: { quotation: Quotation; viewer: Party }) {
  const { colors } = useTheme();
  const open = isQuotationOpen(quotation.status);
  const left = open ? timeLeft(quotation.expiresAt) : null;
  const who = viewer === "provider" ? (quotation.customerName ?? "A customer") : quotation.reference;
  const label = open && quotation.status === "sent" ? (quotation.canAccept ? "Your turn to answer" : "Waiting for them") : quotationLabel(quotation.status, viewer);
  return (
    <Press
      sink={0.99}
      onPress={() => openQuote(quotation.id, viewer)}
      accessibilityLabel={[who, quotation.customerBrief.slice(0, 120), label, quotation.quotedAmount !== null ? formatMoney(quotation.quotedAmount) : null].filter(Boolean).join(". ")}
      style={[styles.row, { borderBottomColor: colors.line }]}
    >
      <View style={styles.top}>
        <Txt variant="small" color="muted" numberOfLines={1} style={styles.fill}>
          {`${who}, ${onShortDay(quotation.createdAt)}`}
        </Txt>
        <Badge label={label} tone={open && quotation.canAccept ? "accent" : quotationTone(quotation.status, viewer)} />
      </View>
      <Txt numberOfLines={2}>{quotation.customerBrief}</Txt>
      <View style={styles.top}>
        <Txt weight="semibold" tabular style={styles.fill}>
          {quotation.quotedAmount !== null
            ? formatMoney(quotation.quotedAmount)
            : quotation.budgetAmount !== null
              ? `Budget ${formatMoney(quotation.budgetAmount)}`
              : "No price yet"}
        </Txt>
        {left ? (
          <Txt variant="small" color="muted">
            {`${left} left`}
          </Txt>
        ) : null}
      </View>
    </Press>
  );
});

const styles = StyleSheet.create({
  row: { paddingVertical: 16, borderBottomWidth: 1, gap: 8 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  fill: { flex: 1, minWidth: 0 },
});
