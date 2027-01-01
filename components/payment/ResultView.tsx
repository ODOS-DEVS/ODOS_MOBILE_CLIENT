import { Pop } from "@/components/brand/Reveal";
import { BottomBar, Icon, Txt, useReducedMotion, type IconName } from "@/components/ui";
import type { ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type ResultTone = "waiting" | "good" | "warning";

const MARK: Record<Exclude<ResultTone, "waiting">, { fill: keyof ThemeTokens; ink: keyof ThemeTokens; icon: IconName }> = {
  good: { fill: "accent", ink: "accentForeground", icon: "check" },
  warning: { fill: "warningSoft", ink: "warning", icon: "circle-alert" },
};

/** The answer to "did my payment work?": a mark, what happened in a line or two, then what to do. */
export function ResultView({
  tone,
  title,
  message,
  children,
  actions,
}: {
  tone: ResultTone;
  title: string;
  message: React.ReactNode;
  children?: React.ReactNode;
  actions: React.ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const mark = tone === "waiting" ? null : MARK[tone];
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 40 }, children ? null : styles.alone]}>
        <View style={styles.top}>
          {mark ? (
            <Pop key={tone} style={[styles.mark, { backgroundColor: colors[mark.fill] }]}>
              <Icon name={mark.icon} size={30} color={colors[mark.ink]} strokeWidth={2.6} />
            </Pop>
          ) : (
            <Bounce color={colors.accent} />
          )}
          {/* Changes in place while a payment settles, so it is read out. */}
          <View accessibilityLiveRegion="polite" style={styles.words}>
            <Txt variant="title" align="center">
              {title}
            </Txt>
            <Txt color="muted" align="center">
              {message}
            </Txt>
          </View>
        </View>
        {children}
      </ScrollView>
      {actions ? (
        <BottomBar>
          <View style={styles.actions}>{actions}</View>
        </BottomBar>
      ) : null}
    </View>
  );
}

/** The dot keeps the time while the provider answers. */
function Bounce({ color }: { color: string }) {
  const reduced = useReducedMotion();
  const up = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    up.set(withRepeat(withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }), -1, true));
    return () => cancelAnimation(up);
  }, [reduced, up]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -20 * up.value }] }));
  return (
    <View style={styles.floor}>
      <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: 24, paddingHorizontal: 20, paddingBottom: 24, width: "100%", maxWidth: 560, alignSelf: "center" },
  alone: { justifyContent: "center" },
  top: { alignItems: "center", gap: 18 },
  mark: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  floor: { height: 64, justifyContent: "flex-end" },
  dot: { width: 28, height: 28, borderRadius: 14 },
  words: { gap: 8, maxWidth: 420 },
  actions: { flex: 1, gap: 6 },
});
