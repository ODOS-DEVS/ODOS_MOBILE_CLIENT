import AssistantEntryButton from "@/components/assistant/AssistantEntryButton";
import { Button, formatPrice, Icon, ListRow, Media, Press, Rating, RowGroup, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import type { StoreItem } from "@/hooks/useCommerce";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { freeDeliveryFrom } from "@/utils/delivery";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const openStore = (store: StoreItem) => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: store.id } });

/** Getting it, and sending it back: what it costs to bring here once ODOS has said, and where the rules are. */
export function ProductPromises({
  amount,
  badge,
  place,
  paused,
  total,
}: {
  amount: number | null;
  badge?: string;
  /** The shopper's saved town. */
  place?: string | null;
  paused: boolean;
  /** What is chosen comes to this much, which may be enough for the shop to bring it free. */
  total?: number;
}) {
  const limit = freeDeliveryFrom(badge);
  // Out of reach or no address yet: no price is known, so nothing is promised either.
  const earned = amount !== null && limit !== null && total !== undefined && total >= limit;
  const free = amount === 0 || earned;
  const offer = !badge || amount === 0 ? null : earned ? `This order is over ${formatPrice(limit)}, so it comes free.` : `${badge}.`;
  return (
    <RowGroup>
      {paused ? null : (
        <ListRow
          divider
          icon="motorbike"
          title={amount === null ? "Delivery" : free ? "Free delivery" : `Delivery from ${formatPrice(amount)}`}
          description={[place ? `To ${place}.` : "Add your address to see the price.", offer].filter(Boolean).join(" ")}
          onPress={() => router.push("/(root)/screens/profileScreens/Account/Addresses")}
        />
      )}
      <ListRow
        icon="undo-2"
        title="Returns and support"
        description="Damaged, or not what was shown? Ask for a return from your order."
        onPress={() => router.push("/(root)/screens/profileScreens/helpAndSupport/LegalPolicy")}
      />
    </RowGroup>
  );
}

/** Who sells it, and who to ask about it. */
export function ProductSeller({ product, store }: { product: CatalogProductItem; store: StoreItem | null }) {
  const { requireAuth } = useRequireAuth();
  const { colors } = useTheme();
  const message = (shop: StoreItem) => {
    if (!requireAuth({ title: "Log in to chat", message: `Messages with ${shop.title} are kept in your account.` })) return;
    router.push({ pathname: "/(root)/screens/productDetails/chat/[vendorId]", params: { vendorId: shop.id, vendorName: shop.title } });
  };

  return (
    <View style={styles.block}>
      {store ? (
        <View style={[styles.shop, { borderColor: colors.line }]}>
          <Press sink={0.99} onPress={() => openStore(store)} accessibilityLabel={[`Sold by ${store.title}`, store.rating && !store.isOnVacation ? `rated ${store.rating.toFixed(1)}` : store.city].filter(Boolean).join(", ")} accessibilityHint="Opens the shop" style={styles.line}>
            <Media source={store.imageUrl ?? store.image} name={store.title} width={44} style={styles.logo} />
            <View style={styles.words}>
              <View style={styles.named}>
                <Txt variant="label" weight="bold" numberOfLines={2} style={styles.name}>
                  {store.title}
                </Txt>
                {store.verified ? (
                  <View style={styles.mark}>
                    <Icon name="badge-check" size={15} color={colors.accentInk} />
                  </View>
                ) : null}
              </View>
              {store.rating && !store.isOnVacation ? (
                <Rating value={store.rating} />
              ) : store.city ? (
                <Txt variant="small" color="muted">
                  {store.city}
                </Txt>
              ) : null}
            </View>
          </Press>
          <Button size="sm" variant="outline" label="Message" accessibilityLabel={`Message ${store.title}`} icon="message-circle" onPress={() => message(store)} />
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
  block: { gap: 12 },
  shop: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12 },
  line: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 44, height: 44, borderRadius: 22 },
  words: { flex: 1, minWidth: 0, gap: 3 },
  named: { flexDirection: "row", alignItems: "center", gap: 5 },
  name: { flexShrink: 1 },
  mark: { flexShrink: 0 },
});
