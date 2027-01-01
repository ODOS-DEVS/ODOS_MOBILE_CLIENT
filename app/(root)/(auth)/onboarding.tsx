import { BagScene } from "@/components/onboarding/BagScene";
import { TOUR, useGrounds } from "@/components/onboarding/copy";
import { GoScene } from "@/components/onboarding/GoScene";
import { PriceScene } from "@/components/onboarding/PriceScene";
import { RoadScene } from "@/components/onboarding/RoadScene";
import type { SceneProps } from "@/components/onboarding/scene";
import { Button } from "@/components/ui/Button";
import { haptic } from "@/components/ui/haptics";
import { Icon } from "@/components/ui/Icon";
import { spring, useReducedMotion } from "@/components/ui/motion";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { useAuth } from "@/context/AuthContext";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { exitAuthToHome, goToSignIn, goToSignUp } from "@/utils/authNavigation";
import { markOnboardingComplete } from "@/utils/onboardingStorage";
import { useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const LAST = TOUR.length - 1;
const SCENES: React.ComponentType<SceneProps>[] = [BagScene, PriceScene, RoadScene, GoScene];
const TURN_MS = 620;
const BUTTON = 76;
const GUTTER = 28;

type Frame = { width: number; height: number; top: number; bottom: number; cx: number; cy: number };

/**
 * Four pages, orange and plain in turn. The round button at the foot is the next page, seen
 * through a hole its own size: pressing it, or swiping, opens the hole until the
 * page is all there is.
 */
export default function OnboardingScreen() {
  const router = useRouter();
  const grounds = useGrounds();
  const { user } = useAuth();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  useBlockBackNavigation(true);

  const progress = useSharedValue(0);
  const start = useSharedValue(0);
  const [stop, setStop] = useState(0);
  const leaving = useRef(false);

  const bottom = Math.max(insets.bottom, 16) + 8;
  const frame: Frame = {
    width,
    height,
    top: insets.top,
    bottom,
    cx: width - GUTTER - BUTTON / 2,
    cy: height - bottom - BUTTON / 2,
  };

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
      progress.set(reduced ? to : withTiming(to, { duration: TURN_MS, easing: Easing.bezier(0.6, 0, 0.2, 1) }));
    },
    [progress, reduced],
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
      const at = start.value - e.translationX / (width * 0.95);
      progress.set(Math.max(0, Math.min(LAST, at)));
    })
    .onEnd((e) => {
      const from = Math.round(start.value);
      const moved = -e.translationX / width - e.velocityX / 1800;
      const to = Math.max(0, Math.min(LAST, from + (moved > 0.28 ? 1 : moved < -0.28 ? -1 : 0)));
      progress.set(reduced ? to : withTiming(to, { duration: 380, easing: Easing.bezier(0.22, 0.8, 0.3, 1) }));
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
  const early = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [LAST - 0.7, LAST - 0.3], [1, 0], "clamp") }));
  const ending = useAnimatedStyle(() => {
    const k = interpolate(progress.value, [LAST - 0.35, LAST], [0, 1], "clamp");
    return { opacity: k, transform: [{ translateY: (1 - k) * 40 }] };
  });
  const { ink, fill } = grounds[TOUR[stop].ground];
  const bright = fill !== grounds.accent.fill && ink !== "#161618";

  return (
    <GestureDetector gesture={swipe}>
      <View style={[styles.screen, { backgroundColor: grounds.accent.fill }]}>
        <StatusBar style={bright ? "light" : "dark"} />
        <Page index={0} progress={progress} stop={stop} frame={frame} live={focused} still={reduced} />
        {TOUR.slice(1).map((page, index) => (
          <Porthole key={page.key} index={index + 1} progress={progress} frame={frame}>
            <Page index={index + 1} progress={progress} stop={stop} frame={frame} live={focused} still={reduced} />
          </Porthole>
        ))}

        <Animated.View
          pointerEvents={last ? "none" : "box-none"}
          accessibilityElementsHidden={last}
          importantForAccessibility={last ? "no-hide-descendants" : "auto"}
          aria-hidden={last}
          style={[StyleSheet.absoluteFill, early]}
        >
          <Press onPress={lookAround} accessibilityLabel="Skip and start shopping" hitSlop={10} style={[styles.skip, { top: insets.top + 10 }]}>
            <Txt variant="label" weight="bold" style={{ color: ink }}>
              Skip
            </Txt>
          </Press>
          <View pointerEvents="none" accessible accessibilityLabel={`Page ${stop + 1} of ${TOUR.length}`} style={[styles.steps, { bottom: bottom + BUTTON / 2 - 5 }]}>
            {TOUR.map((page, index) => (
              <Step key={page.key} index={index} progress={progress} ink={ink} />
            ))}
          </View>
          <Press
            onPress={() => goTo(stop + 1)}
            accessibilityLabel="Next"
            sink={0.9}
            style={[styles.next, { left: frame.cx - BUTTON / 2, top: frame.cy - BUTTON / 2 }]}
          >
            <Icon name="arrow-right" size={30} strokeWidth={2.6} color={grounds[TOUR[Math.min(LAST, stop + 1)].ground].ink} />
          </Press>
        </Animated.View>

        <Animated.View
          pointerEvents={last ? "auto" : "none"}
          accessibilityElementsHidden={!last}
          importantForAccessibility={last ? "auto" : "no-hide-descendants"}
          aria-hidden={!last}
          style={[styles.ending, { bottom }, ending]}
        >
          <Button variant="accent" size="lg" full label="Start looking around" onPress={lookAround} />
          <View style={styles.pair}>
            <Press onPress={createAccount} accessibilityLabel="Sign up" style={styles.quiet}>
              <Txt variant="label" weight="bold" align="center">Sign up</Txt>
            </Press>
            <Press onPress={logIn} accessibilityLabel="Log in" style={styles.quiet}>
              <Txt variant="label" weight="bold" align="center">Log in</Txt>
            </Press>
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

/** The hole the next page shows through: the button at rest, the whole screen when open. */
function Porthole({ index, progress, frame, children }: { index: number; progress: SharedValue<number>; frame: Frame; children: React.ReactNode }) {
  const { width, height, cx, cy } = frame;
  const grounds = useGrounds();
  const far = Math.hypot(cx, cy) + 24;
  const radius = (p: number) => {
    "worklet";
    const open = p - (index - 1);
    if (open >= 0) return BUTTON / 2 + (far - BUTTON / 2) * Math.min(1, open);
    // The button after this one pops up as this page finishes opening.
    return (BUTTON / 2) * Math.max(0, Math.min(1, (open + 0.3) / 0.3));
  };
  const hole = useAnimatedStyle(() => {
    const r = radius(progress.value);
    return { left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: r };
  });
  const inner = useAnimatedStyle(() => {
    const r = radius(progress.value);
    return { transform: [{ translateX: r - cx }, { translateY: r - cy }] };
  });
  return (
    <Animated.View style={[styles.hole, { backgroundColor: grounds[TOUR[index].ground].fill }, hole]}>
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, width, height }, inner]}>{children}</Animated.View>
    </Animated.View>
  );
}

function Page({ index, progress, stop, frame, live, still }: { index: number; progress: SharedValue<number>; stop: number; frame: Frame; live: boolean; still: boolean }) {
  const { width, height, top, bottom } = frame;
  const page = TOUR[index];
  const { ink } = useGrounds()[page.ground];
  const Scene = SCENES[index];
  const current = stop === index;
  // What is left once the words and buttons have their room.
  const foot = bottom + (index === LAST ? 128 : BUTTON) + 26;
  const words = width < 360 || height < 700 ? 150 : 186;
  const scene = Math.min(width - GUTTER * 2, height - top - 54 - foot - words, 400);
  const small = width < 360 || height < 700;

  const shown = useAnimatedStyle(() => {
    const away = progress.value - index;
    // Behind a button-sized hole there is only colour.
    return { opacity: away < -0.9 ? 0 : 1, transform: [{ translateX: away < 0 ? -away * 60 : -away * 30 }] };
  });

  return (
    <Animated.View
      accessibilityElementsHidden={!current}
      importantForAccessibility={current ? "auto" : "no-hide-descendants"}
      aria-hidden={!current}
      style={[{ width, height, paddingTop: top + 54, paddingBottom: foot, paddingHorizontal: GUTTER }, shown]}
    >
      <View style={styles.scene}>
        <Scene active={current && live} still={still} size={Math.max(160, scene)} />
      </View>
      <Words title={page.title} body={page.body} ink={ink} current={current} still={still} small={small} />
    </Animated.View>
  );
}

function Words({ title, body, ink, current, still, small }: { title: string; body: string; ink: string; current: boolean; still: boolean; small: boolean }) {
  const up = useSharedValue(current ? 1 : 0);
  useEffect(() => {
    up.set(still ? 1 : current ? withSpring(1, spring.settle) : withTiming(0, { duration: 200 }));
  }, [current, still, up]);
  const first = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.value) * 44 }] }));
  const second = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.value) * 72 }] }));
  return (
    <View style={styles.words}>
      <Animated.View style={first}>
        <Txt variant="hero" maxFontSizeMultiplier={1.15} style={[{ color: ink }, small ? styles.heroSmall : styles.hero]}>
          {title}
        </Txt>
      </Animated.View>
      <Animated.View style={second}>
        <Txt weight="medium" maxFontSizeMultiplier={1.3} style={[styles.body, { color: ink }]}>
          {body}
        </Txt>
      </Animated.View>
    </View>
  );
}

function Step({ index, progress, ink }: { index: number; progress: SharedValue<number>; ink: string }) {
  const style = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(progress.value - index));
    return { width: 10 + near * 22, opacity: 0.28 + near * 0.72 };
  });
  return <Animated.View style={[styles.step, { backgroundColor: ink }, style]} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: "hidden" },
  hole: { position: "absolute", overflow: "hidden" },
  scene: { flex: 1, alignItems: "center", justifyContent: "center" },
  words: { gap: 12, maxWidth: 460 },
  hero: { fontSize: 46, lineHeight: 48, letterSpacing: -2.2 },
  heroSmall: { fontSize: 36, lineHeight: 38, letterSpacing: -1.6 },
  body: { fontSize: 16, lineHeight: 24, maxWidth: 320 },
  skip: { position: "absolute", right: GUTTER, minHeight: 44, justifyContent: "center" },
  steps: { position: "absolute", left: GUTTER, flexDirection: "row", gap: 6 },
  step: { height: 10, borderRadius: 5 },
  next: { position: "absolute", width: BUTTON, height: BUTTON, borderRadius: BUTTON / 2, alignItems: "center", justifyContent: "center" },
  ending: { position: "absolute", left: GUTTER, right: GUTTER, gap: 10 },
  pair: { flexDirection: "row", gap: 8 },
  quiet: { flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center" },
});
