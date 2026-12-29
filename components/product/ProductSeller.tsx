import AssistantEntryButton from "@/components/assistant/AssistantEntryButton";
import { formatMoney, Icon, ListRow, Media, Press, Rating, RowGroup, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import type { StoreItem } from "@/hooks/useCommerce";
import { useDeliveryQuote } from "@/hooks/useDeliveryQuote";
import { openSignInFromApp } from "@/utils/authNavigation";
import type { CartLine } from "@/utils/cartLines";
import { matchGhanaRegion } from "@/utils/ghanaLocations";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const openStore = (store: StoreItem) => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: store.id } });

/** Who sells it, above its name. */
export function SellerLine({ store }: { store: StoreItem }) {
  const { colors } = useTheme();
  return (
    <Press sink={0.99} onPress={() => openStore(store)} accessibilityLabel={`Sold by ${store.title}`} accessibilityHint="Opens the store" style={styles.line}>
      <Media source={store.imageUrl ?? store.image} name={store.title} width={32} style={[styles.logo, { borderColor: colors.line }]} />
      <Txt variant="label" weight="semibold" numberOfLines={1} style={styles.name}>
        {store.title}
      </Txt>
      {store.rating && !store.isOnVacation ? <Rating value={store.rating} /> : null}
      <Icon name="chevron-right" size={18} color={colors.muted} />
    </Press>
  );
}

/** How it reaches the shopper, and who to ask about it. */
export function ProductSeller({
  product,
  store,
  line,
  address,
}: {
  product: CatalogProductItem;
  store: StoreItem | null;
  line: CartLine | null;
  address: { region: string; city: string } | null;
}) {
  const { user } = useAuth();
  const region = address ? matchGhanaRegion(address.region) : null;
  const { quote, isCurrent } = useDeliveryQuote({
    lines: line ? [line] : [],
    region,
    city: address?.city || null,
    method: "economy",
    enabled: Boolean(line && region),
  });
  const prices = isCurrent && quote ? quote.options.filter((option) => option.available) : [];
  const cheapest = prices.length > 0 ? prices.reduce((best, next) => (next.amount < best.amount ? next : best)) : null;

  return (
    <View style={styles.block}>
      <View style={styles.words}>
        <Txt weight="semibold">{store ? `Delivered by ${store.title}` : "Delivered by the vendor"}</Txt>
        <Txt variant="label" weight="regular" color="muted">
          This vendor packs your items and delivers them with their own riders, separately from other stores in your cart.
        </Txt>
        {cheapest && address ? (
          <Txt variant="label" weight="regular">
            To {address.city}: {cheapest.amount > 0 ? `from ${formatMoney(cheapest.amount)}` : "free delivery"}, {cheapest.eta}
          </Txt>
        ) : null}
      </View>
      {store ? (
        <RowGroup>
          <ListRow
            icon="message-circle"
            title="Message the seller"
            onPress={() =>
              user
                ? router.push({
                    pathname: "/(root)/screens/productDetails/chat/[vendorId]",
                    params: { vendorId: store.id, vendorName: store.title },
                  })
                : openSignInFromApp(router)
            }
          />
        </RowGroup>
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
  line: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 },
  logo: { width: 32, height: 32, borderRadius: radius.md, borderWidth: 1 },
  name: { flex: 1 },
  block: { gap: 14 },
  words: { gap: 4 },
});
