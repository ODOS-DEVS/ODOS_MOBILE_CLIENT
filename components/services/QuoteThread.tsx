import { Badge, formatMoney, Icon, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Party, Quotation, QuotationOffer } from "@/types/service";
import { onDayAt } from "@/utils/orderDates";
import { formatDuration } from "@/utils/serviceDuration";
import React from "react";
import { StyleSheet, View } from "react-native";

/**
 * Every price so far, as a conversation: yours on the right, theirs on the
 * left. Prices since replaced stay, faded, because how the number moved is part
 * of why the last one is fair.
 */
export function QuoteThread({ quotation, viewer }: { quotation: Quotation; viewer: Party }) {
  const { colors } = useTheme();
  if (!quotation.offers.length) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.surfaceMuted }]}>
        <Icon name="hourglass" size={22} color={colors.muted} />
        <View style={styles.fill}>
          <Txt weight="semibold">{viewer === "customer" ? "Waiting for their price" : "Send them a price"}</Txt>
          <Txt variant="small" color="muted">
            {viewer === "customer" ? "You’ll be able to accept it, or offer your own." : "They can accept it, or come back with their own."}
          </Txt>
        </View>
      </View>
    );
  }
  return (
    <View style={styles.thread}>
      {quotation.offers.map((offer) => (
        <Offer key={offer.id} offer={offer} mine={offer.actorRole === viewer} />
      ))}
    </View>
  );
}

function Offer({ offer, mine }: { offer: QuotationOffer; mine: boolean }) {
  const { colors } = useTheme();
  const agreed = offer.status === "accepted";
  const live = offer.status === "pending";
  return (
    <View
      accessible
      accessibilityLabel={[mine ? "You offered" : "They offered", formatMoney(offer.amount), offer.message, agreed ? "Agreed" : live ? null : "Since replaced"].filter(Boolean).join(". ")}
      style={[
        styles.offer,
        mine ? styles.mine : styles.theirs,
        { backgroundColor: mine ? colors.surfaceMuted : colors.surface, borderColor: agreed ? colors.success : mine ? colors.surfaceMuted : colors.line, opacity: live || agreed ? 1 : 0.6 },
      ]}
    >
      <Txt variant="small" color="muted">
        {mine ? "You offered" : "They offered"}
      </Txt>
      <Txt variant="heading" tabular style={live || agreed ? undefined : styles.replaced}>
        {formatMoney(offer.amount)}
      </Txt>
      {offer.message ? (
        <Txt variant="label" weight="regular">
          {offer.message}
        </Txt>
      ) : null}
      {offer.estimatedDurationMinutes ? (
        <Txt variant="small" color="muted">{formatDuration(offer.estimatedDurationMinutes)}</Txt>
      ) : null}
      <View style={styles.foot}>
        <Txt variant="caption" color="muted">
          {onDayAt(offer.createdAt)}
        </Txt>
        {agreed ? <Badge label="Agreed" tone="success" icon="check" /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  empty: { flexDirection: "row", gap: 14, alignItems: "center", borderRadius: radius.lg, padding: 16 },
  thread: { gap: 12 },
  offer: { maxWidth: "86%", minWidth: "56%", borderWidth: 1, borderRadius: radius.lg, padding: 14, gap: 3 },
  mine: { alignSelf: "flex-end", borderBottomRightRadius: 4 },
  theirs: { alignSelf: "flex-start", borderBottomLeftRadius: 4 },
  replaced: { textDecorationLine: "line-through" },
  foot: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 2 },
});
