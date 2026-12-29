import { Button, formatMoney, Icon, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import type { Negotiation, NegotiationActor } from "@/services/negotiationService";
import { roundMoney } from "@/utils/cartLines";
import { timeLeft } from "@/utils/negotiationWords";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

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

/** The price both sides settled on, and the way to use it before it runs out. */
export function AgreementCard({ negotiation, viewer }: { negotiation: Negotiation; viewer: NegotiationActor }) {
  const { colors } = useTheme();
  const { addItemsToCart } = useCart();
  const { showSuccessToast } = useToast();
  const agreement = negotiation.agreement;
  const left = useSecondsLeft(agreement?.secondsRemaining ?? 0);
  if (!agreement) return null;

  const live = agreement.status === "accepted" && left > 0;
  const used = agreement.status === "used";
  const { agreedUnitPrice: price, quantity } = agreement;
  const product = {
    id: negotiation.productId,
    title: negotiation.productTitle,
    price: negotiation.currentListedPrice ?? negotiation.listedUnitPrice,
    imageUrl: negotiation.productImageUrl ?? undefined,
    selectedColor: negotiation.selectedColor ?? null,
    selectedSize: negotiation.selectedSize ?? null,
  };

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

  return (
    <View style={[styles.card, { backgroundColor: live || used ? colors.successSoft : colors.surfaceMuted }]}>
      <View style={styles.head}>
        <Icon name={live || used ? "circle-check" : "clock"} size={20} color={live || used ? colors.success : colors.muted} />
        <Txt weight="semibold" style={styles.words}>
          {used ? "Bought at the agreed price" : live ? "Price agreed" : "This agreed price has expired"}
        </Txt>
      </View>
      <View style={styles.price}>
        <Txt variant="title" tabular>
          {formatMoney(price)}
        </Txt>
        <Txt variant="label" color="muted">
          each
        </Txt>
      </View>
      <Txt variant="label" weight="regular" tabular>
        {formatMoney(roundMoney(price * quantity))} for {quantity}, down from {formatMoney(agreement.listedUnitPrice)} each
      </Txt>
      {live ? (
        <Txt variant="label" weight="regular" color="muted">
          {viewer === "customer" ? "" : "Waiting for the buyer to check out. "}Expires in {timeLeft(left)}.
          {viewer === "customer" ? " Only you can use this price." : ""}
        </Txt>
      ) : null}
      {used && agreement.orderNumber ? (
        <Txt variant="label" weight="regular" color="muted">
          Order {agreement.orderNumber}
        </Txt>
      ) : null}
      {viewer === "customer" && live ? (
        <View style={styles.actions}>
          <Button full size="lg" variant="accent" label={`Buy now for ${formatMoney(roundMoney(price * quantity))}`} onPress={buyNow} />
          <Button
            full
            size="lg"
            variant="outline"
            label="Add to cart"
            onPress={() => {
              // The cart asks the server for the agreed price itself; it is sent along so it shows at once.
              void addItemsToCart([{ ...product, storeId: negotiation.storeId, storeName: negotiation.storeName, quantity, negotiatedUnitPrice: price, agreedQuantity: quantity }]);
              showSuccessToast("Added to cart at your agreed price");
            }}
          />
        </View>
      ) : null}
      {viewer === "customer" && !live && !used ? (
        <Button variant="outline" label="Negotiate again" onPress={() => openProductDetail({ id: product.id, title: product.title, imageUrl: product.imageUrl })} style={styles.again} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: 16, gap: 6 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  words: { flex: 1 },
  price: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  actions: { gap: 8, marginTop: 10 },
  again: { alignSelf: "flex-start", marginTop: 8 },
});
