import { openNegotiation } from "@/components/negotiation/MakeOfferSheet";
import type { ProductOffer } from "@/components/product/useProductOffer";
import { formatPrice, Icon, Press, Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The seller will talk about the price. The whole panel opens that talk, wherever it has got to. */
export function ProductOfferCard({ offer, note, onMake }: { offer: ProductOffer; note?: string; onMake: () => void }) {
  const { agreed, open } = offer;
  const last = open?.latestOffer;
  const myTurn = open?.awaiting === "customer";
  const look = agreed ? cloth.leaf : cloth.maize;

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
  const ink = { color: look.ink };

  return (
    <Press sink={0.98} onPress={act} accessibilityLabel={[title, amount ? `${formatPrice(amount)} each` : "", message].filter(Boolean).join(". ")} style={[styles.panel, { backgroundColor: look.fill }]}>
      <View style={styles.words}>
        <Txt variant="heading" accessibilityRole="text" style={ink}>
          {title}
        </Txt>
        <Txt variant="small" style={ink}>
          {message}
        </Txt>
      </View>
      <View style={[styles.tag, { backgroundColor: look.soft }]}>
        {amount ? (
          <Txt variant="subheading" weight="extrabold" tabular maxFontSizeMultiplier={1.3} style={{ color: agreed ? cloth.leaf.ink : look.ink }}>
            {formatPrice(amount)}
          </Txt>
        ) : (
          <Icon name="handshake" size={26} color={look.ink} />
        )}
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: radius.xl, borderCurve: "continuous", padding: 20, overflow: "hidden" },
  words: { flex: 1, minWidth: 0, gap: 4 },
  // A price tag hung a little crooked, as in a market.
  tag: { minWidth: 58, minHeight: 58, alignItems: "center", justifyContent: "center", borderRadius: radius.md, paddingHorizontal: 12, transform: [{ rotate: "6deg" }] },
});
