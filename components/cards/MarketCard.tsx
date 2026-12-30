import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CountedMarket } from "@/hooks/useMarketsWithCounts";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const vendors = (count: number) => (count === 0 ? "No vendors yet" : `${count} ${count === 1 ? "vendor" : "vendors"}`);

/** A physical market: its picture, its name, and how many sell there. */
export default function MarketCard({ market, width }: { market: CountedMarket; width: number }) {
  const { colors } = useTheme();
  return (
    <Press
      sink={0.98}
      accessibilityLabel={`${market.title}, ${vendors(market.storeCount)}`}
      accessibilityHint="Opens the market"
      onPress={() => router.push({ pathname: "/(root)/screens/markets/[slug]", params: { slug: market.slug, title: market.title } })}
      style={[styles.card, { width, borderColor: colors.line }]}
    >
      <Media source={market.image} name={market.title} width={68} style={styles.photo} />
      <View style={styles.words}>
        <Txt variant="subheading" numberOfLines={2}>
          {market.title}
        </Txt>
        <Txt variant="small" color="muted" numberOfLines={1}>
          {vendors(market.storeCount)}
        </Txt>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 10 },
  photo: { width: 68, height: 68, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 2 },
});
