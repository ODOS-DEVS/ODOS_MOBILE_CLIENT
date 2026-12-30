import { Shelf, SectionWaiting, type HomeSectionProps } from "@/components/home/HomeSection";
import { discountPercent, formatPrice, Icon, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useCountdown } from "@/hooks/useCountdown";
import { useDealsHub } from "@/hooks/useDealsHub";
import { useHomeProducts } from "@/hooks/useHomeProducts";
import { splitCountdown } from "@/utils/countdown";
import { pinned } from "@/utils/homeRows";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const TILE = 116;
const offBy = (product: CatalogProductItem) => discountPercent(product.price ?? 0, product.oldPrice);
const two = (value: number) => String(value).padStart(2, "0");

/** The time left on the sale, a box for each part of it. */
function Clock({ endsAt }: { endsAt?: string | null }) {
  const { colors } = useTheme();
  const seconds = useCountdown(endsAt);
  if (seconds <= 0) return null;
  const { days, hours, minutes, seconds: rest } = splitCountdown(seconds);
  const parts = days > 0 ? [`${days}d`, `${two(hours)}h`, `${two(minutes)}m`] : [two(hours), two(minutes), two(rest)];
  return (
    <View accessible accessibilityLabel={`Ends in ${days} days, ${hours} hours and ${minutes} minutes`} style={styles.clock}>
      {parts.map((part, index) => (
        <View key={index} style={[styles.box, { backgroundColor: colors.foreground }]}>
          <Txt variant="caption" weight="bold" color="background" tabular maxFontSizeMultiplier={1.2}>
            {part}
          </Txt>
        </View>
      ))}
    </View>
  );
}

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
  const { data, isLoading } = useDealsHub();
  const { products: onSale } = useHomeProducts("sale");
  if (isLoading) return <SectionWaiting inset={inset} height={170} label="deals" />;

  const reduced = onSale.filter((product) => offBy(product) > 0);
  const products = pinned(reduced, config.featured, (product) => product.id).slice(0, config.limit ?? 10);
  const sale = data?.flashEvents?.[0];
  if (!products.length) return null;
  const open = () =>
    sale ? router.push({ pathname: "/(root)/screens/flash-sales", params: { event: sale.slug } }) : router.push("/(root)/screens/deals");

  return (
    <View style={styles.section}>
      <View style={[styles.heading, { paddingHorizontal: inset }]}>
        {sale ? <Icon name="zap" size={18} color={colors.accent} filled /> : null}
        <Txt variant="heading" numberOfLines={1} style={styles.name}>
          {config.title ?? (sale ? "Flash sale" : "Deals")}
        </Txt>
        {sale ? <Clock endsAt={sale.endsAt} /> : null}
        <View style={styles.grow} />
        <Press accessibilityRole="link" accessibilityLabel="See all deals" onPress={open} hitSlop={8} style={styles.all}>
          <Txt variant="label" color="muted">
            See all
          </Txt>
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
  clock: { flexDirection: "row", gap: 3 },
  box: { minWidth: 26, alignItems: "center", borderRadius: 5, paddingHorizontal: 5, paddingVertical: 3 },
  tile: { width: TILE },
  photo: { width: TILE, height: TILE, borderRadius: radius.md },
  tag: { position: "absolute", top: 6, left: 6, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  price: { marginTop: 7, fontSize: 14.5 },
  was: { textDecorationLine: "line-through" },
});
