import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { clothFor, radius } from "@/constants/theme";
import type { CountedMarket } from "@/hooks/useMarketsWithCounts";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const vendors = (count: number) => (count === 0 ? "No vendors yet" : `${count} ${count === 1 ? "vendor" : "vendors"}`);

/** A physical market, tall like the sign at its gate. */
export default function MarketCard({ market, width }: { market: CountedMarket; width: number }) {
  const { fill, ink } = clothFor(market.slug);
  return (
    <Press
      sink={0.98}
      accessibilityLabel={`${market.title}, ${vendors(market.storeCount)}`}
      accessibilityHint="Opens the market"
      onPress={() => router.push({ pathname: "/(root)/screens/markets/[slug]", params: { slug: market.slug, title: market.title } })}
      style={[styles.card, { width, backgroundColor: fill }]}
    >
      <Media source={market.image} name={market.title} width={width} style={styles.photo} />
      {/* An arch, like the gate it stands for. */}
      <View style={[styles.arch, { backgroundColor: fill }]} />
      <View style={styles.sign}>
        <Txt variant="label" weight="extrabold" numberOfLines={2} style={[styles.centre, { color: ink }]}>
          {market.title}
        </Txt>
        <Txt variant="small" weight="medium" numberOfLines={1} style={{ color: ink }}>
          {vendors(market.storeCount)}
        </Txt>
      </View>
    </Press>
  );
}

const ARCH = 22;

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden" },
  photo: { aspectRatio: 1 },
  arch: { height: ARCH, marginTop: -ARCH + 4, borderTopLeftRadius: 90, borderTopRightRadius: 90 },
  sign: { alignItems: "center", gap: 1, paddingHorizontal: 12, paddingBottom: 16 },
  centre: { textAlign: "center" },
});
