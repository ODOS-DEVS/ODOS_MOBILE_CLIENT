import { openNegotiation } from "@/components/negotiation/MakeOfferSheet";
import type { ProductOffer } from "@/components/product/useProductOffer";
import { Button, formatMoney, Icon, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The seller will talk about the price. Shows where that talk has got to. */
export function ProductOfferCard({ offer, note, onMake }: { offer: ProductOffer; note?: string; onMake: () => void }) {
  const { colors } = useTheme();
  const { agreed, open } = offer;
  const last = open?.latestOffer;
  const myTurn = open?.awaiting === "customer";

  const [title, message, label, act] = agreed
    ? [
        `You agreed ${formatMoney(agreed.unitPrice)} each`,
        `It covers ${agreed.quantity === 1 ? "one" : `up to ${agreed.quantity}`} and only you can use it. It's applied when you add this to your cart.`,
        "See the agreement",
        () => openNegotiation(agreed.negotiationId),
      ]
    : open
      ? [
          myTurn && last ? `The seller offers ${formatMoney(last.unitPrice)} each` : last ? `You offered ${formatMoney(last.unitPrice)} each` : "Your offer is open",
          myTurn ? "Accept it, or come back with your own price." : "Waiting on the seller. We'll tell you when they answer.",
          myTurn ? "Answer the seller" : "See your offer",
          () => openNegotiation(open.id),
        ]
      : [
          "This seller accepts offers",
          "Propose your own price. If the seller agrees you can check out at that price, and only you can use it.",
          "Make an offer",
          onMake,
        ];

  return (
    <View style={[styles.card, { backgroundColor: agreed ? colors.successSoft : colors.accentSoft }]}>
      <View style={styles.head}>
        <Icon name="handshake" size={22} color={agreed ? colors.success : colors.accentInk} />
        <Txt weight="semibold" style={styles.title}>
          {title}
        </Txt>
      </View>
      <Txt variant="label" weight="regular">
        {message}
      </Txt>
      {note && !agreed && !open ? (
        <Txt variant="label" weight="regular" color="muted">
          Seller says: {note}
        </Txt>
      ) : null}
      <Button label={label} variant="outline" onPress={act} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: 16, gap: 8 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { flex: 1 },
  button: { alignSelf: "flex-start", marginTop: 4 },
});
