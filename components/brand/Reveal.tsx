import { spring, useReducedMotion } from "@/components/ui/motion";
import React from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";

/** The first arrival of a page's main parts. Give each the next `order`. Never on every card of a list. */
export function Reveal({ order = 0, children, style }: { order?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={reduced ? undefined : FadeInDown.delay(order * 70).springify().damping(spring.settle.damping).stiffness(spring.settle.stiffness)} style={style}>
      {children}
    </Animated.View>
  );
}

/** Something that lands, such as a tick or a badge won. */
export function Pop({ delay = 0, children, style }: { delay?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={reduced ? undefined : ZoomIn.delay(delay).springify().damping(spring.drop.damping).stiffness(spring.drop.stiffness)} style={style}>
      {children}
    </Animated.View>
  );
}
