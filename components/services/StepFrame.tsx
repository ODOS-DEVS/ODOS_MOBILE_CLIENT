import { Reveal } from "@/components/brand/Reveal";
import { useBottomChrome } from "@/components/product/useBottomChrome";
import { BottomBar, Notice, ScreenHeader, Txt } from "@/components/ui";
import { spring, useReducedMotion } from "@/components/ui/motion";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/styles/responsive";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

const STEP = 16;

/** The dot hops along as each question is answered. */
export function StepDots({ count, at }: { count: number; at: number }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const x = useSharedValue(at * STEP);
  useEffect(() => {
    x.set(reduced ? at * STEP : withSpring(at * STEP, spring.quick));
  }, [at, reduced, x]);
  const dot = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  if (count < 2) return null;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`Step ${at + 1} of ${count}`} style={styles.dots}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.stop}>
          <View style={[styles.small, { backgroundColor: index < at ? colors.foreground : colors.line }]} />
        </View>
      ))}
      <Animated.View style={[styles.big, { backgroundColor: colors.accent }, dot]} />
    </View>
  );
}

/** Android's own back button goes to the question before, as the arrow does. */
export function useStepBack(at: number, onBack: () => void) {
  useEffect(() => {
    if (!at) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => back.remove();
  }, [at, onBack]);
}

/** One question to a page: its name in big type, the answer under it, and one button that stays put. */
export function StepFrame({
  header,
  title,
  hint,
  at,
  count,
  onBack,
  refusal,
  bar,
  children,
}: {
  /** The small line in the header: what this is all for. */
  header: string;
  title: string;
  hint?: string;
  at: number;
  count: number;
  /** To the question before. From the first one, back leaves the page. */
  onBack: () => void;
  refusal?: string | null;
  bar: React.ReactNode;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const [barHeight, setBarHeight] = useState(0);
  useBottomChrome(barHeight);
  useStepBack(at, onBack);

  const wide = { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: horizontalPadding } as const;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScreenHeader title={header} onBack={at ? onBack : undefined} actions={<StepDots count={count} at={at} />} />
      <ScrollView key={at} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[wide, styles.content]}>
        <View style={styles.head}>
          <Txt variant="title">{title}</Txt>
          {hint ? <Txt color="muted">{hint}</Txt> : null}
        </View>
        <Reveal style={styles.body}>{children}</Reveal>
      </ScrollView>
      <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
        {refusal ? (
          <View style={[wide, styles.refusal]}>
            <Notice tone="danger" message={refusal} />
          </View>
        ) : null}
        <BottomBar>{bar}</BottomBar>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  dots: { flexDirection: "row", alignItems: "center", height: 24, marginRight: 4 },
  stop: { width: STEP, alignItems: "center" },
  small: { width: 7, height: 7, borderRadius: 4 },
  big: { position: "absolute", left: 1, width: 14, height: 14, borderRadius: 7 },
  content: { paddingTop: 14, paddingBottom: 40 },
  head: { gap: 6, marginBottom: 26 },
  body: { gap: 32 },
  refusal: { paddingVertical: 10 },
});
