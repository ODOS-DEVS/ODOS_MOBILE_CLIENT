import { Icon, type IconName } from "@/components/ui/Icon";
import { Txt } from "@/components/ui/Txt";
import type { ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

const TONE: Record<BadgeTone, [fill: keyof ThemeTokens, ink: keyof ThemeTokens]> = {
  neutral: ["surfaceMuted", "foreground"],
  accent: ["accent", "accentForeground"],
  success: ["successSoft", "success"],
  warning: ["warningSoft", "warning"],
  danger: ["dangerSoft", "danger"],
};

/** A state in one or two words. It is not pressable; use `Chip` for that. */
export function Badge({
  label,
  tone = "neutral",
  icon,
  style,
}: {
  label: string;
  tone?: BadgeTone;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const [fill, ink] = TONE[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors[fill] }, style]}>
      {icon ? <Icon name={icon} size={13} color={colors[ink]} /> : null}
      <Txt variant="caption" weight="bold" color={ink} numberOfLines={1} style={styles.label}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    maxWidth: "100%",
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  label: { flexShrink: 1 },
});
