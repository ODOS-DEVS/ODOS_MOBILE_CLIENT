import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { ONBOARDING_STOPS } from "./copy";

const TRACK = 28;
const GAP = 6;

/** How far along the street: one dash of road per stop, painted as the scene passes it. */
export function RoadTrack({ progress, stop }: { progress: SharedValue<number>; stop: number }) {
  const { colors } = useTheme();
  const count = ONBOARDING_STOPS.length;
  const painted = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0, count - 1], [0, (count - 1) * (TRACK + GAP)], Extrapolation.CLAMP) }],
  }));
  return (
    <View accessible accessibilityLabel={`Screen ${stop + 1} of ${count}`} style={styles.track}>
      {ONBOARDING_STOPS.map((item) => (
        <View key={item.key} style={[styles.dash, { backgroundColor: colors.line }]} />
      ))}
      <Animated.View style={[styles.dash, styles.painted, { backgroundColor: colors.accent }, painted]} />
    </View>
  );
}

/**
 * The words for every stop, stacked in one place so the buttons below never
 * move. They change over with the scene, under the same thumb.
 */
export function OnboardingWords({ progress, stop, small }: { progress: SharedValue<number>; stop: number; small: boolean }) {
  const [heights, setHeights] = useState<number[]>([]);
  return (
    <View style={{ height: Math.max(0, ...heights) || undefined }}>
      {ONBOARDING_STOPS.map((item, index) => (
        <Words
          key={item.key}
          index={index}
          item={item}
          current={index === stop}
          small={small}
          progress={progress}
          onHeight={(height) =>
            setHeights((now) => {
              if (now[index] === height) return now;
              const next = ONBOARDING_STOPS.map((_, i) => now[i] ?? 0);
              next[index] = height;
              return next;
            })
          }
        />
      ))}
    </View>
  );
}

function Words({
  item,
  index,
  current,
  small,
  progress,
  onHeight,
}: {
  item: (typeof ONBOARDING_STOPS)[number];
  index: number;
  current: boolean;
  small: boolean;
  progress: SharedValue<number>;
  onHeight: (height: number) => void;
}) {
  const style = useAnimatedStyle(() => {
    const away = index - progress.value;
    return {
      opacity: Math.max(0, 1 - Math.abs(away) * 2.4),
      transform: [{ translateX: Math.max(-1, Math.min(1, away)) * 72 }],
    };
  }, [index]);
  return (
    <Animated.View
      onLayout={(e) => onHeight(Math.ceil(e.nativeEvent.layout.height))}
      style={[styles.words, style]}
      accessibilityElementsHidden={!current}
      importantForAccessibility={current ? "yes" : "no-hide-descendants"}
      aria-hidden={!current}
    >
      <Txt variant="title" maxFontSizeMultiplier={1.4} style={small ? styles.titleSmall : null}>
        {item.title}
      </Txt>
      <Txt color="muted" maxFontSizeMultiplier={1.6} style={styles.body}>{item.body}</Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: "row", gap: GAP, alignSelf: "flex-start" },
  dash: { width: TRACK, height: 4, borderRadius: 2 },
  painted: { position: "absolute", left: 0, top: 0 },
  words: { position: "absolute", left: 0, right: 0, top: 0, gap: 8 },
  titleSmall: { fontSize: 23, lineHeight: 28, letterSpacing: -0.6 },
  body: { fontSize: 16, lineHeight: 24 },
});
