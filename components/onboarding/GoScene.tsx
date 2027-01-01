import { BASELINE_RATIO, DOT_RATIO, letterStyle } from "@/components/brand/Wordmark";
import { spring } from "@/components/ui/motion";
import { cloth } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import type { SceneProps } from "./scene";

/** The logo, with its dot unable to keep still, over a run of woven strips. */
export function GoScene({ active, still, size }: SceneProps) {
  const { colors } = useTheme();
  const strips = [colors.accent, colors.foreground, colors.accent, colors.foreground, colors.accent];
  const enter = useSharedValue(still ? 1 : 0);
  const jump = useSharedValue(0);
  const squash = useSharedValue(0);
  const text = size * 0.31;
  const dot = text * DOT_RATIO;

  useEffect(() => {
    if (still) {
      enter.set(1);
      return;
    }
    if (!active) {
      jump.set(0);
      squash.set(0);
      return;
    }
    enter.set(0);
    enter.set(withDelay(160, withSpring(1, spring.settle)));
    const up = withTiming(1, { duration: 330, easing: Easing.out(Easing.quad) });
    const back = withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) });
    jump.set(withDelay(700, withRepeat(withSequence(up, back, withDelay(900, withTiming(0, { duration: 1 }))), -1)));
    squash.set(withDelay(700, withRepeat(withSequence(withDelay(620, withTiming(1, { duration: 80 })), withTiming(0, { duration: 260 }), withDelay(570, withTiming(0, { duration: 1 }))), -1)));
  }, [active, enter, jump, squash, still]);

  const word = useAnimatedStyle(() => ({ opacity: Math.min(1, enter.value * 1.5), transform: [{ translateY: (1 - enter.value) * 60 }] }));
  const ball = useAnimatedStyle(() => ({ transform: [{ translateY: -jump.value * text * 0.95 }, { scaleX: 1 + squash.value * 0.35 }, { scaleY: 1 - squash.value * 0.3 }] }));

  return (
    <View style={{ width: size, height: size, justifyContent: "center" }}>
      <Animated.View style={[{ flexDirection: "row", alignItems: "flex-end", alignSelf: "center" }, word]}>
        <Text allowFontScaling={false} style={[letterStyle(text), { color: colors.foreground }]}>
          odos
        </Text>
        <Animated.View style={[{ width: dot, height: dot, borderRadius: dot / 2, marginLeft: text * 0.05, marginBottom: text * BASELINE_RATIO, backgroundColor: cloth.dot.fill }, ball]} />
      </Animated.View>
      <View style={{ flexDirection: "row", gap: size * 0.025, marginTop: size * 0.07, alignSelf: "center" }}>
        {strips.map((fill, index) => (
          <Strip key={index} fill={fill} index={index} size={size} active={active} still={still} />
        ))}
      </View>
    </View>
  );
}

function Strip({ fill, index, size, active, still }: { fill: string; index: number; size: number; active: boolean; still: boolean }) {
  const grow = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) grow.set(1);
    else if (active) {
      grow.set(0);
      grow.set(withDelay(420 + index * 80, withSpring(1, spring.drop)));
    }
  }, [active, grow, index, still]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.value }] }));
  // Alternate ends, as woven strips do.
  const turned = index % 2 === 1;
  const side = size * 0.15;
  return (
    <Animated.View
      style={[
        { width: side, height: side * 1.5, backgroundColor: fill, transformOrigin: "bottom", borderRadius: 8, borderTopLeftRadius: turned ? 8 : side / 2, borderTopRightRadius: turned ? 8 : side / 2, borderBottomLeftRadius: turned ? side / 2 : 8, borderBottomRightRadius: turned ? side / 2 : 8 },
        style,
      ]}
    />
  );
}
