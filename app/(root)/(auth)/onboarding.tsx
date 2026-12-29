import { ONBOARDING_STOPS } from "@/components/onboarding/copy";
import { OnboardingWords, RoadTrack } from "@/components/onboarding/OnboardingWords";
import { MarketScene } from "@/components/onboarding/scene/MarketScene";
import { Button } from "@/components/ui/Button";
import { haptic } from "@/components/ui/haptics";
import { useReducedMotion } from "@/components/ui/motion";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { exitAuthToHome, goToSignIn, goToSignUp } from "@/utils/authNavigation";
import { markOnboardingComplete } from "@/utils/onboardingStorage";
import { useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, BackHandler, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const LAST = ONBOARDING_STOPS.length - 1;

/** Pressing Next plays the stretch to the next stop at a pace you can follow. */
const RIDE_MS = 1700;
/** Letting go of a swipe only has to finish what the thumb started. */
const SETTLE_MS = 760;

export default function OnboardingScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  useBlockBackNavigation(true);

  const progress = useSharedValue(0);
  const target = useSharedValue(0);
  const start = useSharedValue(0);
  const [stop, setStop] = useState(0);
  const [awake, setAwake] = useState(AppState.currentState !== "background");
  const leaving = useRef(false);

  const wide = width >= 640 && width > height;
  const short = height < 700;

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => setAwake(state === "active"));
    return () => sub.remove();
  }, []);

  useAnimatedReaction(
    () => Math.round(progress.value),
    (now, before) => {
      if (before !== null && now !== before) runOnJS(setStop)(now);
    },
  );

  const felt = useRef(0);
  useEffect(() => {
    if (felt.current === stop) return;
    felt.current = stop;
    haptic.tap();
  }, [stop]);

  const goTo = useCallback(
    (next: number) => {
      const to = Math.max(0, Math.min(LAST, next));
      target.set(to);
      progress.set(reduced ? to : withTiming(to, { duration: RIDE_MS, easing: Easing.bezier(0.45, 0.05, 0.25, 1) }));
    },
    [progress, reduced, target],
  );

  useEffect(() => {
    if (Platform.OS !== "android" || !focused || stop === 0) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goTo(stop - 1);
      return true;
    });
    return () => sub.remove();
  }, [focused, goTo, stop]);

  const swipe = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-24, 24])
    .onStart(() => {
      start.set(progress.get());
    })
    .onUpdate((e) => {
      if (reduced) return;
      const at = start.value - e.translationX / (width * 0.9);
      // A little give at both ends, so the edge is felt and not hit.
      progress.set(at < 0 ? at * 0.25 : at > LAST ? LAST + (at - LAST) * 0.25 : at);
    })
    .onEnd((e) => {
      const from = Math.round(start.value);
      const moved = -e.translationX / width - e.velocityX / 1800;
      const to = Math.max(0, Math.min(LAST, from + (moved > 0.28 ? 1 : moved < -0.28 ? -1 : 0)));
      target.set(to);
      progress.set(reduced ? to : withTiming(to, { duration: SETTLE_MS, easing: Easing.bezier(0.22, 0.8, 0.3, 1) }));
    });

  const leave = useCallback((go: () => void) => {
    if (leaving.current) return;
    leaving.current = true;
    void markOnboardingComplete()
      // Worst case the tour shows once more. It must never keep someone out.
      .catch(() => undefined)
      .then(go);
  }, []);
  const createAccount = () => leave(() => goToSignUp(router));
  const logIn = () => leave(() => goToSignIn(router));
  const lookAround = () => leave(() => exitAuthToHome(router, user));

  const last = stop === LAST;
  const guest = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (progress.value - LAST + 0.5) * 2)) }));
  const skip = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (LAST - 0.5 - progress.value) * 2)) }));

  // The sky turns to dusk at the door, where dark status icons would be lost.
  const lightBar = isDark || (last && !wide);
  const gutter = width < 360 ? 20 : 24;

  return (
    <GestureDetector gesture={swipe}>
      <View style={[styles.screen, wide && styles.sides, { backgroundColor: colors.background }]}>
        <StatusBar style={lightBar ? "light" : "dark"} />

        <View style={styles.scene}>
          <MarketScene progress={progress} isDark={isDark} still={reduced} riding={focused && awake && stop === 2} />
        </View>

        <View
          style={
            wide
              ? { width: Math.max(320, Math.min(440, width * 0.42)) + insets.right }
              : { maxHeight: height * 0.62 }
          }
        >
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.panel,
              wide && styles.panelWide,
              {
                paddingLeft: gutter,
                paddingRight: gutter + (wide ? insets.right : 0),
                paddingTop: wide ? insets.top + 56 : short ? 16 : 22,
                paddingBottom: Math.max(insets.bottom, short ? 8 : 14),
              },
            ]}
          >
            <View style={[styles.column, { gap: short ? 14 : 20 }]}>
              <RoadTrack progress={progress} stop={stop} />
              <OnboardingWords progress={progress} stop={stop} small={short || width < 360} />
              <View>
                <Button
                  variant="accent"
                  size="lg"
                  full
                  label={last ? "Create an account" : "Next"}
                  onPress={last ? createAccount : () => goTo(Math.round(target.value) + 1)}
                />
                <View style={styles.links}>
                  <Button variant="ghost" label="Log in" onPress={logIn} />
                  <Animated.View
                    style={guest}
                    pointerEvents={last ? "auto" : "none"}
                    accessibilityElementsHidden={!last}
                    importantForAccessibility={last ? "auto" : "no-hide-descendants"}
                    aria-hidden={!last}
                  >
                    <Button variant="ghost" label="Look around first" onPress={lookAround} />
                  </Animated.View>
                </View>
              </View>
            </View>
          </ScrollView>
        </View>

        <Animated.View
          style={[styles.skip, { top: insets.top + 6, right: insets.right + 14 }, skip]}
          pointerEvents={last ? "none" : "auto"}
          accessibilityElementsHidden={last}
          importantForAccessibility={last ? "no-hide-descendants" : "auto"}
          aria-hidden={last}
        >
          <Button variant="outline" size="sm" label="Skip" accessibilityLabel="Skip and start shopping" onPress={lookAround} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  sides: { flexDirection: "row" },
  scene: { flex: 1, minHeight: 140 },
  panel: { flexGrow: 1 },
  panelWide: { justifyContent: "center" },
  column: { width: "100%", maxWidth: 480, alignSelf: "center" },
  links: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", marginTop: 4, marginHorizontal: -20 },
  skip: { position: "absolute" },
});
