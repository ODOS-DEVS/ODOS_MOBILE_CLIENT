import { Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** One part of an order's page: a rule, its name, and what is in it. */
export function Panel({ title, children, style }: { title: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.panel, { borderTopColor: colors.line }, style]}>
      <Txt variant="subheading" accessibilityRole="header">
        {title}
      </Txt>
      {children}
    </View>
  );
}

/** A name on the left and its value on the right. */
export function Line({
  label,
  value,
  strong = false,
  tone = "foreground",
}: {
  label: string;
  value: React.ReactNode;
  strong?: boolean;
  tone?: "foreground" | "success" | "muted";
}) {
  return (
    <View style={styles.line}>
      <Txt variant={strong ? "body" : "label"} weight={strong ? "semibold" : "regular"} color={strong ? tone : "muted"} style={styles.label}>
        {label}
      </Txt>
      {typeof value === "string" ? (
        <Txt variant={strong ? "body" : "label"} weight={strong ? "semibold" : "medium"} color={tone} tabular align="right" style={styles.value}>
          {value}
        </Txt>
      ) : (
        value
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderTopWidth: 1, paddingTop: 20, paddingBottom: 24, gap: 14 },
  line: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 16 },
  label: { flex: 1 },
  value: { flexShrink: 1, maxWidth: "60%" },
});
