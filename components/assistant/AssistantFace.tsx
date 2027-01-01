import { useReducedMotion } from "@/components/ui";
import { cloth } from "@/constants/theme";
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";

/** The dot with eyes: it blinks now and then, and hops while it is looking for something. */
export function AssistantFace({ size, busy = false }: { size: number; busy?: boolean }) {
  const reduced = useReducedMotion();
  const lids = useSharedValue(1);
  const hop = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    lids.set(withRepeat(withSequence(withDelay(3200, withTiming(0.1, { duration: 80 })), withTiming(1, { duration: 120 })), -1));
    return () => cancelAnimation(lids);
  }, [lids, reduced]);
  useEffect(() => {
    if (!busy || reduced) return;
    hop.set(withRepeat(withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) }), -1, true));
    return () => {
      cancelAnimation(hop);
      hop.set(withTiming(0, { duration: 120 }));
    };
  }, [busy, hop, reduced]);

  const eyes = useAnimatedStyle(() => ({ transform: [{ scaleY: lids.value }] }));
  // Flat as it lands, tall as it leaves.
  const body = useAnimatedStyle(() => ({
    transform: [{ translateY: -hop.value * size * 0.3 }, { scaleX: busy ? 1.08 - hop.value * 0.1 : 1 }, { scaleY: busy ? 0.92 + hop.value * 0.1 : 1 }],
  }));
  const eye = { width: size * 0.11, height: size * 0.24, borderRadius: size * 0.06, backgroundColor: cloth.dot.ink };
  return (
    <Animated.View style={[styles.face, { width: size, height: size, borderRadius: size / 2, backgroundColor: cloth.dot.fill }, body]}>
      <Animated.View style={[styles.eyes, { gap: size * 0.17, marginBottom: size * 0.1 }, eyes]}>
        <View style={eye} />
        <View style={eye} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: "center", justifyContent: "center" },
  eyes: { flexDirection: "row" },
});
