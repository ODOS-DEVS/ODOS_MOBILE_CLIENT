import { openNegotiation } from "@/components/negotiation/MakeOfferSheet";
import type { ProductOffer } from "@/components/product/useProductOffer";
import { formatPrice, Icon, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The seller will talk about the price. The whole line opens that talk, wherever it has got to. */
export function ProductOfferCard({ offer, note, onMake }: { offer: ProductOffer; note?: string; onMake: () => void }) {
  const { colors } = useTheme();
  const { agreed, open } = offer;
  const last = open?.latestOffer;
  const myTurn = open?.awaiting === "customer";

  const [title, message, act] = agreed
    ? [
        "You have a deal",
        `${agreed.quantity === 1 ? "For one" : `For up to ${agreed.quantity}`}, and only for you. It's used when you add this to your cart.`,
        () => openNegotiation(agreed.negotiationId),
      ]
    : open
      ? [
          myTurn ? "The seller answered" : "You made an offer",
          myTurn ? "Take it, or come back with your own price." : "We'll tell you when the seller answers.",
          () => openNegotiation(open.id),
        ]
      : ["Name your price", note ? `The seller says: ${note}` : "This seller takes offers. If they say yes, the price is yours alone.", onMake];
  const amount = agreed?.unitPrice ?? last?.unitPrice;

  return (
    <Press
      sink={0.985}
      onPress={act}
      accessibilityLabel={[title, amount ? `${formatPrice(amount)} each` : "", message].filter(Boolean).join(". ")}
      style={[styles.panel, { backgroundColor: colors.accentSoft }]}
    >
      <Icon name="handshake" size={22} color={colors.accentInk} />
      <View style={styles.words}>
        <Txt variant="label" weight="bold">
          {title}
        </Txt>
        <Txt variant="small">{message}</Txt>
      </View>
      {amount ? (
        <Txt variant="subheading" tabular>
          {formatPrice(amount)}
        </Txt>
      ) : null}
      <Icon name="chevron-right" size={18} color={colors.foreground} />
    </Press>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 14, paddingVertical: 12 },
  words: { flex: 1, minWidth: 0, gap: 1 },
});
