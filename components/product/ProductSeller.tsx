import AssistantEntryButton from "@/components/assistant/AssistantEntryButton";
import { Button, formatPrice, Icon, Media, Press, Rating, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import type { StoreItem } from "@/hooks/useCommerce";
import { openSignInFromApp } from "@/utils/authNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const openStore = (store: StoreItem) => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: store.id } });

/** What it costs to bring this to the shopper's saved place, once ODOS has said. */
export function DeliveryFrom({ amount }: { amount: number | null }) {
  const { colors } = useTheme();
  if (amount === null) return null;
  return (
    <View style={styles.delivery}>
      <Icon name="motorbike" size={20} color={colors.accentInk} />
      <Txt variant="label">{amount > 0 ? `Delivery from ${formatPrice(amount)} to you` : "Free delivery to you"}</Txt>
    </View>
  );
}

/** Who sells it, and who to ask about it. */
export function ProductSeller({ product, store }: { product: CatalogProductItem; store: StoreItem | null }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const message = (shop: StoreItem) =>
    user
      ? router.push({ pathname: "/(root)/screens/productDetails/chat/[vendorId]", params: { vendorId: shop.id, vendorName: shop.title } })
      : openSignInFromApp(router);

  return (
    <View style={styles.block}>
      {store ? (
        <View style={[styles.shop, { backgroundColor: colors.surfaceMuted }]}>
          <Press sink={0.99} onPress={() => openStore(store)} accessibilityLabel={`Sold by ${store.title}`} accessibilityHint="Opens the shop" style={styles.line}>
            <Media source={store.imageUrl ?? store.image} name={store.title} width={56} style={styles.logo} />
            <View style={styles.words}>
              <View style={styles.named}>
                <Txt variant="subheading" numberOfLines={2} style={styles.name}>
                  {store.title}
                </Txt>
                {store.verified ? <Icon name="badge-check" size={18} color={colors.accentInk} /> : null}
              </View>
              {store.rating && !store.isOnVacation ? (
                <Rating value={store.rating} />
              ) : store.city ? (
                <Txt variant="small" color="muted">
                  {store.city}
                </Txt>
              ) : null}
            </View>
            <Icon name="chevron-right" size={20} color={colors.muted} />
          </Press>
          <Button label="Message the seller" icon="message-circle" onPress={() => message(store)} />
        </View>
      ) : null}
      <AssistantEntryButton
        screen="product"
        label="Ask the ODOS Assistant"
        compact
        context={{
          type: "product",
          product_id: product.id,
          product_title: product.title,
          store_id: store?.id ?? null,
          store_name: store?.title ?? null,
          category: product.category ?? null,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  delivery: { flexDirection: "row", alignItems: "center", gap: 8 },
  block: { gap: 14 },
  shop: { borderRadius: radius.xl, borderCurve: "continuous", padding: 16, gap: 16 },
  line: { flexDirection: "row", alignItems: "center", gap: 14 },
  logo: { width: 56, height: 56, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 3 },
  named: { flexDirection: "row", alignItems: "center", gap: 5 },
  name: { flexShrink: 1 },
});
