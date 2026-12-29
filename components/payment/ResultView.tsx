import { BottomBar, duration, ease, Icon, Txt, useReducedMotion, type IconName } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect } from "react";
import { ActivityIndicator, Animated, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type ResultTone = "waiting" | "good" | "warning";

const LOOK = {
  good: ["successSoft", "success", "check"],
  warning: ["warningSoft", "warning", "triangle-alert"],
} as const satisfies Record<string, readonly [string, string, IconName]>;

/** The answer to "did my payment work?": one mark, one sentence, then what to do. */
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
  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Mark key={tone} tone={tone} />
        {/* Changes in place while a payment settles, so it is read out. */}
        <View accessibilityLiveRegion="polite" style={styles.words}>
          <Txt variant="title" align="center" accessibilityRole="header">
            {title}
          </Txt>
          <Txt color="muted" align="center">
            {message}
          </Txt>
        </View>
        {children}
      </ScrollView>
      <BottomBar>
        <View style={styles.actions}>{actions}</View>
      </BottomBar>
    </View>
  );
}

function Mark({ tone }: { tone: ResultTone }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const pop = useAnimatedValue(0);

  useEffect(() => {
    Animated.timing(pop, { toValue: 1, duration: reduced ? 0 : duration.travel + 100, easing: ease.snap, useNativeDriver: true }).start();
  }, [pop, reduced]);

  if (tone === "waiting") {
    return (
      <View style={[styles.mark, { backgroundColor: colors.surfaceMuted }]}>
        <ActivityIndicator size="large" color={colors.muted} />
      </View>
    );
  }
  const [fill, ink, icon] = LOOK[tone];
  return (
    <Animated.View
      style={[
        styles.mark,
        {
          backgroundColor: colors[fill],
          opacity: pop,
          transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
        },
      ]}
    >
      <Icon name={icon} size={36} color={colors[ink]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", alignItems: "center", gap: 28, padding: 24, width: "100%", maxWidth: 480, alignSelf: "center" },
  mark: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  words: { gap: 10 },
  actions: { flex: 1, gap: 8 },
});
