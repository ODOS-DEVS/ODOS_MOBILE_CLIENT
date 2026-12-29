import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** A number on an icon. Nothing at zero. The control it sits on says the number aloud. */
export function CountBadge({ count, style }: { count: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  if (count < 1) return null;
  return (
    <View pointerEvents="none" style={[styles.badge, { backgroundColor: colors.accent }, style]}>
      <Txt color="accentForeground" weight="semibold" tabular maxFontSizeMultiplier={1.1} style={styles.count}>
        {count > 99 ? "99+" : count}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  count: { fontSize: 10, lineHeight: 14 },
});
