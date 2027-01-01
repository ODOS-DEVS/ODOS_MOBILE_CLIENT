import { Txt } from "@/components/ui/Txt";
import { cloth } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from "react-native-reanimated";
import type { SceneProps } from "./scene";

const LENGTH = 3400;
/** When each thing happens, as parts of the whole. */
const ASK = 0.04;
const OFFER = 0.26;
const MEET = 0.5;
const DEAL = 0.72;

/** Asked, offered, met in the middle: three bubbles and the dot carrying the talk between them. */
export function PriceScene({ active, still, size }: SceneProps) {
  const { colors } = useTheme();
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) {
      t.set(1);
      return;
    }
    if (!active) return;
    t.set(0);
    t.set(withDelay(260, withTiming(1, { duration: LENGTH, easing: Easing.linear })));
  }, [active, still, t]);

  const dotSize = size * 0.09;
  const dot = useAnimatedStyle(() => {
    const p = t.value;
    const at = [ASK + 0.1, OFFER, OFFER + 0.1, MEET, MEET + 0.1, DEAL];
    const x = interpolate(p, at, [0.6, 0.36, 0.36, 0.62, 0.62, 0.5], "clamp");
    const y = interpolate(p, at, [0.2, 0.43, 0.43, 0.64, 0.64, 0.82], "clamp");
    const hop = [[at[0], at[1]], [at[2], at[3]], [at[4], at[5]]].reduce((sum, [a, b]) => sum + (p > a && p < b ? Math.sin(((p - a) / (b - a)) * Math.PI) : 0), 0);
    return {
      opacity: p < at[0] || p > DEAL ? 0 : 1,
      transform: [{ translateX: x * size - dotSize / 2 }, { translateY: y * size - dotSize / 2 - hop * size * 0.13 }],
    };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Bubble t={t} from={ASK} side="left" top={size * 0.03} size={size} fill={colors.surfaceMuted} ink={colors.foreground} who="Seller" words="GH₵ 250" />
      <Bubble t={t} from={OFFER} side="right" top={size * 0.265} size={size} fill={colors.foreground} ink={colors.background} who="You" words="GH₵ 200?" />
      <Bubble t={t} from={MEET} side="left" top={size * 0.5} size={size} fill={colors.surfaceMuted} ink={colors.foreground} who="Seller" words="GH₵ 220" />
      <Deal t={t} size={size} />
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: dotSize, height: dotSize, borderRadius: dotSize / 2, backgroundColor: cloth.dot.fill }, dot]} />
    </View>
  );
}

/** Past the end and back, without a spring to keep in step. */
function pop(p: number, from: number) {
  "worklet";
  const k = Math.max(0, Math.min(1, (p - from) / 0.12));
  return k === 0 ? 0 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
}

function Bubble({ t, from, side, top, size, fill, ink, who, words }: { t: SharedValue<number>; from: number; side: "left" | "right"; top: number; size: number; fill: string; ink: string; who: string; words: string }) {
  const style = useAnimatedStyle(() => {
    const k = pop(t.value, from);
    return { opacity: Math.min(1, k * 2), transform: [{ scale: 0.4 + k * 0.6 }] };
  });
  const corner = size * 0.075;
  return (
    <Animated.View
      style={[
        styles.bubble,
        {
          top,
          [side]: size * 0.03,
          backgroundColor: fill,
          borderRadius: corner,
          paddingHorizontal: size * 0.065,
          paddingVertical: size * 0.032,
          transformOrigin: side === "left" ? "left bottom" : "right bottom",
          [side === "left" ? "borderBottomLeftRadius" : "borderBottomRightRadius"]: size * 0.015,
        },
        style,
      ]}
    >
      <Txt variant="caption" allowFontScaling={false} style={{ color: ink, opacity: 0.66 }}>
        {who}
      </Txt>
      <Txt variant="display" allowFontScaling={false} style={{ color: ink, fontSize: size * 0.105, lineHeight: size * 0.13 }}>
        {words}
      </Txt>
    </Animated.View>
  );
}

function Deal({ t, size }: { t: SharedValue<number>; size: number }) {
  const style = useAnimatedStyle(() => {
    const k = pop(t.value, DEAL);
    return { opacity: k > 0 ? 1 : 0, transform: [{ scale: 0.12 + k * 0.88 }, { rotate: `${-3 * k}deg` }] };
  });
  return (
    <Animated.View style={[styles.deal, { top: size * 0.79, borderRadius: size * 0.12, paddingHorizontal: size * 0.11, paddingVertical: size * 0.045 }, style]}>
      <Txt variant="display" allowFontScaling={false} style={{ color: cloth.dot.ink, fontSize: size * 0.1, lineHeight: size * 0.125 }}>
        It’s a deal
      </Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bubble: { position: "absolute", borderCurve: "continuous" },
  deal: { position: "absolute", alignSelf: "center", backgroundColor: cloth.dot.fill },
});
