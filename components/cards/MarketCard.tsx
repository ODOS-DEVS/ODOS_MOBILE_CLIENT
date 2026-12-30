import { closedWords } from "@/components/cards/StoreCard";
import { OpenLine } from "@/components/store/PlaceCard";
import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import type { CountedMarket } from "@/hooks/useMarketsWithCounts";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const FACES = 3;

export const shopCount = (count: number) => `${count} ${count === 1 ? "shop" : "shops"}`;

/** How much of a market can serve someone now. */
export function openWords(stores: StoreItem[]) {
  const open = stores.filter((store) => !closedWords(store)).length;
  if (!stores.length) return null;
  if (stores.length === 1) return closedWords(stores[0]) ?? "Open now";
  return open === 0 ? "Closed now" : open === stores.length ? "All open now" : `${open} of ${stores.length} open now`;
}

const openMarket = ({ slug, title }: CountedMarket) => router.push({ pathname: "/(root)/screens/markets/[slug]", params: { slug, title } });

/** A market shown by its shops: one photo, two side by side, or a large one with two beside it. */
export function MarketCover({ stores, name, width, height }: { stores: StoreItem[]; name: string; width: number; height: number }) {
  const photos = stores.filter(({ imageBanner, image }) => imageBanner ?? image).slice(0, 3);
  if (!photos.length) return <Media source={null} name={name} width={width} style={{ width, height }} />;
  const large = photos.length === 1 ? width : photos.length === 2 ? (width - 2) / 2 : Math.round(width * 0.62);
  const photo = (store: StoreItem, wide: number, high: number) => (
    <Media key={store.id} source={store.imageBanner ?? store.image} name={store.title} width={wide} style={{ width: wide, height: high }} />
  );
  return (
    <View style={[styles.cover, { width, height }]}>
      {photo(photos[0], large, height)}
      {photos.length === 1 ? null : (
        <View style={styles.beside}>{photos.slice(1).map((store) => photo(store, width - large - 2, photos.length === 2 ? height : (height - 2) / 2))}</View>
      )}
    </View>
  );
}

/** A market people sell in: its shops' photos, its mark and name, and who is there. */
export default function MarketCard({ market, width }: { market: CountedMarket; width: number }) {
  const { colors } = useTheme();
  const { title, stores } = market;
  const now = openWords(stores);
  const inner = width - 2;
  return (
    <Press
      sink={0.98}
      accessibilityLabel={[title, shopCount(stores.length), now].filter(Boolean).join(", ")}
      accessibilityHint="Opens the market"
      onPress={() => openMarket(market)}
      style={[styles.card, { width, borderColor: colors.line }]}
    >
      <MarketCover stores={stores} name={title} width={inner} height={Math.round(inner / 2.3)} />
      <View style={styles.foot}>
        <Media source={market.image} name={title} width={48} style={[styles.mark, { borderColor: colors.line }]} />
        <View style={styles.words}>
          <Txt variant="subheading" numberOfLines={1}>
            {title}
          </Txt>
          <Txt variant="small" color="muted" numberOfLines={1}>
            {shopCount(stores.length)}
          </Txt>
          {now ? <OpenLine isOpen={stores.some((store) => !closedWords(store))}>{now}</OpenLine> : null}
        </View>
        {stores.length > 1 && width > 300 ? (
          <View style={styles.faces}>
            {stores.slice(0, FACES).map((store, index) => (
              <Media
                key={store.id}
                source={store.logoImage ?? store.image}
                name={store.title}
                width={30}
                style={[styles.face, { borderColor: colors.line, marginLeft: index ? -6 : 0 }]}
              />
            ))}
          </View>
        ) : null}
      </View>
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
  cover: { flexDirection: "row", gap: 2 },
  beside: { gap: 2 },
  card: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" },
  foot: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  mark: { width: 48, height: 48, borderRadius: 24, borderWidth: 1 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  faces: { flexDirection: "row" },
  face: { width: 30, height: 30, borderRadius: 15, borderWidth: 1 },
  quiet: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 10 },
  small: { width: 40, height: 40, borderRadius: 20 },
});
