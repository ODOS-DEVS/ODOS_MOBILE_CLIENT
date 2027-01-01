import { haptic } from "@/components/ui/haptics";
import { spring, useReducedMotion } from "@/components/ui/motion";
import { useTheme } from "@/context/ThemeContext";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";

const SIZE = 18;
const FLIGHT_MS = 560;

type Point = { x: number; y: number };
type Flight = { id: number; from: Point; to: Point; landed?: () => void };
type Target = React.RefObject<ViewInstance | null>;

type DotFlightValue = {
  /** Throws the dot from a view into the cart. Runs `landed` at once when there is nowhere to fly. */
  throwToCart: (from: ViewInstance | null, landed?: () => void) => void;
  /** The newest cart icon on screen catches the dot. Returns the way to stop. */
  catchWith: (target: Target, bump: () => void) => () => void;
};

const DotFlightContext = createContext<DotFlightValue | null>(null);

const middleOf = (view: ViewInstance | null) =>
  new Promise<Point | null>((resolve) => {
    if (!view) return resolve(null);
    view.measureInWindow((x, y, width, height) => resolve(width > 0 && Number.isFinite(x) ? { x: x + width / 2, y: y + height / 2 } : null));
  });

/** Wraps the app, so the dot can cross any screen on its way to the cart. */
export function DotFlightProvider({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [flights, setFlights] = useState<Flight[]>([]);
  const targets = useRef<{ target: Target; bump: () => void }[]>([]);
  const next = useRef(0);

  const catchWith = useCallback((target: Target, bump: () => void) => {
    const entry = { target, bump };
    targets.current.push(entry);
    return () => {
      targets.current = targets.current.filter((item) => item !== entry);
    };
  }, []);

  const throwToCart = useCallback(
    async (view: ViewInstance | null, landed?: () => void) => {
      const goal = targets.current[targets.current.length - 1];
      const [from, to] = reduced || !goal ? [null, null] : await Promise.all([middleOf(view), middleOf(goal.target.current)]);
      if (!from || !to) {
        haptic.success();
        landed?.();
        return;
      }
      const id = next.current++;
      setFlights((now) => [...now.slice(-3), { id, from, to, landed: () => { goal.bump(); landed?.(); } }]);
    },
    [reduced],
  );

  const finish = useCallback((flight: Flight) => {
    haptic.success();
    flight.landed?.();
    setFlights((now) => now.filter((item) => item.id !== flight.id));
  }, []);

  const value = useMemo(() => ({ throwToCart, catchWith }), [catchWith, throwToCart]);

  return (
    <DotFlightContext.Provider value={value}>
      {children}
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={StyleSheet.absoluteFill}>
        {flights.map((flight) => (
          <FlyingDot key={flight.id} flight={flight} onDone={finish} />
        ))}
      </View>
    </DotFlightContext.Provider>
  );
}

function FlyingDot({ flight, onDone }: { flight: Flight; onDone: (flight: Flight) => void }) {
  const { colors } = useTheme();
  const t = useSharedValue(0);
  const { from, to } = flight;

  useEffect(() => {
    t.set(withTiming(1, { duration: FLIGHT_MS, easing: Easing.bezier(0.4, 0, 0.7, 1) }, (ended) => { if (ended) runOnJS(onDone)(flight); }));
  }, [flight, onDone, t]);

  const style = useAnimatedStyle(() => {
    const p = t.value;
    // A thrown ball: up first, over the top, then down into the bag.
    const peak = Math.min(from.y, to.y) - 90;
    const y = (1 - p) * (1 - p) * from.y + 2 * (1 - p) * p * peak + p * p * to.y;
    const x = from.x + (to.x - from.x) * p;
    return { transform: [{ translateX: x - SIZE / 2 }, { translateY: y - SIZE / 2 }, { scale: p < 0.2 ? 0.4 + p * 5 : 1.4 - (p - 0.2) * 0.9 }] };
  });

  return <Animated.View style={[styles.dot, { backgroundColor: colors.accent }, style]} />;
}

export function useDotFlight() {
  const value = useContext(DotFlightContext);
  if (!value) throw new Error("useDotFlight must be used inside DotFlightProvider");
  return value;
}

/** For a cart icon: put `ref` on it, and `style` on the part that should jump when the dot lands. */
export function useCartCatcher(active = true) {
  const { catchWith } = useDotFlight();
  const ref = useRef<ViewInstance>(null);
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!active) return;
    return catchWith(ref, () => scale.set(withSequence(withTiming(1.32, { duration: 90 }), withSpring(1, spring.drop))));
  }, [active, catchWith, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return { ref, style };
}

const styles = StyleSheet.create({ dot: { position: "absolute", left: 0, top: 0, width: SIZE, height: SIZE, borderRadius: SIZE / 2 } });
