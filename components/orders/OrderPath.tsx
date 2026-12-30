import { Icon, Txt, useReducedMotion } from "@/components/ui";
import { cloth, type ClothName } from "@/constants/theme";
import { onShortDay } from "@/utils/orderDates";
import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

const STEPS = 4;
const LABELS = {
  deliver: ["Accepted", "Packing", "On its way", "Delivered"],
  collect: ["Accepted", "Packing", "Ready", "Collected"],
} as const;
const DOT = 30;
const ROAD = 12;
const WAVES = 1.5;

/** Where a step stands along the road, from 0 to 1. The road runs on past the last one. */
const placeOf = (step: number) => Math.min(1, Math.max(0.055, (step + 0.5) / STEPS));

function heightAt(along: number, swing: number) {
  "worklet";
  return DOT / 2 + swing + swing * Math.sin(along * Math.PI * 2 * WAVES);
}

/**
 * The road from the shop to the door, with the ODOS dot at the step the order has reached. The dot
 * rides there on arrival, and again whenever a step is recorded while the page is open.
 */
export function OrderPath({
  step,
  on,
  collecting,
  evidence,
  still = false,
  swing = 13,
}: {
  /** 0 to 3, or between two steps. */
  step: number;
  on: ClothName;
  collecting: boolean;
  /** When each step happened, for the dates under them. Leave out for the road alone. */
  evidence?: (string | null)[];
  /** For a list: the dot is simply there. */
  still?: boolean;
  swing?: number;
}) {
  const reduced = useReducedMotion();
  const { fill, ink, soft } = cloth[on];
  const [width, setWidth] = useState(0);
  const place = placeOf(step);
  const calm = still || reduced;
  const at = useSharedValue(calm ? place : Math.max(0, place - 1 / STEPS));
  useEffect(() => {
    at.value = calm ? place : withTiming(place, { duration: 1100, easing: Easing.bezier(0.5, 0, 0.15, 1) });
  }, [at, calm, place]);

  const high = DOT + swing * 2;
  const road = useMemo(() => {
    const points = Array.from({ length: 49 }, (_, i) => `${((i / 48) * width).toFixed(1)} ${heightAt(i / 48, swing).toFixed(1)}`);
    return `M${points.join("L")}`;
  }, [swing, width]);
  const passed = useAnimatedStyle(() => ({ width: at.value * width }));
  const ride = useAnimatedStyle(() => ({
    transform: [{ translateX: at.value * width - DOT / 2 }, { translateY: heightAt(at.value, swing) - DOT / 2 }],
  }));

  const labels = LABELS[collecting ? "collect" : "deliver"];
  const reached = Math.round(step);
  // Orange on orange would vanish, so there the dot is the ink with a white rim.
  const dot = on === "dot" ? cloth.night.fill : cloth.dot.fill;

  return (
    <View
      accessible
      accessibilityLabel={`Step ${Math.max(1, reached + 1)} of ${STEPS}: ${labels[Math.max(0, reached)]}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View style={{ height: high }}>
        {width ? (
          <>
            <Svg width={width} height={high} style={styles.road}>
              <Path d={road} stroke={soft} strokeWidth={ROAD} fill="none" strokeLinecap="round" />
            </Svg>
            <Animated.View style={[styles.passed, { height: high }, passed]}>
              <Svg width={width} height={high}>
                <Path d={road} stroke={ink} strokeWidth={ROAD} fill="none" strokeLinecap="round" />
              </Svg>
            </Animated.View>
            {labels.map((label, index) => {
              const along = placeOf(index);
              const last = index === STEPS - 1;
              const size = last ? 34 : 8;
              return (
                <View
                  key={label}
                  style={[
                    styles.stop,
                    {
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      left: along * width - size / 2,
                      top: heightAt(along, swing) - size / 2,
                      backgroundColor: last ? ink : fill,
                    },
                  ]}
                >
                  {last ? <Icon name={collecting ? "shopping-bag" : "house"} size={17} color={fill} strokeWidth={2.4} /> : null}
                </View>
              );
            })}
            <Animated.View style={[styles.dot, { backgroundColor: dot }, ride]} />
          </>
        ) : null}
      </View>
      {evidence ? (
        <View style={styles.labels}>
          {labels.map((label, index) => (
            <View key={label} style={[styles.label, { opacity: index <= Math.max(0, reached) ? 1 : 0.62 }]}>
              <Txt variant="caption" weight={index === reached ? "bold" : "semibold"} align="center" maxFontSizeMultiplier={1.15} style={{ color: ink }}>
                {label}
              </Txt>
              {evidence[index] ? (
                <Txt variant="caption" align="center" maxFontSizeMultiplier={1.15} style={{ color: ink }}>
                  {onShortDay(evidence[index])}
                </Txt>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  road: { position: "absolute" },
  passed: { position: "absolute", left: 0, top: 0, overflow: "hidden" },
  stop: { position: "absolute", alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", left: 0, top: 0, width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 4, borderColor: cloth.night.ink },
  labels: { flexDirection: "row", marginTop: 8 },
  label: { flex: 1, minWidth: 0 },
});
