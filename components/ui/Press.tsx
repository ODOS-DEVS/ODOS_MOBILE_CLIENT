import { duration, ease, useReducedMotion, useAnimatedValue } from "@/components/ui/motion";
import React from "react";
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressProps = Omit<PressableProps, "style"> & {
  /** Never a function: NativeWind drops the `({ pressed }) => ...` form without a word. */
  style?: StyleProp<ViewStyle>;
  /** How far it sinks. Use 0.99 for anything as wide as the screen. */
  sink?: number;
  children?: React.ReactNode;
};

/** Anything that can be pressed. It sinks under the finger, or dims with Reduce Motion. */
export function Press({ style, sink = 0.97, disabled, onPressIn, onPressOut, children, ...rest }: PressProps) {
  const reduced = useReducedMotion();
  const down = useAnimatedValue(0);
  const to = (value: number) =>
    Animated.timing(down, {
      toValue: value,
      duration: value ? 90 : duration.press,
      easing: ease.snap,
      useNativeDriver: true,
    }).start();

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        to(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        to(0);
        onPressOut?.(event);
      }}
      style={[
        style,
        reduced
          ? { opacity: down.interpolate({ inputRange: [0, 1], outputRange: [1, 0.7] }) }
          : { transform: [{ scale: down.interpolate({ inputRange: [0, 1], outputRange: [1, sink] }) }] },
        disabled ? { opacity: 0.5 } : null,
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
