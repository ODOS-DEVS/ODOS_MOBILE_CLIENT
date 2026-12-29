import { Icon, type IconName } from "@/components/ui/Icon";
import { Txt } from "@/components/ui/Txt";
import { radius, type ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

export type NoticeTone = "info" | "success" | "warning" | "danger";

const LOOK: Record<NoticeTone, [fill: keyof ThemeTokens, ink: keyof ThemeTokens, icon: IconName]> = {
  info: ["surfaceMuted", "foreground", "info"],
  success: ["successSoft", "success", "circle-check"],
  warning: ["warningSoft", "warning", "triangle-alert"],
  danger: ["dangerSoft", "danger", "circle-alert"],
};

/** Something to know before going on, in the page rather than over it. */
export function Notice({
  message,
  title,
  tone = "info",
  action,
  style,
}: {
  message: string;
  title?: string;
  tone?: NoticeTone;
  action?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  if (!message.trim()) return null;
  const [fill, ink, icon] = LOOK[tone];
  return (
    <View
      accessibilityRole={tone === "danger" ? "alert" : undefined}
      accessibilityLiveRegion="polite"
      style={[styles.wrap, { backgroundColor: colors[fill] }, style]}
    >
      <Icon name={icon} size={18} color={colors[ink]} style={styles.icon} />
      <View style={styles.words}>
        {title ? (
          <Txt variant="label" weight="semibold" color={ink}>
            {title}
          </Txt>
        ) : null}
        <Txt variant="label" weight="regular" color={title ? "foreground" : ink}>
          {message}
        </Txt>
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", gap: 10, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  icon: { marginTop: 1 },
  words: { flex: 1, gap: 3 },
});
