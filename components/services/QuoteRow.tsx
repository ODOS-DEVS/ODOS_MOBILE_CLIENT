import { formatMoney, Icon, Press, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Party, Quotation } from "@/types/service";
import { fromDay } from "@/utils/bookingDays";
import { onShortDay } from "@/utils/orderDates";
import { isQuotationOpen, quotationLabel } from "@/utils/serviceBookings";
import { timeLeft } from "@/utils/timeLeft";
import { router } from "expo-router";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

export const openQuote = (quotationId: string, viewer: Party) =>
  router.push((viewer === "customer" ? `/(root)/screens/services/enquiry/${quotationId}` : `/vendor/quotes/${quotationId}`) as never);

/** Whether the next word is this reader's: a price to answer, or a request to price. */
export const isYourTurn = (quotation: Quotation, viewer: Party) => isQuotationOpen(quotation.status) && (quotation.canAccept || (viewer === "provider" && quotation.status === "requested"));

const markOf = (quotation: Quotation, viewer: Party): IconName =>
  isYourTurn(quotation, viewer) ? "hand-coins" : quotation.status === "accepted" ? "check" : isQuotationOpen(quotation.status) ? "hourglass" : "x";

/** One request for a price, like a line in an inbox: which service, the number on the table, what was asked, and whose turn it is. */
export const QuoteRow = memo(function QuoteRow({ quotation, viewer }: { quotation: Quotation; viewer: Party }) {
  const { colors } = useTheme();
  const open = isQuotationOpen(quotation.status);
  const left = open ? timeLeft(quotation.expiresAt) : null;
  const yours = isYourTurn(quotation, viewer);
  const who = viewer === "provider" ? (quotation.customerName ?? "A customer") : quotation.reference;
  const label = open && quotation.status === "sent" ? (quotation.canAccept ? "Your turn to answer" : "Waiting for them") : quotationLabel(quotation.status, viewer);
  const price =
    quotation.quotedAmount !== null ? formatMoney(quotation.quotedAmount) : quotation.budgetAmount !== null ? `Budget ${formatMoney(quotation.budgetAmount)}` : "No price yet";
  const photos = quotation.attachments.length;
  // What a provider needs to know before opening it.
  const about =
    viewer === "provider" && open
      ? [
          quotation.preferredDate ? fromDay(quotation.preferredDate.slice(0, 10)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : null,
          quotation.locationCity,
          photos ? `${photos} ${photos === 1 ? "photo" : "photos"}` : null,
        ]
          .filter(Boolean)
          .join(", ")
      : "";
  return (
    <Press
      sink={0.98}
      onPress={() => openQuote(quotation.id, viewer)}
      accessibilityLabel={[quotation.serviceTitle, who, quotation.customerBrief.slice(0, 120), about, label, quotation.quotedAmount !== null ? formatMoney(quotation.quotedAmount) : null].filter(Boolean).join(". ")}
      style={styles.row}
    >
      <View style={[styles.mark, { backgroundColor: yours ? colors.accentSoft : colors.surfaceMuted }]}>
        <Icon name={markOf(quotation, viewer)} size={20} color={yours ? colors.accentInk : colors.muted} />
      </View>
      <View style={styles.words}>
        <View style={styles.top}>
          <Txt variant="label" weight="bold" tabular numberOfLines={2} style={styles.words}>
            {quotation.serviceTitle ?? price}
          </Txt>
          <Txt variant="caption" color="muted">
            {onShortDay(quotation.createdAt)}
          </Txt>
        </View>
        {quotation.serviceTitle ? (
          <Txt variant="label" tabular>
            {price}
          </Txt>
        ) : null}
        <Txt variant="small" numberOfLines={2}>{quotation.customerBrief}</Txt>
        {about ? (
          <Txt variant="caption" color="muted" numberOfLines={2}>
            {about}
          </Txt>
        ) : null}
        <Txt variant="caption" weight="medium" color={yours ? "accentInk" : "muted"} numberOfLines={2}>
          {[viewer === "provider" ? who : null, label, left ? `${left} left` : null].filter(Boolean).join(", ")}
        </Txt>
      </View>
    </Press>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 10 },
  mark: { width: 44, height: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 2 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
});
