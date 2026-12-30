import { ProductTile } from "@/components/cards/ProductTile";
import { closedWords, openStore } from "@/components/cards/StoreCard";
import { CardSkeleton, formatPrice, Icon, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import type { StoreItem } from "@/hooks/useCommerce";
import { openProductDetail } from "@/utils/productNavigation";
import React from "react";
import { FlatList, StyleSheet, View } from "react-native";

const LOGO = 40;
const TILE = 140;

/** Whose stall this is. Tapping it goes into the shop. */
export function StallName({ store, inset }: { store: StoreItem; inset: number }) {
  const { colors } = useTheme();
  const fee = store.deliveryFeeFrom;
  const delivery = store.deliveryBadge?.replace(/^Free/, "free") ?? (typeof fee !== "number" ? null : fee > 0 ? `delivery ${formatPrice(fee)}+` : "free delivery");
  const line = [closedWords(store) ?? "Open now", delivery].filter(Boolean).join(", ");
  return (
    <Press
      sink={0.99}
      onPress={() => openStore(store)}
      accessibilityLabel={`${store.title}${store.verified ? ", checked by ODOS" : ""}. ${line}`}
      accessibilityHint="Opens the shop"
      style={[styles.name, { paddingHorizontal: inset }]}
    >
      <Media source={store.logoImage ?? store.image} name={store.title} width={LOGO} style={[styles.logo, { borderColor: colors.line }]} />
      <View style={styles.words}>
        <View style={styles.title}>
          <Txt variant="subheading" numberOfLines={1} style={styles.shrink}>
            {store.title}
          </Txt>
          {store.verified ? <Icon name="badge-check" size={15} color={colors.accentInk} strokeWidth={2.25} /> : null}
        </View>
        <Txt variant="small" color="muted" numberOfLines={1}>
          {line}
        </Txt>
      </View>
      <Txt variant="label" color="accentInk">
        Visit
      </Txt>
    </Press>
  );
}

/** One shop in the market, with its goods laid out in a row under its name. */
export function MarketStall({ store, products, isLoading, inset }: { store: StoreItem; products: CatalogProductItem[]; isLoading: boolean; inset: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.stall}>
      <StallName store={store} inset={inset} />
      {products.length ? (
        <FlatList
          horizontal
          data={products}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          initialNumToRender={4}
          contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}
          renderItem={({ item }) => (
            <ProductTile product={item} width={TILE} hideSeller onPress={() => openProductDetail(item, { sourceScreen: "market", storeId: item.storeId })} />
          )}
          ListFooterComponent={
            <Press onPress={() => openStore(store)} accessibilityLabel={`See everything at ${store.title}`} style={[styles.more, { backgroundColor: colors.surfaceMuted }]}>
              <Icon name="arrow-right" size={20} color={colors.foreground} />
              <Txt variant="label" align="center">
                See the shop
              </Txt>
            </Press>
          }
        />
      ) : isLoading ? (
        <View accessibilityLabel={`Loading ${store.title}`} style={[styles.row, styles.waiting, { paddingHorizontal: inset }]}>
          {[0, 1, 2].map((index) => (
            <CardSkeleton key={index} width={TILE} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stall: { gap: 12 },
  name: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  logo: { width: LOGO, height: LOGO, borderRadius: radius.md, borderWidth: 1 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  title: { flexDirection: "row", alignItems: "center", gap: 4 },
  shrink: { flexShrink: 1 },
  row: { gap: 12 },
  waiting: { flexDirection: "row", overflow: "hidden" },
  more: { width: 104, height: TILE, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", gap: 6 },
});
