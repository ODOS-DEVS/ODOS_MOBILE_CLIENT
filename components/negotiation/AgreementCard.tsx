import { Pop } from "@/components/brand/Reveal";
import { BottomBar, Button, formatMoney, formatPrice, Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import type { Negotiation, NegotiationActor } from "@/services/negotiationService";
import { roundMoney } from "@/utils/cartLines";
import { timeLeft } from "@/utils/negotiationWords";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet } from "react-native";

/** Counts down from the server's own number, so a phone with the wrong time can't show a dead deal as live. */
function useSecondsLeft(from: number) {
  const [state, setState] = useState({ from, left: from });
  if (state.from !== from) setState({ from, left: from });
  useEffect(() => {
    if (from <= 0) return;
    const start = Date.now();
    const timer = setInterval(() => setState({ from, left: Math.max(0, from - Math.floor((Date.now() - start) / 1000)) }), 15_000);
    return () => clearInterval(timer);
  }, [from]);
  return state.left;
}

/** Where the deal stands: live until it is used or runs out. */
function useDeal({ agreement }: Negotiation) {
  const left = useSecondsLeft(agreement?.secondsRemaining ?? 0);
  return { left, live: agreement?.status === "accepted" && left > 0, used: agreement?.status === "used" };
}

/** The end of the talk: the price both sides settled on. */
export function AgreementCard({ negotiation, viewer }: { negotiation: Negotiation; viewer: NegotiationActor }) {
  const { colors } = useTheme();
  const { agreement } = negotiation;
  const { left, live, used } = useDeal(negotiation);
  if (!agreement) return null;

  const { agreedUnitPrice: price, quantity } = agreement;
  const alive = live || used;
  const ink = { color: alive ? cloth.leaf.ink : colors.foreground };
  return (
    <Pop delay={320} style={[styles.panel, { backgroundColor: alive ? cloth.leaf.fill : colors.surfaceMuted }, live ? styles.crooked : null]}>
      <Txt variant="subheading" style={ink}>
        {used ? "Bought at your price" : live ? "It's a deal" : "This deal ran out"}
      </Txt>
      <Txt variant="hero" accessibilityRole="text" tabular adjustsFontSizeToFit numberOfLines={1} style={ink}>
        {formatPrice(price)}
      </Txt>
      <Txt variant="label" align="center" tabular style={ink}>
        {quantity > 1 ? `each. ${formatMoney(roundMoney(price * quantity))} for ${quantity}` : "for one"}, instead of {formatPrice(agreement.listedUnitPrice)}
      </Txt>
      {live || (used && agreement.orderNumber) ? (
        <Txt variant="small" align="center" style={[ink, styles.foot]}>
          {used ? `Order ${agreement.orderNumber}` : viewer === "customer" ? `Only you can use it, for the next ${timeLeft(left)}` : `The buyer has ${timeLeft(left)} left to check out`}
        </Txt>
      ) : null}
    </Pop>
  );
}

/** What the shopper can do with the deal. */
export function AgreementBar({ negotiation }: { negotiation: Negotiation }) {
  const { addItemsToCart } = useCart();
  const { showSuccessToast } = useToast();
  const { live, used } = useDeal(negotiation);
  const { agreement } = negotiation;
  if (!agreement || used) return null;

  const { agreedUnitPrice: price, quantity } = agreement;
  const product = {
    id: negotiation.productId,
    title: negotiation.productTitle,
    price: negotiation.currentListedPrice ?? negotiation.listedUnitPrice,
    imageUrl: negotiation.productImageUrl ?? undefined,
    selectedColor: negotiation.selectedColor ?? null,
    selectedSize: negotiation.selectedSize ?? null,
  };
  if (!live) {
    return (
      <BottomBar>
        <Button size="lg" label="Make another offer" onPress={() => openProductDetail({ id: product.id, title: product.title, imageUrl: product.imageUrl })} style={styles.main} />
      </BottomBar>
    );
  }

  const buyNow = () =>
    router.push({
      pathname: "/(root)/screens/Checkout",
      params: {
        ...product,
        price: String(product.price),
        imageUrl: product.imageUrl ?? "",
        selectedColor: product.selectedColor ?? "",
        selectedSize: product.selectedSize ?? "",
        quantity: String(quantity),
      },
    });
  const add = () => {
    // The cart asks the server for the agreed price itself; it is sent along so it shows at once.
    void addItemsToCart([{ ...product, storeId: negotiation.storeId, storeName: negotiation.storeName, quantity, negotiatedUnitPrice: price, agreedQuantity: quantity }]);
    showSuccessToast("Added to cart at your agreed price");
  };
  return (
    <BottomBar>
      <Button size="lg" variant="outline" label="Add to cart" onPress={add} style={styles.side} />
      <Button size="lg" variant="accent" label="Buy now" accessibilityLabel={`Buy now for ${formatMoney(roundMoney(price * quantity))}`} onPress={buyNow} style={styles.main} />
    </BottomBar>
  );
}

const styles = StyleSheet.create({
  panel: { alignItems: "center", borderRadius: radius.xl, borderCurve: "continuous", paddingHorizontal: 22, paddingVertical: 24, gap: 4 },
  // Slapped down on the table, a little askew.
  crooked: { transform: [{ rotate: "-2deg" }] },
  foot: { marginTop: 8, opacity: 0.85 },
  main: { flex: 1 },
  side: { flex: 1, paddingHorizontal: 10 },
});
