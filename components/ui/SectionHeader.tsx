import { Icon } from "@/components/ui/Icon";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** The name of a section, with a way to the rest of it. */
export function SectionHeader({
  title,
  description,
  actionLabel = "See all",
  onAction,
  style,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.row}>
        <Txt variant="heading" style={styles.title}>
          {title}
        </Txt>
        {onAction ? (
          <Press onPress={onAction} accessibilityRole="link" accessibilityLabel={`${actionLabel}, ${title}`} hitSlop={6} style={styles.action}>
            <Txt variant="label" color="muted">
              {actionLabel}
            </Txt>
            <Icon name="chevron-right" size={16} color={colors.muted} />
          </Press>
        ) : null}
      </View>
      {description ? (
        <Txt variant="label" weight="regular" color="muted">
          {description}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4, marginBottom: 14 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  title: { flex: 1 },
  action: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 36 },
});
