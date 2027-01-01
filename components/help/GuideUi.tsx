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
      style={[styles.wrap, { borderColor: colors.line }, style]}
    >
      <Icon name="book-open" size={18} color={colors.muted} />
      <Txt variant="small" weight="medium" style={styles.label}>
        {label ?? guide.title}
      </Txt>
      <Icon name="chevron-right" size={18} color={colors.muted} />
    </Press>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderRadius: radius.lg },
  label: { flex: 1 },
});
