import { BASELINE_RATIO, DOT_RATIO, LETTERS, letterStyle } from "@/components/brand/Wordmark";
import { spring, useReducedMotion } from "@/components/ui/motion";
import { Txt } from "@/components/ui/Txt";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import { AUTH_ONBOARDING_HREF, exitAuthToHome } from "@/utils/authNavigation";
import { hasCompletedOnboarding } from "@/utils/onboardingStorage";
import { router, SplashScreen as ExpoSplashScreen } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

// The whole opening, from a screen of orange to the finished logo, held for a beat.
const MIN_VISIBLE_MS = 1900;
const REDUCED_MOTION_MIN_VISIBLE_MS = 500;
const GROW_MS = 460;
const FADE_MS = 200;
const WORD = 68;
const DOT = WORD * DOT_RATIO;

// Startup waits on two reads: the auth session and the persisted workspace mode.
// Both are needed to pick the right landing screen -- an approved vendor in
// sell-only mode belongs on their dashboard, not the shopper home.
//
// Neither is allowed to hold the app hostage. The session read makes a network
// call, and on a weak connection that can run to the global 30s fetch timeout;
// a blank screen for 30 seconds is indistinguishable from a crash. So the wait
// is budgeted: past SLOW_HINT_MS we say so, and past BOOT_BUDGET_MS we go
// anyway. Leaving early is safe because the session keeps hydrating in the
// background and every screen reads it reactively -- the same state the app is
// already in for a signed-out visitor.
const SLOW_HINT_MS = 3_500;
const BOOT_BUDGET_MS = 8_000;

export default function SplashScreen() {
  const { isHydrating, user } = useAuth();
  const workspaceHydrated = useWorkspaceModeStore((state) => state.hydrated);
  const reducedMotion = useReducedMotion();
  const { colors, isDark } = useTheme();
  const { width, height } = useWindowDimensions();

  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean | null>(null);
  const [minVisibleElapsed, setMinVisibleElapsed] = useState(false);
  const [bootBudgetExpired, setBootBudgetExpired] = useState(false);
  const [showSlowHint, setShowSlowHint] = useState(false);

  const mountedAtRef = useRef(0);
  const hasHiddenNativeSplashRef = useRef(false);
  const hasNavigatedRef = useRef(false);
  /** 1 covers the screen, 0 is the full stop after "odos". */
  const cover = useSharedValue(1);
  const lift = useSharedValue(1);
  const squash = useSharedValue(0);
  const page = useSharedValue(1);

  // The native splash is a flat screen of the same orange, so taking it away shows
  // nothing. What follows is that orange gathering itself into the logo's dot.
  useEffect(() => {
    // Declared first so the timers below can measure from it. Reading the clock
    // during render is impure -- it re-evaluates on every render while only the
    // first value is ever used.
    mountedAtRef.current = Date.now();

    if (hasHiddenNativeSplashRef.current) {
      return;
    }
    hasHiddenNativeSplashRef.current = true;
    void ExpoSplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      cover.set(0);
      lift.set(0);
      return;
    }
    cover.set(withDelay(160, withTiming(0, { duration: 720, easing: Easing.bezier(0.7, 0, 0.15, 1) })));
    // It hangs above the line for a moment, falls, and flattens a little as it lands.
    lift.set(withDelay(860, withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) })));
    squash.set(withDelay(1110, withSequence(withTiming(1, { duration: 70 }), withSpring(0, spring.drop))));
  }, [cover, lift, reducedMotion, squash]);

  // Read once, and treat any failure as "not yet onboarded" rather than letting
  // it settle nothing: a screen that never resolves has no way out for the user.
  useEffect(() => {
    let cancelled = false;
    void hasCompletedOnboarding()
      .catch(() => false)
      .then((completed) => {
        if (!cancelled) {
          setOnboardingCompleted(completed);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Measured from mount rather than from when reduced-motion resolves, so the
  // brand hold is the intended length however late that preference arrives.
  useEffect(() => {
    const target = reducedMotion ? REDUCED_MOTION_MIN_VISIBLE_MS : MIN_VISIBLE_MS;
    const remaining = Math.max(0, target - (Date.now() - mountedAtRef.current));
    const timeout = setTimeout(() => setMinVisibleElapsed(true), remaining);
    return () => clearTimeout(timeout);
  }, [reducedMotion]);

  useEffect(() => {
    const hintTimeout = setTimeout(() => setShowSlowHint(true), SLOW_HINT_MS);
    const budgetTimeout = setTimeout(() => setBootBudgetExpired(true), BOOT_BUDGET_MS);
    return () => {
      clearTimeout(hintTimeout);
      clearTimeout(budgetTimeout);
    };
  }, []);

  const startupSettled = !isHydrating && workspaceHydrated;
  const canLaunch =
    onboardingCompleted !== null &&
    minVisibleElapsed &&
    (startupSettled || bootBudgetExpired);

  useEffect(() => {
    if (!canLaunch || hasNavigatedRef.current) {
      return;
    }

    hasNavigatedRef.current = true;
    const exitDuration = reducedMotion ? 0 : onboardingCompleted ? FADE_MS : GROW_MS;
    // The tour opens on orange, so the dot swells into its first page. Home just takes over.
    if (onboardingCompleted) page.set(withTiming(0, { duration: exitDuration }));
    else cover.set(withTiming(1, { duration: exitDuration, easing: Easing.bezier(0.6, 0, 0.3, 1) }));

    const timeout = setTimeout(() => {
      if (onboardingCompleted) {
        exitAuthToHome(router, user);
      } else {
        router.replace(AUTH_ONBOARDING_HREF);
      }
    }, exitDuration);

    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canLaunch, onboardingCompleted, reducedMotion, user]);

  // Drawn big and shrunk, never small and blown up, so its edge stays sharp.
  const disc = Math.ceil(Math.hypot(width, height) * 1.25) * 2;
  const smallest = DOT / disc;
  const dotStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -lift.value * 96 },
      { translateY: squash.value * DOT * 0.18 },
      { scaleX: (smallest + (1 - smallest) * cover.value) * (1 + squash.value * 0.45) },
      { scaleY: (smallest + (1 - smallest) * cover.value) * (1 - squash.value * 0.4) },
    ],
  }));
  const pageStyle = useAnimatedStyle(() => ({ opacity: page.value }));

  // Only while genuinely still waiting — never during the normal fast launch,
  // and never once we have decided to leave.
  const isWaitingOnStartup = showSlowHint && !startupSettled && !canLaunch;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Animated.View style={[styles.content, pageStyle]}>
        <View accessible accessibilityRole="image" accessibilityLabel="ODOS" style={styles.word}>
          {LETTERS.map((letter, index) => (
            <Letter key={index} letter={letter} index={index} ink={colors.foreground} still={reducedMotion} />
          ))}
          <View style={styles.dot}>
            <Animated.View
              style={[
                {
                  position: "absolute",
                  width: disc,
                  height: disc,
                  left: (DOT - disc) / 2,
                  top: (DOT - disc) / 2,
                  borderRadius: disc / 2,
                  backgroundColor: colors.accent,
                },
                dotStyle,
              ]}
            />
          </View>
        </View>
        {isWaitingOnStartup ? (
          <Animated.View entering={reducedMotion ? undefined : FadeIn.duration(240)} style={styles.below}>
            <Txt variant="small" color="muted" align="center" accessibilityLiveRegion="polite">
              Still connecting…
            </Txt>
          </Animated.View>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** Each letter climbs into the line behind the one before it. */
function Letter({ letter, index, ink, still }: { letter: string; index: number; ink: string; still: boolean }) {
  const up: SharedValue<number> = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) up.set(1);
    else up.set(withDelay(560 + index * 70, withSpring(1, spring.settle)));
  }, [index, still, up]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, up.value * 2), transform: [{ translateY: (1 - up.value) * WORD * 0.7 }] }));
  return (
    <Animated.Text allowFontScaling={false} style={[letterStyle(WORD), { color: ink }, style]}>
      {letter}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: "hidden" },
  content: { flex: 1, alignItems: "center", justifyContent: "center" },
  word: { flexDirection: "row", alignItems: "flex-end" },
  dot: { width: DOT, height: DOT, marginLeft: WORD * 0.05, marginBottom: WORD * BASELINE_RATIO },
  below: { position: "absolute", left: 24, right: 24, top: "50%", marginTop: WORD },
});
