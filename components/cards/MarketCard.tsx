import { closedWords } from "@/components/cards/StoreCard";
import { Icon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Skeleton } from "@/components/ui/Skeleton";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { MARKET_TASTE, useMarketProducts } from "@/hooks/useMarketProducts";
import type { CountedMarket } from "@/hooks/useMarketsWithCounts";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const MARK = 44;
const GAP = 6;

/** "2 shops, 1 open now" */
export function marketWords(stores: StoreItem[]) {
  const open = stores.filter((store) => !closedWords(store)).length;
  const shops = `${stores.length} ${stores.length === 1 ? "shop" : "shops"}`;
  if (open === 0) return `${shops}, ${(stores.length === 1 && closedWords(stores[0])?.replace(/^O/, "o")) || "closed now"}`;
  return stores.length === open ? `${shops}, open now` : `${shops}, ${open} open now`;
}

const openMarket = ({ slug, title }: CountedMarket) => router.push({ pathname: "/(root)/screens/markets/[slug]", params: { slug, title } });

/** A market people sell in: its name, and a few of the things on sale there today. */
export default function MarketCard({ market, width }: { market: CountedMarket; width: number }) {
  const { colors } = useTheme();
  const { title, stores } = market;
  const { products, isLoading } = useMarketProducts(stores, { perShop: MARKET_TASTE, enabled: true });
  const across = width > 520 ? 6 : width > 300 ? 4 : 3;
  const size = Math.floor((width - GAP * (across - 1)) / across);
  const goods = products.filter(({ image }) => image).slice(0, across);
  const words = marketWords(stores);
  return (
    <Press sink={0.985} accessibilityLabel={`${title}, ${words}`} accessibilityHint="Opens the market" onPress={() => openMarket(market)} style={[styles.card, { width }]}>
      <View style={styles.head}>
        <Media source={market.image} name={title} width={MARK} style={[styles.mark, { borderColor: colors.line }]} />
        <View style={styles.words}>
          <Txt variant="subheading" numberOfLines={1}>
            {title}
          </Txt>
          <Txt variant="small" color="muted" numberOfLines={1}>
            {words}
          </Txt>
        </View>
        <Icon name="chevron-right" size={18} color={colors.muted} />
      </View>
      {isLoading ? (
        <Skeleton height={size} round={radius.md} />
      ) : goods.length ? (
        <View style={styles.goods}>
          {goods.map((product) => (
            <Media key={product.id} source={product.image} name={product.title} width={size} style={{ width: size, height: size, borderRadius: radius.md }} />
          ))}
        </View>
      ) : null}
    </Press>
  );
}

/** A market nobody is selling from yet: just its mark and name. */
export function QuietMarket({ market, width }: { market: CountedMarket; width: number }) {
  const { colors } = useTheme();
  return (
    <Press
      sink={0.97}
      accessibilityLabel={`${market.title}, nothing on sale yet`}
      onPress={() => openMarket(market)}
      style={[styles.quiet, { width, borderColor: colors.line }]}
    >
      <Media source={market.image} name={market.title} width={40} style={styles.small} />
      <Txt variant="label" numberOfLines={2} style={styles.words}>
        {market.title}
      </Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  mark: { width: MARK, height: MARK, borderRadius: MARK / 2, borderWidth: 1 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  goods: { flexDirection: "row", gap: GAP },
  quiet: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 10 },
  small: { width: 40, height: 40, borderRadius: 20 },
});
