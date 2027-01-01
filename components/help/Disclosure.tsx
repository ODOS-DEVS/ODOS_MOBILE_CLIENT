import { duration, ease, Icon, Press, Txt, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

/** A question that opens onto its answer. */
export function Disclosure({
  title,
  startOpen = false,
  grouped = false,
  last = false,
  children,
}: {
  title: string;
  startOpen?: boolean;
  /** Inside a `RowGroup`, with its padding. */
  grouped?: boolean;
  /** No line under it. */
  last?: boolean;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(startOpen);
  const [turn] = useState(() => new Animated.Value(startOpen ? 1 : 0));

  useEffect(() => {
    Animated.timing(turn, { toValue: open ? 1 : 0, duration: reduced ? 0 : duration.change, easing: ease.snap, useNativeDriver: true }).start();
  }, [open, reduced, turn]);

  return (
    <View style={[grouped ? styles.grouped : null, last ? null : { borderBottomWidth: 1, borderBottomColor: colors.line }]}>
      <Press sink={0.99} onPress={() => setOpen((now) => !now)} accessibilityLabel={title} accessibilityState={{ expanded: open }} style={styles.question}>
        <Txt variant="label" style={styles.title}>
          {title}
        </Txt>
        <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }) }] }}>
          <Icon name="chevron-down" size={18} color={colors.muted} />
        </Animated.View>
      </Press>
      {open ? <Animated.View style={[styles.answer, { opacity: turn }]}>{children}</Animated.View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grouped: { paddingHorizontal: 14 },
  question: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingVertical: 12 },
  title: { flex: 1 },
  answer: { gap: 8, paddingBottom: 14, paddingRight: 24 },
});
