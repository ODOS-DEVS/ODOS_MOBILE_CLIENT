import { SharedFiles } from "@/components/services/SharedFiles";
import { formatMoney, Icon, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Party, Quotation, QuotationOffer, SharedFile } from "@/types/service";
import { fromDay } from "@/utils/bookingDays";
import { onDayAt } from "@/utils/orderDates";
import { placeLabel } from "@/utils/serviceBookings";
import { formatDuration } from "@/utils/serviceDuration";
import React from "react";
import { StyleSheet, View } from "react-native";

/**
 * A quote as a conversation: the job first, then every price, yours on the
 * right and theirs on the left. Prices since replaced stay, struck through,
 * because how the number moved is part of why the last one is fair.
 */
export function QuoteThread({ quotation, viewer, open, onRemoveFile }: { quotation: Quotation; viewer: Party; open: boolean; onRemoveFile?: (file: SharedFile) => void }) {
  const { colors } = useTheme();
  const yourTurn = open && quotation.canAccept;
  const last = quotation.offers.at(-1);
  const waiting = !open
    ? null
    : !last
      ? viewer === "customer"
        ? "Waiting for their price. You can accept it or offer your own."
        : "Send them a price. They can accept it or come back with their own."
      : yourTurn
        ? null
        : "Waiting for their answer.";
  return (
    <View style={styles.thread}>
      <Brief quotation={quotation} mine={viewer === "customer"} />
      {quotation.attachments.length ? <SharedFiles files={quotation.attachments} viewer={viewer} onRemove={onRemoveFile} /> : null}
      {quotation.offers.map((offer) => (
        <Offer key={offer.id} offer={offer} mine={offer.actorRole === viewer} />
      ))}
      {waiting ? (
        <View style={styles.waiting}>
          <Icon name="hourglass" size={14} color={colors.muted} />
          <Txt variant="small" color="muted" style={styles.fill}>
            {waiting}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

/** What was asked for, as the first message. */
function Brief({ quotation, mine }: { quotation: Quotation; mine: boolean }) {
  const { colors } = useTheme();
  const place = [placeLabel(quotation.locationMode, mine ? "customer" : "provider"), quotation.locationCity].filter(Boolean).join(", ");
  const ink = mine ? "background" : "foreground";
  const facts: [IconName, string][] = [
    ...(quotation.preferredDate ? [["calendar", fromDay(quotation.preferredDate.slice(0, 10)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long" })] as [IconName, string]] : []),
    ...(place ? [["map-pin", place] as [IconName, string]] : []),
    ...(quotation.packageTitle ? [["package", `Starting from ${quotation.packageTitle}`] as [IconName, string]] : []),
    ...(quotation.budgetAmount !== null ? [["wallet", `Budget ${formatMoney(quotation.budgetAmount)}`] as [IconName, string]] : []),
  ];
  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs, { backgroundColor: mine ? colors.foreground : colors.surfaceMuted }]}>
      <Txt color={ink} selectable>
        {quotation.customerBrief}
      </Txt>
      {facts.map(([icon, text]) => (
        <View key={icon} style={styles.fact}>
          <Icon name={icon} size={14} color={mine ? colors.mutedOnInverse : colors.muted} />
          <Txt variant="small" color={ink} style={styles.fill}>
            {text}
          </Txt>
        </View>
      ))}
      <Txt variant="caption" style={{ color: mine ? colors.mutedOnInverse : colors.muted }}>
        {onDayAt(quotation.createdAt)}
      </Txt>
    </View>
  );
}

function Offer({ offer, mine }: { offer: QuotationOffer; mine: boolean }) {
  const { colors } = useTheme();
  const agreed = offer.status === "accepted";
  const live = offer.status === "pending";
  // The price on the table stands out. The ones before it step back.
  const stands = agreed || (live && !mine);
  const ink = live || agreed ? "foreground" : "muted";
  return (
    <View
      accessible
      accessibilityLabel={[mine ? "You offered" : "They offered", formatMoney(offer.amount), offer.message, agreed ? "Agreed" : live ? null : "Since replaced"].filter(Boolean).join(". ")}
      style={[styles.bubble, mine ? styles.mine : styles.theirs, { backgroundColor: stands ? colors.accentSoft : colors.surfaceMuted }]}
    >
      <Txt variant="small" weight="medium" color={stands ? "accentInk" : "muted"}>
        {agreed ? "Agreed" : mine ? "You offered" : "They offered"}
      </Txt>
      <Txt variant={live || agreed ? "heading" : "subheading"} accessibilityRole="none" color={ink} tabular style={live || agreed ? null : styles.replaced}>
        {formatMoney(offer.amount)}
      </Txt>
      {offer.message ? <Txt variant="small" color={ink}>{offer.message}</Txt> : null}
      {offer.estimatedDurationMinutes ? <Txt variant="small" color={ink}>{`Takes ${formatDuration(offer.estimatedDurationMinutes).toLowerCase()}`}</Txt> : null}
      <Txt variant="caption" color="muted">
        {onDayAt(offer.createdAt)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  thread: { gap: 10 },
  bubble: { maxWidth: "82%", minWidth: "48%", borderRadius: radius.xl, borderCurve: "continuous", paddingHorizontal: 14, paddingVertical: 11, gap: 4 },
  mine: { alignSelf: "flex-end", borderBottomRightRadius: 5 },
  theirs: { alignSelf: "flex-start", borderBottomLeftRadius: 5 },
  fact: { flexDirection: "row", alignItems: "center", gap: 8 },
  replaced: { textDecorationLine: "line-through" },
  waiting: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
});
