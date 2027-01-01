import { Skeleton } from "@/components/ui/Skeleton";
import { radius as corners } from "@/constants/theme";
import { rMS, rS, rV } from "@/styles/responsive";
import React from "react";
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";

type BlockProps = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  /** Kept for older callers. Every block now breathes on one clock. */
  delay?: number;
};

export function SkeletonPulse({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={style}>{children}</View>;
}

/** `Skeleton` with the props older loading screens pass. */
export function SkeletonBlock({ width, height, radius = corners.md, style }: BlockProps) {
  return <Skeleton width={width} height={height} round={radius} style={style} />;
}

export function SkeletonLine({ width, height = rV(10), radius = corners.sm, style }: BlockProps) {
  return <Skeleton width={width} height={height} round={radius} style={style} />;
}

export function SkeletonTile({ width, height, radius = corners.lg, style }: BlockProps & { height: number }) {
  return <Skeleton width={width} height={height} round={radius} style={style} />;
}

/** The shape of a RecommendationCard. */
export function SkeletonProductRow({ style }: { delay?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.productRow, style]}>
      <Skeleton width={104} height={104} round={corners.lg} />
      <View style={styles.productWords}>
        <Skeleton width="86%" height={rMS(13)} />
        <Skeleton width="50%" height={rMS(11)} />
        <Skeleton width="32%" height={rMS(14)} style={styles.price} />
      </View>
    </View>
  );
}

/** Compact row for categories / cart lines. */
export function SkeletonListRow({ style }: { delay?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.listRow, style]}>
      <Skeleton width={rS(48)} height={rS(48)} round={corners.md} />
      <View style={styles.listWords}>
        <Skeleton width="68%" height={rMS(12)} />
        <Skeleton width="38%" height={rMS(10)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  productRow: { flexDirection: "row", gap: 14 },
  productWords: { flex: 1, gap: 8, paddingTop: 4 },
  price: { marginTop: 6 },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  listWords: { flex: 1, gap: 8 },
});
