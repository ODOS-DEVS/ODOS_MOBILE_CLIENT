import { duration, useReducedMotion } from "@/components/ui/motion";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect } from "react";
import { Animated, Easing, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";

// One clock for every block, so a screen of them breathes together.
const breath = new Animated.Value(0);
let watching = 0;
let loop: Animated.CompositeAnimation | null = null;

function useBreath(on: boolean) {
  useEffect(() => {
    if (!on) return;
    watching += 1;
    if (!loop) {
      const half = { duration: duration.travel * 3, easing: Easing.inOut(Easing.quad), useNativeDriver: true };
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(breath, { toValue: 1, ...half }),
          Animated.timing(breath, { toValue: 0, ...half }),
        ]),
      );
      loop.start();
    }
    return () => {
      watching -= 1;
      if (watching === 0) {
        loop?.stop();
        loop = null;
        breath.setValue(0);
      }
    };
  }, [on]);
}

const opacity = breath.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] });

/** The shape of something still loading. Still, with Reduce Motion. */
export function Skeleton({
  width = "100%",
  height,
  round = radius.sm,
  style,
}: {
  width?: DimensionValue;
  /** Leave out when `style` sets an aspect ratio. */
  height?: DimensionValue;
  round?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  useBreath(!reduced);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: round, backgroundColor: colors.surfaceMuted },
        reduced ? null : { opacity },
        style,
      ]}
    />
  );
}

/** A product, store or service on its way. `ratio` is the photo's width over its height. */
export function CardSkeleton({ width, ratio = 1, style }: { width?: DimensionValue; ratio?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width }, style]}>
      <Skeleton round={radius.lg} style={{ aspectRatio: ratio }} />
      <Skeleton width="78%" height={13} style={styles.first} />
      <Skeleton width="46%" height={12} style={styles.next} />
    </View>
  );
}

/** A list row on its way. */
export function RowSkeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.row, style]}>
      <Skeleton width={48} height={48} round={radius.md} />
      <View style={styles.words}>
        <Skeleton width="66%" height={13} />
        <Skeleton width="38%" height={11} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  first: { marginTop: 12 },
  next: { marginTop: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10 },
  words: { flex: 1, gap: 8 },
});
