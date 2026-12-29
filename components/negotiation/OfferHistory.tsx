import { formatMoney, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { NegotiationActor, NegotiationOffer } from "@/services/negotiationService";
import { onDayAt } from "@/utils/orderDates";
import React from "react";
import { StyleSheet, View } from "react-native";

const STATE: Record<NegotiationOffer["status"], string> = {
  pending: "Waiting for an answer",
  accepted: "Accepted",
  rejected: "Declined",
  withdrawn: "Withdrawn",
  superseded: "Answered with another price",
};

/** Each price put forward, mine on the right, as in a chat. */
export function OfferHistory({ offers, viewer }: { offers: NegotiationOffer[]; viewer: NegotiationActor }) {
  const { colors } = useTheme();
  const oldestFirst = [...offers].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return (
    <View style={styles.list}>
      {oldestFirst.map((offer) => {
        const mine = offer.actorRole === viewer;
        return (
          <View
            key={offer.id}
            style={[
              styles.bubble,
              mine ? { alignSelf: "flex-end", backgroundColor: colors.surfaceMuted } : { alignSelf: "flex-start", backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1 },
            ]}
          >
            <Txt variant="small" color="muted">
              {mine ? "You" : offer.actorRole === "vendor" ? "The seller" : "The buyer"}
            </Txt>
            <Txt weight="semibold" tabular>
              {formatMoney(offer.unitPrice)} each for {offer.quantity}
            </Txt>
            {offer.message ? (
              <Txt variant="label" weight="regular" selectable>
                {offer.message}
              </Txt>
            ) : null}
            <Txt variant="small" color={offer.status === "accepted" ? "success" : "muted"}>
              {STATE[offer.status]}, {onDayAt(offer.createdAt)}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  bubble: { maxWidth: "86%", borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 10, gap: 2 },
});
