import { Icon, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { GUIDES_BY_SLUG } from "@/constants/resourceGuides";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { openGuide } from "./guides/GuideRow";

/** Points at one guide from the screen where the question comes up. */
export function GuideHintLink({
  slug,
  label,
  style,
}: {
  slug: string;
  /** Wording that fits the screen it is on. Defaults to the guide's title. */
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const guide = GUIDES_BY_SLUG[slug];
  if (!guide) return null;
  return (
    <Press
      sink={0.99}
      accessibilityRole="link"
      onPress={() => openGuide(guide.slug)}
      style={[styles.wrap, { borderColor: colors.line, backgroundColor: colors.surface }, style]}
    >
      <Icon name="book-open" size={18} color={colors.muted} />
      <Txt variant="label" style={styles.label}>
        {label ?? guide.title}
      </Txt>
      <Icon name="chevron-right" size={18} color={colors.muted} />
    </Press>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderRadius: radius.lg },
  label: { flex: 1 },
});
