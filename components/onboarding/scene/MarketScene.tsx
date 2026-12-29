import Fonts from "@/constants/Fonts";
import React, { useEffect, useMemo, useState, type ReactNode } from "react";
import { StyleSheet, Text, View, type DimensionValue } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { day, night } from "./palette";
import {
  AXLES,
  BASKET,
  BIKE,
  Basket,
  BikeBody,
  CRATE,
  CrateFront,
  DOORWAY,
  Door,
  FAR,
  HOUSE,
  House,
  NEAR,
  OPENING,
  SELLER,
  SHOP,
  SHOPPER,
  Seller,
  Shopper,
  ShopBack,
  ShopFront,
  Shutter,
  Skyline,
  Street,
  WHEEL,
  Wheel,
} from "./pieces";

/** The four places the scene stops at: the shop, the bargain, the ride, the door. */
export const STOPS = 4;

const ROAD = 46;
const DASH = 64;
const PRICES = ["180", "170", "160", "150"];
const ROW = 20;

/** Things on the counter and at the door, measured from the middle of each. */
const COUNTER = { basket: 62, height: 86 };
const STEP = { basket: -30, height: 16 };
const PICK = [1.02, 1.24] as const;
const DROP = [2.5, 2.78] as const;

const clamp = Extrapolation.CLAMP;

function mod(value: number, by: number) {
  "worklet";
  return ((value % by) + by) % by;
}

type Layout = {
  /** Points per scene unit. */
  s: number;
  width: number;
  ground: number;
  /** Where the camera looks at each stop, in units. */
  look: [number, number, number, number];
  /** Half of what fits on the screen, in units. */
  half: number;
};

function plan(width: number, height: number, clear: number): Layout {
  const s = Math.max(0.4, Math.min(width / 352, (height - clear) / (clear ? 346 : 366), 2));
  const visible = width / s;
  // Stops far enough apart that one never shows at the edge of the next.
  const apart = Math.max(440, visible / 2 + 330);
  return {
    s,
    width,
    ground: ROAD * s,
    look: [0, 92, 92 + apart, 92 + apart * 2],
    half: visible / 2,
  };
}

/**
 * How much of the street a screen needs. "locked" is the door before anyone has
 * answered it: the rider is there, the basket is still on the bike.
 */
export type StreetPart = "all" | "shop" | "door" | "locked";

/**
 * One basket's trip through the market, drawn along a single street. `progress`
 * is where the thumb has taken it, from 0 at the shop to 3 at the door, so
 * everything here can be dragged backwards as well as forwards.
 */
export function MarketScene({
  progress,
  isDark,
  still,
  riding,
  part = "all",
  clear = 0,
}: {
  progress: SharedValue<number>;
  isDark: boolean;
  /** Reduce Motion: no opening and nothing that moves by itself. */
  still: boolean;
  /** Keep the bike rolling. Off when nobody can see it. */
  riding: boolean;
  part?: StreetPart;
  /** Room to leave at the top for the status bar, where the scene is a short strip. */
  clear?: number;
}) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const layout = useMemo(() => (size ? plan(size.width, size.height, clear) : null), [clear, size]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize((now) => (now?.width === width && now.height === height ? now : { width, height }));
      }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {layout && layout.width > 0 ? (
        <Painted layout={layout} progress={progress} isDark={isDark} still={still} riding={riding} part={part} />
      ) : null}
    </View>
  );
}

function Painted({
  layout,
  progress,
  isDark,
  still,
  riding,
  part,
}: {
  layout: Layout;
  progress: SharedValue<number>;
  isDark: boolean;
  still: boolean;
  riding: boolean;
  part: StreetPart;
}) {
  const { s, ground, look, half } = layout;
  const p = isDark ? night : day;
  const locked = part === "locked";

  const opened = useSharedValue(still ? 1 : 0);
  const settled = useSharedValue(still ? 1 : 0);
  /** How far the bike has ridden on its own, while it waits at its stop. */
  const ridden = useSharedValue(0);

  useEffect(() => {
    if (still) {
      opened.value = 1;
      settled.value = 1;
      return;
    }
    opened.value = withDelay(260, withTiming(1, { duration: 820, easing: Easing.bezier(0.65, 0, 0.2, 1) }));
    settled.value = withDelay(760, withTiming(1, { duration: 1300, easing: Easing.linear }));
  }, [opened, settled, still]);

  const camera = useDerivedValue(() => interpolate(progress.value, [0, 1, 2, 3], look, clamp), [look]);

  const roll = useFrameCallback((frame) => {
    const speed = interpolate(progress.value, [1.6, 2, 2.4], [0, 1, 0], clamp);
    ridden.value += (Math.min(40, frame.timeSincePreviousFrame ?? 16) / 1000) * 170 * speed;
  }, false);
  useEffect(() => {
    roll.setActive(riding && !still);
    return () => roll.setActive(false);
  }, [riding, roll, still]);

  // Where the bike is, measured from the middle of the screen.
  const bikeX = useDerivedValue(() => {
    const meet = COUNTER.basket - interpolate(PICK[1], [0, 1, 2, 3], look) + (BIKE.w / 2 - CRATE.x - CRATE.w / 2);
    return interpolate(progress.value, [1, PICK[1], 2, 3], [-half - 110, meet, 6, -Math.min(half - 72, 150)], clamp);
  }, [look, half]);

  const bob = useDerivedValue(() => {
    const moving = interpolate(progress.value, [1.3, 2, 2.9], [0, 1, 0], clamp);
    return Math.sin((ridden.value + camera.value) / 13) * 0.9 * moving;
  });

  const sky = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1, 2, 3], p.sky),
  }), [p]);
  const sun = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.value, [0, 3], [half * 0.74, -half * 0.66], clamp) * s },
      { translateY: -interpolate(progress.value, [0, 1.1, 2.2, 3], [296, 306, 262, 240], clamp) * s },
    ],
  }), [s, half]);
  const far = useAnimatedStyle(() => ({
    transform: [{ translateX: -mod(camera.value * 0.3 + ridden.value * 0.22 + 90, FAR.w) * s }],
  }), [s]);
  const near = useAnimatedStyle(() => ({
    transform: [{ translateX: -mod(camera.value * 0.72 + ridden.value * 0.72 + 470, NEAR.w) * s }],
  }), [s]);
  const road = useAnimatedStyle(() => ({
    transform: [{ translateX: -mod(camera.value + ridden.value, DASH) * s }],
  }), [s]);

  const shutter = useAnimatedStyle(() => ({
    transform: [{ translateY: -(OPENING.h + 4) * s * opened.value }],
  }), [s]);
  const seller = useAnimatedStyle(() => {
    // A nod when the price is agreed.
    const nod = interpolate(progress.value, [0.8, 0.9, 1], [0, 1, 0], clamp);
    return { transform: [{ translateY: nod * 3 * s }, { rotate: `${nod * 4}deg` }] };
  }, [s]);
  const shopper = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0.15, 0.7], [90, 0], clamp) * s }],
  }), [s]);

  const bike = useAnimatedStyle(() => ({
    transform: [{ translateX: bikeX.value * s }, { translateY: bob.value * s }],
  }), [s]);
  const wheels = useAnimatedStyle(() => ({
    transform: [{ rotate: `${((bikeX.value + camera.value + ridden.value) / 26) % (Math.PI * 2)}rad` }],
  }));

  const houseAt = look[3] + Math.min(62, half * 0.36);
  const basket = useAnimatedStyle(() => {
    const at = locked ? Math.min(progress.value, DROP[0] - 0.01) : progress.value;
    const pop = interpolate(settled.value, [0, 0.12, 0.2, 0.28], [0, 1.08, 0.97, 1], clamp);
    const crateX = bikeX.value - BIKE.w / 2 + CRATE.x + CRATE.w / 2;
    const crateY = BIKE.h - CRATE.y - CRATE.h + 7 - bob.value;
    let x = COUNTER.basket - camera.value;
    let y: number = COUNTER.height;
    let scale = 1;
    let turn = 0;
    if (at > PICK[0] && at < DROP[0]) {
      const t = interpolate(at, PICK, [0, 1], clamp);
      x += (crateX - x) * t;
      y += (crateY - y) * t + Math.sin(t * Math.PI) * 62;
      scale = 1 - 0.28 * t;
      turn = Math.sin(t * Math.PI) * -10;
    } else if (at >= DROP[0]) {
      const t = interpolate(at, DROP, [0, 1], clamp);
      const stepX = houseAt + STEP.basket - camera.value;
      x = crateX + (stepX - crateX) * t;
      y = crateY + (STEP.height - crateY) * t + Math.sin(t * Math.PI) * 54;
      scale = 0.72 + 0.2 * t;
      turn = Math.sin(t * Math.PI) * 10;
    }
    return {
      transform: [{ translateX: x * s }, { translateY: -y * s }, { rotate: `${turn}deg` }, { scale: scale * pop }],
    };
  }, [s, houseAt, locked]);
  const tag = useAnimatedStyle(() => {
    const t = interpolate(settled.value, [0.22, 1], [0, 1], clamp);
    const swing = 34 * Math.cos(t * Math.PI * 5) * (1 - t) * (1 - t);
    const nudge = interpolate(progress.value, [0.6, 0.7, 0.8, 0.9, 1], [0, 5, -4, 2, 0], clamp);
    return {
      opacity: Math.min(interpolate(settled.value, [0.2, 0.24], [0, 1], clamp), interpolate(progress.value, [1, 1.05], [1, 0], clamp)),
      transform: [{ translateX: (COUNTER.basket - camera.value) * s }, { rotate: `${swing + nudge}deg` }],
    };
  }, [s]);
  const price = useAnimatedStyle(() => ({
    transform: [
      { translateY: -interpolate(progress.value, [0.66, 0.94], [0, PRICES.length - 1], clamp) * ROW * s },
    ],
  }), [s]);
  const door = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { rotateY: `${locked ? 0 : -interpolate(progress.value, [2.72, 2.98], [0, 74], clamp)}deg` },
    ],
  }), [locked]);

  const on = (x: number, y: number, w: number) => ({ left: layout.width / 2 + (x - w / 2) * s, bottom: ground + (y - 1) * s });
  const copies = (period: number) => Array.from({ length: Math.ceil((half * 2) / period) + 1 }, (_, i) => i);
  const crate = { left: layout.width / 2 + (-BIKE.w / 2) * s, bottom: ground - 5 * s };
  const wheelAt = (axle: { x: number; y: number }) => ({
    left: (axle.x - WHEEL / 2) * s,
    top: (axle.y - WHEEL / 2) * s,
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.clip, sky]}>
      <Animated.View
        style={[
          styles.abs,
          { left: layout.width / 2 - 26 * s, bottom: ground - 26 * s, width: 52 * s, height: 52 * s, borderRadius: 26 * s, backgroundColor: p.sun },
          sun,
        ]}
      />
      <Animated.View style={[styles.abs, styles.row, { left: 0, bottom: ground + 40 * s }, far]}>
        {copies(FAR.w).map((i) => <Skyline key={i} p={p} s={s} />)}
      </Animated.View>
      <Animated.View style={[styles.abs, styles.row, { left: 0, bottom: ground - s }, near]}>
        {copies(NEAR.w).map((i) => <Street key={i} p={p} s={s} />)}
      </Animated.View>

      <View style={[styles.abs, styles.wide, { height: ground, backgroundColor: p.road }]}>
        <View style={{ height: 9 * s, backgroundColor: p.kerb }} />
      </View>
      <Animated.View style={[styles.abs, styles.row, { left: 0, bottom: 13 * s }, road]}>
        {copies(DASH).map((i) => (
          <View key={i} style={{ width: 30 * s, height: 3.5 * s, marginRight: (DASH - 30) * s, backgroundColor: p.dash }} />
        ))}
      </Animated.View>

      {part === "shop" ? null : (
        <World camera={camera} s={s} at={houseAt} reach={half + HOUSE.w / 2 + 20}>
          <View style={[styles.abs, on(0, 0, HOUSE.w)]}>
            <House p={p} s={s} />
          </View>
          <View style={[styles.abs, on(0, HOUSE.h - DOORWAY.y - DOORWAY.h, SHOPPER.w)]}>
            <Shopper p={p} s={s} />
          </View>
          <Animated.View style={[styles.abs, styles.hinge, on(0, HOUSE.h - DOORWAY.y - DOORWAY.h, DOORWAY.w), door]}>
            <Door p={p} s={s} />
          </Animated.View>
        </World>
      )}

      {part === "door" || part === "locked" ? null : (
        <World camera={camera} s={s} at={0} reach={half + 290}>
          <View style={[styles.abs, on(0, 0, SHOP.w)]}>
            <ShopBack p={p} s={s} />
          </View>
          <Animated.View style={[styles.abs, styles.foot, on(-46, COUNTER.height - 2, SELLER.w), seller]}>
            <Seller p={p} s={s} />
          </Animated.View>
          <View
            style={[
              styles.abs,
              styles.clip,
              { ...on(0, SHOP.h - OPENING.y - OPENING.h, OPENING.w), width: OPENING.w * s, height: OPENING.h * s },
            ]}
          >
            <Animated.View style={shutter}>
              <Shutter p={p} s={s} />
            </Animated.View>
          </View>
          <View style={[styles.abs, on(0, 0, SHOP.w)]}>
            <ShopFront p={p} s={s} />
          </View>
          <View style={[styles.abs, styles.name, { ...on(-50, 26, 150), width: 150 * s, height: 46 * s }]}>
            <Text allowFontScaling={false} style={{ fontFamily: Fonts.bold, fontSize: 18 * s, color: p.trim, letterSpacing: -0.5 * s }}>
              Adwoa’s corner
            </Text>
          </View>
          <Animated.View style={[styles.abs, on(196, -4, SHOPPER.w), shopper]}>
            <Shopper p={p} s={s} />
          </Animated.View>
          <Bubble progress={progress} from={0.5} at={on(172, 184, 0)} s={s} say="Last price?" />
          <Bubble progress={progress} from={0.8} at={on(-24, 204, 0)} s={s} say="150 for you" />
        </World>
      )}

      <Animated.View style={[styles.abs, crate, bike]}>
        <BikeBody p={p} s={s} />
        <Animated.View style={[styles.abs, wheelAt(AXLES.rear), wheels]}>
          <Wheel p={p} s={s} />
        </Animated.View>
        <Animated.View style={[styles.abs, wheelAt(AXLES.front), wheels]}>
          <Wheel p={p} s={s} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.abs, styles.foot, { left: layout.width / 2 - (BASKET.w / 2) * s, bottom: ground }, basket]}>
        <Basket p={p} s={s} />
      </Animated.View>
      <Animated.View style={[styles.abs, crate, { width: BIKE.w * s, height: BIKE.h * s }, bike]}>
        <View style={[styles.abs, styles.middle, { left: CRATE.x * s, top: CRATE.y * s }]}>
          <CrateFront p={p} s={s} />
          <Text allowFontScaling={false} style={[styles.abs, { fontFamily: Fonts.bold, fontSize: 14 * s, color: p.cream, letterSpacing: -0.4 * s }]}>
            odos.
          </Text>
        </View>
      </Animated.View>

      <Animated.View
        style={[styles.abs, styles.hang, { left: layout.width / 2 - 38 * s, width: 76 * s, top: undefined, bottom: ground + 40 * s, height: 48 * s }, tag]}
      >
        <View style={{ width: 1.6 * s, height: 16 * s, backgroundColor: p.trunk }} />
        <View style={[styles.tag, { height: 30 * s, borderRadius: 6 * s, paddingHorizontal: 9 * s, backgroundColor: p.tag }]}>
          <Text allowFontScaling={false} style={[styles.price, { fontSize: 14 * s, lineHeight: ROW * s, marginRight: 4 * s, color: p.tagInk }]}>GH₵</Text>
          <View style={[styles.clip, { height: ROW * s }]}>
            <Animated.View style={price}>
              {PRICES.map((value) => (
                <Text key={value} allowFontScaling={false} style={[styles.price, { fontSize: 14 * s, lineHeight: ROW * s, height: ROW * s, color: p.tagInk }]}>
                  {value}
                </Text>
              ))}
            </Animated.View>
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

/** Things that stand on the street at one place. Taken out of the picture once they are out of view. */
function World({ camera, s, at, reach, children }: { camera: SharedValue<number>; s: number; at: number; reach: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const x = at - camera.value;
    return { opacity: Math.abs(x) > reach ? 0 : 1, transform: [{ translateX: x * s }] };
  }, [at, reach, s]);
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

function Bubble({
  progress,
  from,
  at,
  s,
  say,
}: {
  progress: SharedValue<number>;
  from: number;
  at: { left: DimensionValue; bottom: DimensionValue };
  s: number;
  say: string;
}) {
  const style = useAnimatedStyle(() => {
    const t = interpolate(progress.value, [from, from + 0.1, from + 0.14], [0, 1.06, 1], clamp);
    // The talking is over once the bike pulls up.
    const said = interpolate(progress.value, [1, 1.1], [1, 0], clamp);
    return { opacity: Math.min(1, t * 2) * said, transform: [{ scale: t }] };
  }, [from]);
  return (
    <View style={[styles.abs, styles.middle, at, { width: 0 }]}>
      <Animated.View style={[styles.middle, styles.foot, { width: 160 * s }, style]}>
        <View style={{ backgroundColor: "#FFFFFF", borderRadius: 13 * s, paddingHorizontal: 12 * s, paddingVertical: 7 * s }}>
          <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: Fonts.bold, fontSize: 14 * s, color: day.tagInk }}>
            {say}
          </Text>
        </View>
        <View style={{ width: 11 * s, height: 11 * s, marginTop: -6.5 * s, backgroundColor: "#FFFFFF", transform: [{ rotate: "45deg" }] }} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: "absolute" },
  clip: { overflow: "hidden" },
  row: { flexDirection: "row" },
  wide: { left: 0, right: 0, bottom: 0 },
  middle: { alignItems: "center", justifyContent: "center" },
  name: { justifyContent: "center" },
  foot: { transformOrigin: "bottom" },
  hinge: { transformOrigin: "left" },
  hang: { alignItems: "center", transformOrigin: "top" },
  tag: { flexDirection: "row", alignItems: "center" },
  price: { fontFamily: Fonts.bold, fontVariant: ["tabular-nums"] },
});
