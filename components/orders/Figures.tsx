import { Txt } from "@/components/ui";
import React from "react";
import { StyleSheet, View } from "react-native";

export type Figure = { label: string; value: string; tone?: "success"; total?: boolean };

/** Labelled amounts, one under the other, with the total last. */
export function Figures({ rows }: { rows: (Figure | false | null)[] }) {
  return (
    <View style={styles.rows}>
      {rows.map((row) =>
        row ? (
          <View key={row.label} style={styles.row} accessible accessibilityLabel={`${row.label}, ${row.value}`}>
            <Txt
              variant={row.total ? "body" : "label"}
              weight={row.total ? "semibold" : "regular"}
              color={row.tone ?? (row.total ? "foreground" : "muted")}
              style={styles.label}
            >
              {row.label}
            </Txt>
            <Txt variant={row.total ? "body" : "label"} weight={row.total ? "semibold" : "regular"} color={row.tone ?? "foreground"} tabular align="right">
              {row.value}
            </Txt>
          </View>
        ) : null,
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  label: { flexShrink: 1 },
});
