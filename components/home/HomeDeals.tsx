import { TimeLeft } from "@/components/deals/FlashSaleCountdown";
import { SectionWaiting, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { discountPercent, formatPrice, Icon, Media, Press, Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useDealsHub } from "@/hooks/useDealsHub";
import type { FlashSaleEventItem } from "@/hooks/useFlashSaleEvents";
import { pinned } from "@/utils/homeRows";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const { fill: FILL, ink: INK } = cloth.maize;
const { fill: TAG, ink: TAG_INK } = cloth.dot;
const TILE = 168;
const offBy = (product: CatalogProductItem) => discountPercent(product.price ?? 0, product.oldPrice);

/** A reduction told by its size first: a round tag on the photo, then the price. */
function Reduction({ product, wide }: { product: CatalogProductItem; wide?: number }) {
  const price = formatPrice(product.price ?? 0);
  const was = formatPrice(product.oldPrice ?? 0);
  const off = offBy(product);
  return (
    <Press
      sink={0.97}
      onPress={() => openProductDetail(product, { sourceScreen: "home_deals", storeId: product.storeId })}
      accessibilityLabel={`${off}% off ${product.title}, ${price}, was ${was}`}
      accessibilityHint="Opens the product"
      style={{ width: wide ?? TILE }}
    >
      <Media source={product.image} name={product.title} width={wide ?? TILE} style={[styles.photo, wide ? styles.photoWide : null]} />
      <View style={styles.tag}>
        <Txt weight="extrabold" tabular maxFontSizeMultiplier={1.1} style={styles.off}>
          {`${off}%`}
        </Txt>
        <Txt variant="caption" weight="bold" maxFontSizeMultiplier={1.1} style={styles.offWord}>
          off
        </Txt>
      </View>
      <View style={styles.prices}>
        <Txt weight="extrabold" tabular style={styles.now}>
          {price}
        </Txt>
        <Txt variant="small" tabular style={styles.was}>
          {was}
        </Txt>
      </View>
      <Txt variant="label" weight="medium" numberOfLines={2} style={styles.ink}>
        {product.title}
      </Txt>
    </Press>
  );
}

function SaleRow({ event }: { event: FlashSaleEventItem }) {
  return (
    <Press
      sink={0.98}
      onPress={() => router.push({ pathname: "/(root)/screens/flash-sales", params: { event: event.slug } })}
      accessibilityHint="Opens the flash sale"
      accessibilityLabel={event.title}
      style={styles.sale}
    >
      <Icon name="zap" size={20} color={TAG} filled />
      <View style={styles.grow}>
        <Txt weight="bold" numberOfLines={1} style={styles.saleWords}>
          {event.title}
        </Txt>
        <TimeLeft endsAt={event.endsAt} variant="small" weight="medium" style={styles.saleWords} />
      </View>
      <Icon name="arrow-right" size={20} color="#ffffff" />
    </Press>
  );
}

/** The bright stall on Home: the sales that are running out, and what is reduced. */
export function HomeDeals({ config, inset, width }: HomeSectionProps & { width: number }) {
  const { data, isLoading } = useDealsHub();
  if (isLoading) return <SectionWaiting inset={inset} height={300} label="deals" />;

  const reduced = (data?.dealProducts ?? []).filter((product) => product.stock !== 0 && offBy(product) > 0);
  const products = pinned(reduced, config.featured, (product) => product.id).slice(0, config.limit ?? 8);
  const events = (data?.flashEvents ?? []).slice(0, 1);
  if (!products.length && !events.length) return null;

  return (
    <View style={styles.stall}>
      <View style={[styles.heading, { paddingHorizontal: inset }]}>
        <View style={styles.grow}>
          <Txt variant="title" style={styles.ink}>
            {config.title ?? "Deals"}
          </Txt>
          {config.subtitle ? (
            <Txt variant="label" weight="medium" style={styles.ink}>
              {config.subtitle}
            </Txt>
          ) : null}
        </View>
        <Press
          accessibilityRole="link"
          accessibilityLabel="All deals"
          onPress={() => router.push("/(root)/screens/deals")}
          style={styles.all}
        >
          <Icon name="arrow-right" size={22} strokeWidth={2.6} color={FILL} />
        </Press>
      </View>
      {events.map((event) => (
        <View key={event.id} style={{ paddingHorizontal: inset }}>
          <SaleRow event={event} />
        </View>
      ))}
      {products.length ? (
        <Shelf inset={inset} gap={14}>
          {products.map((product) => (
            <Reduction key={product.id} product={product} wide={products.length === 1 ? Math.min(width - inset * 2, 420) : undefined} />
          ))}
        </Shelf>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stall: { marginTop: 40, paddingVertical: 26, gap: 18, backgroundColor: FILL, borderRadius: radius.sheet, borderCurve: "continuous" },
  heading: { flexDirection: "row", alignItems: "center", gap: 16 },
  all: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: INK },
  grow: { flex: 1 },
  ink: { color: INK },
  photo: { aspectRatio: 1, borderRadius: radius.xl, borderCurve: "continuous" },
  photoWide: { aspectRatio: 4 / 3 },
  tag: { position: "absolute", top: -4, right: -4, width: 62, height: 62, borderRadius: 31, alignItems: "center", justifyContent: "center", backgroundColor: TAG, transform: [{ rotate: "8deg" }] },
  off: { color: TAG_INK, fontSize: 18, lineHeight: 20, letterSpacing: -0.7 },
  offWord: { color: TAG_INK, lineHeight: 13 },
  prices: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 7, marginTop: 10 },
  now: { color: INK, fontSize: 19, lineHeight: 25, letterSpacing: -0.6 },
  was: { color: INK, textDecorationLine: "line-through" },
  sale: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 16, paddingVertical: 10, backgroundColor: INK },
  saleWords: { color: "#ffffff" },
});
