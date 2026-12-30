import { spring, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";

const DOT = 14;

/** How far along a short form is. The logo's dot hops to each step as it is reached. */
export function StepDots({ at, of }: { at: number; of: number }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const target = of > 1 ? ((width - DOT) * at) / (of - 1) : 0;

  useEffect(() => {
    if (!width) return;
    if (reduced || (x.value === 0 && at === 0)) {
      x.value = target;
      return;
    }
    x.value = withSpring(target, spring.settle);
    y.value = withSequence(withTiming(-9, { duration: 130 }), withSpring(0, spring.drop));
  }, [at, reduced, target, width, x, y]);

  const dot = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${at + 1} of ${of}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.row}
    >
      <View style={[styles.road, { backgroundColor: colors.surfaceMuted }]} />
      {Array.from({ length: of }, (_, index) => (
        <View key={index} style={[styles.stop, { backgroundColor: index < at ? colors.foreground : colors.line }]} />
      ))}
      {width ? <Animated.View style={[styles.dot, { backgroundColor: colors.accent }, dot]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: DOT, marginVertical: 8 },
  road: { position: "absolute", left: 0, right: 0, height: 4, borderRadius: 2 },
  stop: { width: 8, height: 8, borderRadius: 4, marginHorizontal: (DOT - 8) / 2 },
  dot: { position: "absolute", left: 0, width: DOT, height: DOT, borderRadius: DOT / 2 },
});
