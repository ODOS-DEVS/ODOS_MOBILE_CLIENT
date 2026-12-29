import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Room to leave at the end of a scroll that runs under a one-button `BottomBar`. */
export function useBottomBarSpace() {
  return Math.max(useSafeAreaInsets().bottom, 12) + 58 + 14 + 24;
}

/**
 * The screen's main action, always in reach. Put it after the ScrollView, as its
 * sibling, so it takes its own space and nothing ends up behind it.
 */
export function BottomBar({
  children,
  note,
  style,
}: {
  /** Buttons, side by side. Give the main one `style={{ flex: 1 }}`. */
  children: React.ReactNode;
  /** A line or total above the buttons. */
  note?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 12) },
        style,
      ]}
    >
      <View style={styles.inner}>
        {note}
        <View style={styles.row}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderCurve: "continuous", paddingHorizontal: 16, paddingTop: 14, boxShadow: "0 -6px 24px rgba(23,20,31,0.08)" },
  inner: { width: "100%", maxWidth: 720, alignSelf: "center", gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
});
