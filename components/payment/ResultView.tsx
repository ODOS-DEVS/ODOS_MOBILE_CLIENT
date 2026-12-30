import { Pop } from "@/components/brand/Reveal";
import { BottomBar, Icon, Txt, useReducedMotion, type IconName } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type ResultTone = "waiting" | "good" | "warning";

const LOOK = {
  waiting: { ...cloth.sky, icon: null },
  good: { ...cloth.leaf, icon: "check" },
  warning: { ...cloth.maize, icon: "circle-alert" },
} as const satisfies Record<ResultTone, { fill: string; ink: string; soft: string; icon: IconName | null }>;

/** The answer to "did my payment work?": a field of cloth that says it, then what to do. */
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
  const { fill, ink, icon } = LOOK[tone];
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.field, { backgroundColor: fill, paddingTop: insets.top + 48 }]}>
          {icon ? (
            <Pop key={tone} style={[styles.mark, { backgroundColor: ink }]}>
              <Icon name={icon} size={32} color={fill} />
            </Pop>
          ) : (
            <Bounce color={cloth.dot.fill} />
          )}
          {/* Changes in place while a payment settles, so it is read out. */}
          <View accessibilityLiveRegion="polite" style={styles.words}>
            <Txt variant="hero" style={{ color: ink }}>
              {title}
            </Txt>
            <Txt style={{ color: ink }}>{message}</Txt>
          </View>
        </View>
        {children ? <View style={styles.more}>{children}</View> : null}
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
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -26 * up.value }] }));
  return (
    <View style={styles.floor}>
      <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 24 },
  field: { flexGrow: 1, justifyContent: "flex-end", minHeight: 380, gap: 26, paddingHorizontal: 24, paddingBottom: 34, borderBottomLeftRadius: radius.sheet, borderBottomRightRadius: radius.sheet, borderCurve: "continuous" },
  mark: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
  floor: { height: 68, justifyContent: "flex-end" },
  dot: { width: 36, height: 36, borderRadius: 18 },
  words: { gap: 12, maxWidth: 480 },
  more: { paddingHorizontal: 24, paddingTop: 26 },
  actions: { flex: 1, gap: 6 },
});
