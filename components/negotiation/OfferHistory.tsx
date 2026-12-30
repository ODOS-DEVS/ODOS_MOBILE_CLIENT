import { Pop } from "@/components/brand/Reveal";
import { formatPrice, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { NegotiationActor, NegotiationOffer } from "@/services/negotiationService";
import { onDayAt } from "@/utils/orderDates";
import React from "react";
import { StyleSheet, View } from "react-native";

const STATE: Partial<Record<NegotiationOffer["status"], string>> = { accepted: "Accepted", rejected: "Declined", withdrawn: "Taken back" };

/** One price said out loud: mine in ink on the right, theirs on the left. */
function Bubble({ mine, who, price, quantity, words, foot, order }: { mine: boolean; who: string; price: number; quantity?: number; words?: string | null; foot?: string; order: number }) {
  const { colors } = useTheme();
  const ink = mine ? "background" : "foreground";
  return (
    <Pop delay={Math.min(order, 5) * 90} style={[styles.turn, mine ? styles.right : styles.left]}>
      <View style={[styles.bubble, mine ? styles.nibRight : styles.nibLeft, { backgroundColor: mine ? colors.foreground : colors.surfaceMuted }]}>
        <Txt variant="caption" color={ink} style={styles.who}>
          {who}
        </Txt>
        <Txt variant="title" color={ink} accessibilityRole="text" tabular>
          {formatPrice(price)}
        </Txt>
        {quantity ? (
          <Txt variant="small" color={ink} style={styles.who}>
            each, for {quantity}
          </Txt>
        ) : null}
        {words ? (
          <Txt color={ink} selectable style={styles.words}>
            {words}
          </Txt>
        ) : null}
      </View>
      {foot ? (
        <Txt variant="caption" color="muted" align={mine ? "right" : "left"} style={styles.foot}>
          {foot}
        </Txt>
      ) : null}
    </Pop>
  );
}

/** The haggling itself, from the listed price to the last word. */
export function OfferHistory({ offers, viewer, listed, sellerName }: { offers: NegotiationOffer[]; viewer: NegotiationActor; listed: number; sellerName: string }) {
  const oldestFirst = [...offers].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const nameOf = (role: NegotiationActor) => (role === viewer ? "You" : role === "vendor" ? sellerName : "The buyer");
  return (
    <View style={styles.list}>
      <Bubble mine={viewer === "vendor"} who={`${nameOf("vendor")}, asking`} price={listed} order={0} />
      {oldestFirst.map((offer, index) => (
        <Bubble
          key={offer.id}
          mine={offer.actorRole === viewer}
          who={nameOf(offer.actorRole)}
          price={offer.unitPrice}
          quantity={offer.quantity}
          words={offer.message}
          foot={[STATE[offer.status], onDayAt(offer.createdAt)].filter(Boolean).join(", ")}
          order={index + 1}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 16 },
  turn: { maxWidth: "80%", gap: 5 },
  left: { alignSelf: "flex-start", transformOrigin: "left bottom" },
  right: { alignSelf: "flex-end", transformOrigin: "right bottom" },
  bubble: { borderRadius: radius.xl, borderCurve: "continuous", paddingHorizontal: 20, paddingVertical: 14, minWidth: 130 },
  nibLeft: { borderBottomLeftRadius: 6 },
  nibRight: { borderBottomRightRadius: 6 },
  who: { opacity: 0.72 },
  words: { marginTop: 8 },
  foot: { paddingHorizontal: 6 },
});
