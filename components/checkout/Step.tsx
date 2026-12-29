import { Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One stage of checkout. The numbers are a real order: where, how fast, then paying. */
export function Step({
  number,
  title,
  description,
  children,
}: {
  number: number;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.step, number > 1 ? { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 24 } : null]}>
      <View style={styles.head}>
        <View style={[styles.number, { borderColor: colors.line }]} importantForAccessibility="no-hide-descendants">
          <Txt variant="small" weight="semibold" color="muted" maxFontSizeMultiplier={1.2} tabular>
            {number}
          </Txt>
        </View>
        <Txt variant="heading" style={styles.title}>
          {title}
        </Txt>
      </View>
      {description ? (
        <Txt variant="label" weight="regular" color="muted">
          {description}
        </Txt>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { gap: 14, paddingBottom: 28 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  number: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  title: { flex: 1 },
});
