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

/** A physical market, tall like the sign at its gate. */
export default function MarketCard({ market, width }: { market: CountedMarket; width: number }) {
  const { colors } = useTheme();
  return (
    <Press
      sink={0.98}
      accessibilityLabel={`${market.title}, ${vendors(market.storeCount)}`}
      accessibilityHint="Opens the market"
      onPress={() => router.push({ pathname: "/(root)/screens/markets/[slug]", params: { slug: market.slug, title: market.title } })}
      style={{ width }}
    >
      <Media source={market.image} name={market.title} width={width} style={styles.photo}>
        <View style={[styles.sign, { backgroundColor: colors.surface }]}>
          <Txt variant="label" weight="semibold" numberOfLines={2}>
            {market.title}
          </Txt>
          <Txt variant="small" color="muted" numberOfLines={1}>
            {vendors(market.storeCount)}
          </Txt>
        </View>
      </Media>
    </Press>
  );
}

const styles = StyleSheet.create({
  photo: { aspectRatio: 3 / 4, borderRadius: radius.lg },
  sign: { position: "absolute", left: 8, right: 8, bottom: 8, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 9 },
});
