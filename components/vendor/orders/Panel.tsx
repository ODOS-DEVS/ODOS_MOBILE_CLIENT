import { Txt } from "@/components/ui";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** One part of an order's page: its name, how far it is, and what is in it. */
export function Panel({ title, side, children, style }: { title: string; side?: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.panel, style]}>
      <View style={styles.head}>
        <Txt variant="heading" style={styles.label}>
          {title}
        </Txt>
        {side ? (
          <Txt variant="small" color="muted" tabular accessibilityLiveRegion="polite">
            {side}
          </Txt>
        ) : null}
      </View>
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
  panel: { paddingTop: 26, gap: 12 },
  head: { flexDirection: "row", alignItems: "baseline", gap: 12 },
  line: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 16 },
  label: { flex: 1 },
  value: { flexShrink: 1, maxWidth: "60%" },
});
