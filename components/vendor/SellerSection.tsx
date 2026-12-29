import { Icon, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** A named part of a seller page. */
export function SellerSection({
  title,
  description,
  actionLabel,
  onAction,
  children,
  gap = 14,
  style,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: React.ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[{ gap }, style]}>
      <View style={styles.head}>
        <View style={styles.words}>
          <Txt variant="subheading" accessibilityRole="header">
            {title}
          </Txt>
          {description ? (
            <Txt variant="small" color="muted">
              {description}
            </Txt>
          ) : null}
        </View>
        {actionLabel && onAction ? (
          <Press onPress={onAction} accessibilityRole="link" accessibilityLabel={`${actionLabel}, ${title}`} hitSlop={8} style={styles.action}>
            <Txt variant="label" color="muted">
              {actionLabel}
            </Txt>
            <Icon name="chevron-right" size={16} color={colors.muted} />
          </Press>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** A figure with its name, one to a line. */
export function FigureLine({
  label,
  value,
  tone,
  last = false,
}: {
  label: string;
  value: string;
  tone?: "warning" | "danger" | "success";
  last?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={[styles.figure, last ? null : { borderBottomWidth: 1, borderBottomColor: colors.line }]}
    >
      <Txt variant="label" weight="regular" color="muted" style={styles.words}>
        {label}
      </Txt>
      <Txt variant="label" weight="semibold" color={tone ?? "foreground"} tabular align="right" style={styles.figureValue}>
        {value}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  words: { flex: 1, gap: 2 },
  action: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 36 },
  figure: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 46, paddingVertical: 8 },
  figureValue: { flexShrink: 1, maxWidth: "60%" },
});
