import Fonts from "@/constants/Fonts";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

/** The full stop's width, and how far it sits above the foot of the line, as parts of the text size. */
export const DOT_RATIO = 0.21;
export const BASELINE_RATIO = 0.262;
export const LETTERS = ["o", "d", "o", "s"] as const;

/** One letter's look, shared with the splash so the two never drift apart. */
export const letterStyle = (size: number) => ({
  fontFamily: Fonts.bold,
  fontSize: size,
  lineHeight: Math.round(size * 1.22),
  letterSpacing: -size * 0.045,
  includeFontPadding: false,
});

/** "odos" and its dot. The dot is drawn, not typed, because it is the part that moves. */
export function Wordmark({ size = 28, ink, dot, style }: { size?: number; ink?: string; dot?: string; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const width = size * DOT_RATIO;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="ODOS" style={[styles.row, style]}>
      <Text allowFontScaling={false} style={[letterStyle(size), { color: ink ?? colors.foreground }]}>
        {LETTERS.join("")}
      </Text>
      <View
        style={{
          width,
          height: width,
          borderRadius: width / 2,
          marginLeft: size * 0.05,
          marginBottom: size * BASELINE_RATIO,
          backgroundColor: dot ?? colors.accent,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", alignItems: "flex-end" } });
