import { cloth } from "@/constants/theme";
import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import type { SceneProps } from "./scene";

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The way from the shop to the door, on a 100 by 100 map. Four curves, laid end to end. */
const CURVES = [
  [22, 24, 22, 44, 34, 48, 50, 46],
  [50, 46, 70, 43, 84, 46, 84, 58],
  [84, 58, 84, 72, 66, 70, 50, 70],
  [50, 70, 36, 70, 30, 76, 30, 84],
];
const ROAD = `M22 24 ${CURVES.map((c) => `C${c.slice(2).join(" ")}`).join(" ")}`;

/** Points a fixed step apart along the road, so the dot keeps one speed round the bends. */
const { points, length } = (() => {
  const fine: [number, number][] = [];
  for (const [ax, ay, bx, by, cx, cy, dx, dy] of CURVES) {
    for (let i = 0; i < 60; i++) {
      const k = i / 60;
      const m = 1 - k;
      fine.push([m * m * m * ax + 3 * m * m * k * bx + 3 * m * k * k * cx + k * k * k * dx, m * m * m * ay + 3 * m * m * k * by + 3 * m * k * k * cy + k * k * k * dy]);
    }
  }
  fine.push([30, 84]);
  const at = [0];
  for (let i = 1; i < fine.length; i++) at.push(at[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const total = at[at.length - 1];
  const even: [number, number][] = [];
  for (let i = 0, j = 0; i <= 80; i++) {
    while (j < at.length - 1 && at[j] < (total * i) / 80) j++;
    even.push(fine[j]);
  }
  return { points: even, length: total };
})();

/** The dot rides from the shop to the door, painting the road behind it. */
export function RoadScene({ active, still, size }: SceneProps) {
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) {
      t.set(1);
      return;
    }
    if (!active) return;
    t.set(0);
    t.set(withDelay(420, withTiming(1, { duration: 2900, easing: Easing.bezier(0.5, 0.05, 0.3, 1) })));
  }, [active, still, t]);

  const painted = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - t.value) }));
  const dot = size * 0.1;
  const ride = useAnimatedStyle(() => {
    const at = t.value * 80;
    const i = Math.min(79, Math.floor(at));
    const k = at - i;
    const x = points[i][0] + (points[i + 1][0] - points[i][0]) * k;
    const y = points[i][1] + (points[i + 1][1] - points[i][1]) * k;
    return { transform: [{ translateX: (x / 100) * size - dot / 2 }, { translateY: (y / 100) * size - dot / 2 }] };
  });
  const ring = useAnimatedStyle(() => {
    const k = Math.max(0, (t.value - 0.94) / 0.06);
    return { opacity: k ? 1 - k * 0.55 : 0, transform: [{ scale: 0.4 + k * 1.7 }] };
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {/* Blocks of the city. */}
        <G fill={cloth.indigo.soft} opacity={0.42}>
          <Rect x={41} y={8} width={26} height={27} rx={5} />
          <Rect x={72} y={8} width={26} height={27} rx={5} />
          <Rect x={2} y={52} width={17} height={42} rx={5} />
          <Rect x={41} y={55} width={32} height={6.5} rx={3} />
          <Rect x={46} y={80} width={24} height={15} rx={5} />
          <Rect x={75} y={80} width={23} height={15} rx={5} />
        </G>
        <Path d={ROAD} stroke="#ffffff" strokeOpacity={0.24} strokeWidth={5.4} strokeLinecap="round" fill="none" />
        <AnimatedPath d={ROAD} stroke="#ffffff" strokeWidth={5.4} strokeLinecap="round" fill="none" strokeDasharray={[length, length]} animatedProps={painted} />
        {/* The shop, under its awning. */}
        <G>
          <Rect x={8} y={9} width={28} height={17} rx={3} fill="#ffffff" />
          <Path d="M6 5h32l1.6 7.2a3.3 3.3 0 0 1-6.6 0 3.3 3.3 0 0 1-6.6 0 3.3 3.3 0 0 1-6.6 0 3.3 3.3 0 0 1-6.6 0 3.3 3.3 0 0 1-6.6 0Z" fill={cloth.maize.fill} />
          <Rect x={18} y={17.5} width={8} height={8.5} rx={1.5} fill="#17141f" />
        </G>
        {/* The door. */}
        <G>
          <Path d="M14 88 30 76l16 12v8a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3Z" fill={cloth.rose.fill} />
          <Circle cx={30} cy={90} r={4.6} fill="#17141f" />
        </G>
      </Svg>
      <Animated.View style={[{ position: "absolute", left: size * 0.3 - dot, top: size * 0.84 - dot, width: dot * 2, height: dot * 2, borderRadius: dot, borderWidth: 4, borderColor: cloth.dot.fill }, ring]} />
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: cloth.dot.fill, borderWidth: size * 0.013, borderColor: "#ffffff" }, ride]} />
    </View>
  );
}
