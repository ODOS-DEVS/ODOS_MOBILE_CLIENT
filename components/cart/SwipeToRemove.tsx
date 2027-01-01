import { haptic, Icon, spring, Txt, useReducedMotion } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { LinearTransition, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";

/** Pull the row left to throw it out. Past a third of the way it goes; before that it springs back. */
export function SwipeToRemove({ onRemove, children }: { onRemove: () => void; children: React.ReactNode }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(360);
  const x = useSharedValue(0);
  const armed = useSharedValue(false);
  const far = width / 3;

  const pan = Gesture.Pan()
    // Only a sideways pull: up and down still scrolls the cart.
    .activeOffsetX([-16, 10_000])
    .failOffsetY([-12, 12])
    .onUpdate((move) => {
      x.set(Math.min(0, move.translationX));
      const past = move.translationX < -far;
      if (past !== armed.value) {
        armed.set(past);
        runOnJS(haptic.tap)();
      }
    })
    .onEnd((move) => {
      if (move.translationX < -far || move.velocityX < -900) {
        x.set(withTiming(-width, { duration: reduced ? 0 : 180 }, () => runOnJS(onRemove)()));
      } else {
        x.set(withSpring(0, spring.settle));
      }
    });

  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const under = useAnimatedStyle(() => ({ opacity: Math.min(1, -x.value / 40) }));

  return (
    <Animated.View layout={reduced ? undefined : LinearTransition.duration(220)} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <Animated.View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.under, { backgroundColor: colors.dangerSoft }, under]}>
        <Icon name="trash-2" size={20} color={colors.danger} />
        <Txt variant="label" color="danger">
          Remove
        </Txt>
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ backgroundColor: colors.background }, row]}>
          <View>{children}</View>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  under: { ...StyleSheet.absoluteFill, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8, paddingRight: 24, marginVertical: 4, borderRadius: radius.lg },
});
