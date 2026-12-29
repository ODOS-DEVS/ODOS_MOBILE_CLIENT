import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type ViewProps } from "react-native";

/**
 * A soft panel for something with its own actions: an order, an address, a
 * form. Products, stores and services are photos with words under them, not cards.
 */
export function Card({ style, ...rest }: ViewProps) {
  const { colors, isDark } = useTheme();
  return <View {...rest} style={[styles.card, { backgroundColor: isDark ? colors.surface : colors.surfaceMuted }, style]} />;
}

export function Rule({ style }: Pick<ViewProps, "style">) {
  const { colors } = useTheme();
  return <View style={[styles.rule, { backgroundColor: colors.line }, style]} />;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderCurve: "continuous", padding: 18 },
  rule: { height: 1, alignSelf: "stretch" },
});
