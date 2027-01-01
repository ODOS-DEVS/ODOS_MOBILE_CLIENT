import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type ViewProps } from "react-native";

/**
 * A soft panel for something with its own actions: an order, an address, a
 * form. Products, stores and services are photos with words under them, not cards.
 */
export function Card({ outline = false, style, ...rest }: ViewProps & { /** A hairline in place of the fill. */ outline?: boolean }) {
  const { colors, isDark } = useTheme();
  const look = outline ? [styles.outline, { borderColor: colors.line }] : { backgroundColor: isDark ? colors.surface : colors.surfaceMuted };
  return <View {...rest} style={[styles.card, look, style]} />;
}

export function Rule({ style }: Pick<ViewProps, "style">) {
  const { colors } = useTheme();
  return <View style={[styles.rule, { backgroundColor: colors.line }, style]} />;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderCurve: "continuous", padding: 18 },
  outline: { borderWidth: 1, padding: 14 },
  rule: { height: 1, alignSelf: "stretch" },
});
