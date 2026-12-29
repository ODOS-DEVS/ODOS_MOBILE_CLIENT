import { TimeLeft } from "@/components/deals/FlashSaleCountdown";
import { SectionWaiting, type HomeSectionProps } from "@/components/home/HomeSection";
import { discountPercent, formatPrice, Icon, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useDealsHub } from "@/hooks/useDealsHub";
import type { FlashSaleEventItem } from "@/hooks/useFlashSaleEvents";
import { pinned } from "@/utils/homeRows";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const offBy = (product: CatalogProductItem) => discountPercent(product.price ?? 0, product.oldPrice);

/** A reduction told by its size first, then what it is on. */
function Reduction({ product, width, lead = false }: { product: CatalogProductItem; width: number; lead?: boolean }) {
  const price = product.price ?? 0;
  const was = product.oldPrice ?? 0;
  const off = offBy(product);
  const words = (
    <View style={lead ? styles.leadWords : styles.words}>
      <Txt color="onPanel" weight="bold" tabular maxFontSizeMultiplier={1.3} style={lead ? styles.bigOff : styles.off}>
        {off}% off
      </Txt>
      <Txt variant="label" color="onPanel" numberOfLines={lead ? 3 : 2}>
        {product.title}
      </Txt>
      <View style={styles.prices}>
        <Txt weight="semibold" color="onPanel" tabular>
          {formatPrice(price)}
        </Txt>
        <Txt variant="small" color="onPanelMuted" tabular style={styles.was}>
          {formatPrice(was)}
        </Txt>
      </View>
    </View>
  );
  const photo = lead ? Math.round(width * 0.48) : width;
  return (
    <Press
      sink={0.985}
      onPress={() => openProductDetail(product, { sourceScreen: "home_deals", storeId: product.storeId })}
      accessibilityLabel={`${off}% off ${product.title}, ${formatPrice(price)}, was ${formatPrice(was)}`}
      accessibilityHint="Opens the product"
      style={[{ width }, lead ? styles.lead : null]}
    >
      <Media source={product.image} name={product.title} width={photo} style={{ width: photo, aspectRatio: lead ? 4 / 5 : 1, borderRadius: radius.lg }} />
      {words}
    </Press>
  );
}

function SaleRow({ event }: { event: FlashSaleEventItem }) {
  const { colors } = useTheme();
  return (
    <Press
      sink={0.99}
      onPress={() => router.push({ pathname: "/(root)/screens/flash-sales", params: { event: event.slug } })}
      accessibilityHint="Opens the flash sale"
      accessibilityLabel={event.title}
      style={[styles.sale, { backgroundColor: colors.panelRaised }]}
    >
      <Icon name="zap" size={18} color={colors.accentOnDark} filled />
      <View style={styles.grow}>
        <Txt variant="label" weight="semibold" color="onPanel" numberOfLines={1}>
          {event.title}
        </Txt>
        <TimeLeft endsAt={event.endsAt} variant="small" color="onPanelMuted" />
      </View>
      <Icon name="chevron-right" size={18} color={colors.onPanelMuted} />
    </Press>
  );
}

/** The dark stall on Home: what is reduced, and the sales that are running out. */
export function HomeDeals({ config, inset, width }: HomeSectionProps & { width: number }) {
  const { colors } = useTheme();
  const { data, isLoading } = useDealsHub();
  if (isLoading) return <SectionWaiting inset={inset} height={300} label="deals" />;

  const reduced = (data?.dealProducts ?? []).filter((product) => product.stock !== 0 && offBy(product) > 0);
  const products = pinned(reduced, config.featured, (product) => product.id).slice(0, Math.min(config.limit ?? 3, 3));
  const events = (data?.flashEvents ?? []).slice(0, 2);
  if (!products.length && !events.length) return null;

  const inner = width - inset * 2;
  // A tablet has room for all three in one row. Stacked there, one photo would fill the screen.
  const isWide = inner >= 640;
  const small = isWide ? Math.min(Math.round(inner * 0.24), 240) : (inner - GAP) / 2;
  const [first, ...others] = products;

  return (
    <View style={[styles.stall, { backgroundColor: colors.panel, paddingHorizontal: inset }]}>
      <View style={styles.heading}>
        <Txt variant="heading" color="onPanel" style={styles.grow}>
          {config.title ?? "Deals you don’t want to miss"}
        </Txt>
        <Press accessibilityRole="link" onPress={() => router.push("/(root)/screens/deals")} hitSlop={6} style={styles.all}>
          <Txt variant="label" color="onPanelMuted">
            All deals
          </Txt>
          <Icon name="chevron-right" size={16} color={colors.onPanelMuted} />
        </Press>
      </View>
      <Txt variant="label" weight="regular" color="onPanelMuted">
        {config.subtitle ?? "Real reductions from vendors across ODOS."}
      </Txt>
      {events.map((event) => (
        <SaleRow key={event.id} event={event} />
      ))}
      {products.length === 2 ? (
        <View style={styles.pair}>
          {products.map((product) => (
            <Reduction key={product.id} product={product} width={small} />
          ))}
        </View>
      ) : first ? (
        <View style={isWide ? styles.wide : null}>
          <Reduction product={first} width={isWide ? Math.min(inner - (small + GAP) * others.length, 560) : inner} lead />
          {others.length ? (
            <View style={styles.pair}>
              {others.map((product) => (
                <Reduction key={product.id} product={product} width={small} />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const GAP = 12;

const styles = StyleSheet.create({
  wide: { flexDirection: "row", alignItems: "flex-start", gap: GAP },
  stall: { marginTop: 40, paddingTop: 28, paddingBottom: 32 },
  heading: { flexDirection: "row", alignItems: "center", gap: 16 },
  all: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 36 },
  grow: { flex: 1 },
  sale: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 10, marginTop: 14 },
  lead: { flexDirection: "row", alignItems: "center", gap: 18, marginTop: 20 },
  leadWords: { flex: 1, gap: 6 },
  words: { gap: 3, marginTop: 10 },
  bigOff: { fontSize: 38, lineHeight: 42, letterSpacing: -1.4 },
  off: { fontSize: 20, lineHeight: 26, letterSpacing: -0.5 },
  prices: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 },
  was: { textDecorationLine: "line-through" },
  pair: { flexDirection: "row", gap: GAP, marginTop: 20 },
});
