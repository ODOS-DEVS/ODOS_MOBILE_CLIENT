import { FlashClock } from "@/components/deals/FlashSaleCountdown";
import { Shelf, SectionWaiting, type HomeSectionProps } from "@/components/home/HomeSection";
import { discountPercent, formatPrice, Icon, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useWhenOver } from "@/hooks/useCountdown";
import { useDealsHub } from "@/hooks/useDealsHub";
import { useHomeProducts } from "@/hooks/useHomeProducts";
import { pinned } from "@/utils/homeRows";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

const TILE = 116;
const offBy = (product: CatalogProductItem) => discountPercent(product.price ?? 0, product.oldPrice);

function Reduction({ product }: { product: CatalogProductItem }) {
  const { colors } = useTheme();
  const price = formatPrice(product.price ?? 0);
  const was = formatPrice(product.oldPrice ?? 0);
  const off = offBy(product);
  return (
    <Press
      sink={0.97}
      onPress={() => openProductDetail(product, { sourceScreen: "home_deals", storeId: product.storeId })}
      accessibilityLabel={`${off}% off ${product.title}, ${price}, was ${was}`}
      accessibilityHint="Opens the product"
      style={styles.tile}
    >
      <Media source={product.image} name={product.title} width={TILE} style={styles.photo} />
      <View style={[styles.tag, { backgroundColor: colors.accent }]}>
        <Txt variant="caption" weight="bold" color="accentForeground" tabular maxFontSizeMultiplier={1.2}>
          {`−${off}%`}
        </Txt>
      </View>
      <Txt variant="label" weight="bold" color="accentInk" tabular style={styles.price}>
        {price}
      </Txt>
      <Txt variant="caption" color="muted" tabular style={styles.was}>
        {was}
      </Txt>
    </Press>
  );
}

/** What is reduced, in one slim row, with the clock when a sale is running. */
export function HomeDeals({ config, inset }: HomeSectionProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { data, isLoading, refresh } = useDealsHub();
  const { reduced: onSale } = useHomeProducts();
  const running = data?.flashEvents?.[0];
  useWhenOver(running?.endsAt, () => void refresh());
  if (isLoading) return <SectionWaiting inset={inset} height={170} label="deals" />;

  const cheaper = onSale.filter((product) => offBy(product) > 0);
  const inSale = running ? cheaper.filter((product) => product.flashSaleEventSlug === running.slug) : [];
  // The clock is only true of what is in the sale, so nothing else sits under it.
  const sale = inSale.length ? running : undefined;
  const products = pinned(sale ? inSale : cheaper, config.featured, (product) => product.id).slice(0, config.limit ?? 10);
  if (!products.length) return null;
  // On the smallest phones the name of the sale and its clock need the room.
  const tight = Boolean(sale) && width < 360;
  const open = () =>
    sale ? router.push({ pathname: "/(root)/screens/flash-sales", params: { event: sale.slug } }) : router.push("/(root)/screens/deals");

  return (
    <View style={styles.section}>
      <View style={[styles.heading, { paddingHorizontal: inset }]}>
        {sale ? <Icon name="zap" size={18} color={colors.accent} filled /> : null}
        <Txt variant="heading" numberOfLines={1} style={styles.name}>
          {config.title ?? (sale ? "Flash sale" : "Deals")}
        </Txt>
        {sale ? <FlashClock endsAt={sale.endsAt} /> : null}
        <View style={styles.grow} />
        <Press accessibilityRole="link" accessibilityLabel="See all deals" onPress={open} hitSlop={8} style={styles.all}>
          {tight ? null : (
            <Txt variant="label" color="muted">
              See all
            </Txt>
          )}
          <Icon name="chevron-right" size={15} color={colors.muted} />
        </Press>
      </View>
      <Shelf inset={inset} gap={10}>
        {products.map((product) => (
          <Reduction key={product.id} product={product} />
        ))}
      </Shelf>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 26 },
  heading: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  name: { flexShrink: 1 },
  grow: { flex: 1 },
  all: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 32 },
  tile: { width: TILE },
  photo: { width: TILE, height: TILE, borderRadius: radius.md },
  tag: { position: "absolute", top: 6, left: 6, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  price: { marginTop: 7, fontSize: 14.5 },
  was: { textDecorationLine: "line-through" },
});
