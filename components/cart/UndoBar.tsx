import { duration, ease, Press, Txt, useReducedMotion } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect } from "react";
import { Animated, StyleSheet } from "react-native";

const STAYS_MS = 6000;

/** Says what was just taken out, with a way to put it back. Give it a key for each removal. */
export function UndoBar({ message, onUndo, onDone }: { message: string; onUndo: () => void; onDone: () => void }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const shown = useAnimatedValue(0);
  const done = React.useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    Animated.timing(shown, { toValue: 1, duration: reduced ? 0 : duration.change, easing: ease.snap, useNativeDriver: true }).start();
    const timer = setTimeout(() => done.current(), STAYS_MS);
    return () => clearTimeout(timer);
  }, [reduced, shown]);

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        styles.bar,
        {
          backgroundColor: colors.foreground,
          opacity: shown,
          transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
        },
      ]}
    >
      <Txt variant="label" weight="regular" numberOfLines={1} style={[styles.words, { color: colors.background }]}>
        {message}
      </Txt>
      <Press accessibilityLabel={`Undo. ${message}`} onPress={onUndo} style={styles.undo}>
        <Txt variant="label" weight="semibold" style={{ color: colors.background, textDecorationLine: "underline" }}>
          Undo
        </Txt>
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", borderRadius: radius.md, paddingLeft: 16, marginHorizontal: 12, marginBottom: 10 },
  words: { flex: 1 },
  undo: { minHeight: 48, minWidth: 64, alignItems: "center", justifyContent: "center", paddingHorizontal: 14 },
});
