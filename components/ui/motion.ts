import { useState, useSyncExternalStore } from "react";
import { AccessibilityInfo, Animated, Easing } from "react-native";

/** Curves and lengths, for React Native's own Animated. */
export const ease = {
  /** Arrivals and presses. */
  snap: Easing.bezier(0.23, 1, 0.32, 1),
  /** Something travelling from one place to another. */
  move: Easing.bezier(0.77, 0, 0.175, 1),
};
export const duration = { press: 180, change: 240, sheet: 320, travel: 380 } as const;

let reduced = false;
let started = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (next === reduced) return;
  reduced = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // One question to the phone however many buttons are on screen.
  if (!started) {
    started = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(set)
      .catch(() => undefined);
    AccessibilityInfo.addEventListener("reduceMotionChanged", set);
  }
  return () => {
    listeners.delete(listener);
  };
}

const read = () => reduced;

/** True when the phone asks for less movement. Show the end state instead of animating to it. */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, read, read);
}

/** One animated number for the life of a component. React Native's own hook is missing in browsers. */
export function useAnimatedValue(start: number) {
  return useState(() => new Animated.Value(start))[0];
}

/** Reanimated springs. `drop` is the dot landing, `settle` a panel or card, `quick` a small control. */
export const spring = {
  drop: { damping: 11, stiffness: 190, mass: 0.9 },
  settle: { damping: 20, stiffness: 180, mass: 1 },
  quick: { damping: 16, stiffness: 320, mass: 0.7 },
} as const;
