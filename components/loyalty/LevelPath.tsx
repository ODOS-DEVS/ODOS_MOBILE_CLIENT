import { Icon, spring, Txt, useReducedMotion } from "@/components/ui";
import { LEVELS } from "@/components/wallet/WalletPocket";
import { cloth, radius } from "@/constants/theme";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const TIERS = Object.keys(LEVELS);

// The road is drawn on a sheet this size and scaled to the screen.
const W = 320;
const H = 168;
const STOPS = [
  { x: 36, y: 128 },
  { x: 160, y: 84 },
  { x: 284, y: 40 },
];
const BENDS = [
  [{ x: 116, y: 150 }, { x: 80, y: 62 }],
  [{ x: 240, y: 106 }, { x: 204, y: 18 }],
];
const ROAD = `M${STOPS[0].x} ${STOPS[0].y} ${BENDS.map(([a, b], i) => `C${a.x} ${a.y} ${b.x} ${b.y} ${STOPS[i + 1].x} ${STOPS[i + 1].y}`).join(" ")}`;

/** Points along the road with how far each is from the start, so the dot keeps an even pace. */
const walk = (() => {
  const xs = [STOPS[0].x];
  const ys = [STOPS[0].y];
  const far = [0];
  const PIECES = 24;
  BENDS.forEach(([a, b], leg) => {
    const from = STOPS[leg];
    const to = STOPS[leg + 1];
    for (let step = 1; step <= PIECES; step += 1) {
      const t = step / PIECES;
      const u = 1 - t;
      const at = (axis: "x" | "y") => u ** 3 * from[axis] + 3 * u * u * t * a[axis] + 3 * u * t * t * b[axis] + t ** 3 * to[axis];
      const [x, y] = [at("x"), at("y")];
      far.push(far[far.length - 1] + Math.hypot(x - xs[xs.length - 1], y - ys[ys.length - 1]));
      xs.push(x);
      ys.push(y);
    }
  });
  return { xs, ys, far, length: far[far.length - 1] };
})();
const { xs, ys, far, length } = walk;

/** The three levels on a winding road, and the dot as far along it as the shopper has got. */
export function LevelPath({ tier, percent }: { tier: string; percent: number }) {
  const { fill, ink, soft } = cloth.leaf;
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const at = Math.max(0, TIERS.indexOf(tier));
  const next = TIERS[at + 1];
  const share = next ? Math.max(0, Math.min(100, percent)) : 100;
  const legs = TIERS.length - 1;
  const goal = Math.min(1, (at + (next ? share / 100 : 0)) / legs) * length;

  const gone = useSharedValue(0);
  useEffect(() => {
    gone.set(reduced ? goal : withDelay(250, withSpring(goal, { ...spring.settle, damping: 24, stiffness: 60 })));
  }, [goal, gone, reduced]);

  const scale = width / W;
  const trail = useAnimatedProps(() => ({ strokeDashoffset: length - gone.value }));
  const dot = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(gone.value, far, xs, Extrapolation.CLAMP) * scale - DOT / 2 },
      { translateY: interpolate(gone.value, far, ys, Extrapolation.CLAMP) * scale - DOT / 2 },
    ],
  }));

  return (
    <View style={[styles.panel, { backgroundColor: fill }]}>
      <Txt variant="hero" maxFontSizeMultiplier={1.2} style={{ color: ink }}>
        {LEVELS[tier]?.name ?? tier}
      </Txt>
      <Txt weight="medium" style={{ color: ink }}>
        {next ? (share >= 1 ? `${Math.round(share)}% of the way to ${LEVELS[next].name}` : `Every order takes you closer to ${LEVELS[next].name}`) : "The top level. Everything below is yours."}
      </Txt>
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={next ? `Progress to ${LEVELS[next].name}` : "Top level reached"}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(share) }}
        style={styles.road}
      >
        {width ? (
          <>
            <Svg width={width} height={H * scale} viewBox={`0 0 ${W} ${H}`}>
              <Path d={ROAD} stroke={soft} strokeWidth={14} strokeLinecap="round" fill="none" />
              <AnimatedPath d={ROAD} stroke={ink} strokeWidth={14} strokeLinecap="round" strokeDasharray={[length, length]} fill="none" animatedProps={trail} />
              {STOPS.map((stop, index) => (
                <Circle key={TIERS[index]} cx={stop.x} cy={stop.y} r={17} fill={index <= at ? ink : soft} />
              ))}
            </Svg>
            {STOPS.map((stop, index) => (
              <React.Fragment key={TIERS[index]}>
                {index <= at ? null : (
                  <View style={[styles.lock, { left: stop.x * scale - 8, top: stop.y * scale - 8 }]}>
                    <Icon name="lock" size={16} strokeWidth={2.4} color={ink} />
                  </View>
                )}
                <Txt variant="label" weight="bold" align="center" maxFontSizeMultiplier={1.2} style={[styles.name, { color: ink, left: stop.x * scale - 45, top: stop.y * scale + 21 * scale }]}>
                  {LEVELS[TIERS[index]].name}
                </Txt>
              </React.Fragment>
            ))}
            <Animated.View style={[styles.dot, { backgroundColor: cloth.dot.fill, borderColor: fill }, dot]} />
          </>
        ) : null}
      </View>
    </View>
  );
}

const DOT = 30;
const styles = StyleSheet.create({
  panel: { borderRadius: radius.xl, borderCurve: "continuous", paddingHorizontal: 22, paddingTop: 22, paddingBottom: 12, overflow: "hidden" },
  road: { aspectRatio: W / H, marginTop: 6, marginHorizontal: -8 },
  lock: { position: "absolute" },
  name: { position: "absolute", width: 90 },
  dot: { position: "absolute", left: 0, top: 0, width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 4 },
});
