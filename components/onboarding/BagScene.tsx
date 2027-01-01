import { Wordmark } from "@/components/brand/Wordmark";
import { spring } from "@/components/ui/motion";
import { cloth } from "@/constants/theme";
import React, { useEffect } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import type { SceneProps } from "./scene";

const THINGS: { photo: ImageSourcePropType; x: number; y: number; size: number; tilt: number; round: number; delay: number }[] = [
  { photo: require("@/assets/images/dress.png"), x: -0.27, y: -0.43, size: 0.31, tilt: -11, round: 0.3, delay: 160 },
  { photo: require("@/assets/images/shoe5.png"), x: 0.03, y: -0.53, size: 0.33, tilt: 5, round: 0.5, delay: 280 },
  { photo: require("@/assets/images/handbag.png"), x: 0.27, y: -0.39, size: 0.29, tilt: 13, round: 0.3, delay: 400 },
];

/** Things from different shops dropping into one bag, which gives a little under each. */
export function BagScene({ active, still, size }: SceneProps) {
  const sag = useSharedValue(0);
  useEffect(() => {
    if (!active || still) return;
    sag.set(0);
    const bump = withSequence(withTiming(1, { duration: 80 }), withSpring(0, spring.drop));
    sag.set(withDelay(520, withRepeat(bump, 3)));
  }, [active, sag, still]);
  const bag = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + sag.value * 0.04 }, { scaleY: 1 - sag.value * 0.05 }] }));
  const w = size * 0.72;
  const h = size * 0.58;

  return (
    <View style={{ width: size, height: size }}>
      {/* The far handle, behind what goes in. */}
      <View style={[styles.handle, { width: w * 0.42, height: h * 0.5, borderWidth: size * 0.032, borderRadius: w * 0.21, left: (size - w * 0.42) / 2, top: size - h - h * 0.3, borderColor: cloth.night.soft }]} />
      {THINGS.map((thing, index) => (
        <Thing key={index} {...thing} active={active} still={still} space={size} />
      ))}
      <Animated.View style={[styles.bag, { width: w, height: h, left: (size - w) / 2, borderRadius: size * 0.085, transformOrigin: "bottom" }, bag]}>
        <View style={[styles.strap, { top: -h * 0.2, width: w * 0.44, height: h * 0.44, borderWidth: size * 0.03, borderRadius: w * 0.2 }]} />
        <View style={[styles.lip, { height: h * 0.07 }]} />
        <Wordmark size={size * 0.16} ink="#ffffff" dot={cloth.dot.fill} />
      </Animated.View>
    </View>
  );
}

function Thing({ photo, x, y, size, tilt, round, delay, active, still, space }: (typeof THINGS)[number] & { active: boolean; still: boolean; space: number }) {
  const fall = useSharedValue(still ? 1 : 0);
  const bob = useSharedValue(0);
  useEffect(() => {
    if (still) {
      fall.set(1);
      return;
    }
    if (!active) return;
    fall.set(0);
    fall.set(withDelay(delay, withSpring(1, { damping: 13, stiffness: 120 })));
    bob.set(withDelay(delay + 900, withRepeat(withTiming(1, { duration: 2300 + delay, easing: Easing.inOut(Easing.sin) }), -1, true)));
  }, [active, bob, delay, fall, still]);
  const side = size * space;
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: (1 - fall.value) * -space * 0.9 - bob.value * 9 },
      { rotate: `${tilt * (2 - fall.value) + bob.value * 2.5}deg` },
    ],
  }));
  return (
    <Animated.View style={[{ position: "absolute", left: space * (0.5 + x) - side / 2, top: space * (0.62 + y) - side / 2, width: side, height: side * 1.18, borderRadius: side * round, overflow: "hidden", borderWidth: 5, borderColor: "#ffffff", backgroundColor: "#ffffff" }, style]}>
      <Image source={photo} resizeMode="cover" style={{ width: "100%", height: "100%" }} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bag: { position: "absolute", bottom: 0, backgroundColor: "#161618", alignItems: "center", justifyContent: "center", borderCurve: "continuous", overflow: "hidden" },
  lip: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: "#3b3b40" },
  handle: { position: "absolute" },
  strap: { position: "absolute", borderColor: "#3b3b40" },
});
