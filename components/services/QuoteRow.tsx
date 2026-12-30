import { formatMoney, Icon, Press, Txt, type IconName } from "@/components/ui";
import { cloth, type ClothName } from "@/constants/theme";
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

const look = (quotation: Quotation, viewer: Party): [ClothName | null, IconName] =>
  isYourTurn(quotation, viewer) ? ["maize", "hand-coins"] : quotation.status === "accepted" ? ["leaf", "check"] : isQuotationOpen(quotation.status) ? ["sky", "hourglass"] : [null, "x"];

/** One request for a price, like a line in an inbox: what was asked, the number on the table, and whose turn it is. */
export const QuoteRow = memo(function QuoteRow({ quotation, viewer }: { quotation: Quotation; viewer: Party }) {
  const { colors } = useTheme();
  const open = isQuotationOpen(quotation.status);
  const left = open ? timeLeft(quotation.expiresAt) : null;
  const [tone, icon] = look(quotation, viewer);
  const { fill, ink } = tone ? cloth[tone] : { fill: colors.surfaceMuted, ink: colors.muted };
  const who = viewer === "provider" ? (quotation.customerName ?? "A customer") : quotation.reference;
  const label = open && quotation.status === "sent" ? (quotation.canAccept ? "Your turn to answer" : "Waiting for them") : quotationLabel(quotation.status, viewer);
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
      accessibilityLabel={[who, quotation.customerBrief.slice(0, 120), about, label, quotation.quotedAmount !== null ? formatMoney(quotation.quotedAmount) : null].filter(Boolean).join(". ")}
      style={styles.row}
    >
      <View style={[styles.mark, { backgroundColor: fill }]}>
        <Icon name={icon} size={22} strokeWidth={2.2} color={ink} />
      </View>
      <View style={styles.words}>
        <View style={styles.top}>
          <Txt weight="bold" tabular numberOfLines={1} style={styles.words}>
            {quotation.quotedAmount !== null
              ? formatMoney(quotation.quotedAmount)
              : quotation.budgetAmount !== null
                ? `Budget ${formatMoney(quotation.budgetAmount)}`
                : "No price yet"}
          </Txt>
          <Txt variant="small" color="muted">
            {onShortDay(quotation.createdAt)}
          </Txt>
        </View>
        <Txt numberOfLines={2}>{quotation.customerBrief}</Txt>
        {about ? (
          <Txt variant="small" color="muted" numberOfLines={1}>
            {about}
          </Txt>
        ) : null}
        <Txt variant="small" weight={tone === "maize" ? "bold" : "medium"} color={tone === "maize" ? "foreground" : "muted"} numberOfLines={1}>
          {[viewer === "provider" ? who : null, label, left ? `${left} left` : null].filter(Boolean).join(", ")}
        </Txt>
      </View>
    </Press>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 14, paddingVertical: 13 },
  mark: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 1 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
});
