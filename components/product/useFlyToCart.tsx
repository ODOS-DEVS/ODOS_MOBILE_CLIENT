import { ease, haptic, Media, useReducedMotion } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { useTheme } from "@/context/ThemeContext";
import React, { useCallback, useRef, useState } from "react";
import { Animated, StyleSheet, type ImageSourcePropType, type ViewInstance } from "react-native";

const SIZE = 56;
const FLIGHT_MS = 520;

type Flight = { fromX: number; fromY: number; toX: number; toY: number };

const middle = (view: ViewInstance | null) =>
  new Promise<{ x: number; y: number } | null>((resolve) => {
    if (!view) return resolve(null);
    view.measureInWindow((x, y, width, height) => resolve(Number.isFinite(x) ? { x: x + width / 2, y: y + height / 2 } : null));
  });

/**
 * The product's picture leaves the button and drops into the cart, whose count
 * then goes up. With less motion asked for, only the count changes.
 */
export function useFlyToCart(image: ImageSourcePropType | undefined, name: string) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const root = useRef<ViewInstance>(null);
  const from = useRef<ViewInstance>(null);
  const cart = useRef<ViewInstance>(null);
  const progress = useAnimatedValue(0);
  const bump = useAnimatedValue(1);
  const [flight, setFlight] = useState<Flight | null>(null);

  const land = useCallback(() => {
    haptic.success();
    if (reduced) return;
    Animated.sequence([
      Animated.timing(bump, { toValue: 1.22, duration: 110, easing: ease.snap, useNativeDriver: true }),
      Animated.timing(bump, { toValue: 1, duration: 180, easing: ease.snap, useNativeDriver: true }),
    ]).start();
  }, [bump, reduced]);

  /** Runs `landed` when the picture arrives, or at once when nothing flies. */
  const fly = useCallback(
    async (landed: () => void) => {
      const [origin, start, end] = reduced ? [null, null, null] : await Promise.all([middle(root.current), middle(from.current), middle(cart.current)]);
      if (!origin || !start || !end) {
        landed();
        land();
        return;
      }
      // Measured against the page's own middle, so a split screen or a status bar never shifts it.
      setFlight({ fromX: start.x - origin.x, fromY: start.y - origin.y, toX: end.x - origin.x, toY: end.y - origin.y });
      progress.setValue(0);
      Animated.timing(progress, { toValue: 1, duration: FLIGHT_MS, easing: ease.move, useNativeDriver: true }).start(() => {
        setFlight(null);
        landed();
        land();
      });
    },
    [land, progress, reduced],
  );

  const overlay = flight ? (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.piece,
        {
          borderColor: colors.surface,
          opacity: progress.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0.2] }),
          transform: [
            { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [flight.fromX, flight.toX] }) },
            {
              // Rises faster than it crosses, so it travels in an arc.
              translateY: progress.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [flight.fromY, flight.fromY + (flight.toY - flight.fromY) * 0.68, flight.toY],
              }),
            },
            { scale: progress.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.6, 1, 0.3] }) },
          ],
        },
      ]}
    >
      <Media source={image} name={name} width={SIZE} style={StyleSheet.absoluteFill} />
    </Animated.View>
  ) : null;

  return { root, from, cart, bump, fly, overlay };
}

const styles = StyleSheet.create({
  piece: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: SIZE,
    height: SIZE,
    marginLeft: -SIZE / 2,
    marginTop: -SIZE / 2,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    overflow: "hidden",
  },
});
