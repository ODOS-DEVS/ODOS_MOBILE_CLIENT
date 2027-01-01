import { Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

export type StepWords = { title: string; body?: string };

/** Things that happen one after another. */
export function Steps({ steps }: { steps: StepWords[] }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="list">
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        return (
          <View key={step.title} style={styles.step} accessible accessibilityLabel={`Step ${index + 1}. ${step.title}. ${step.body ?? ""}`}>
            <View style={styles.rail}>
              <View style={[styles.number, { backgroundColor: colors.surfaceMuted }]}>
                <Txt variant="caption" weight="semibold" tabular maxFontSizeMultiplier={1.2}>
                  {index + 1}
                </Txt>
              </View>
              {last ? null : <View style={[styles.thread, { backgroundColor: colors.line }]} />}
            </View>
            <View style={[styles.words, last ? null : styles.gap]}>
              <Txt variant="label">
                {step.title}
              </Txt>
              {step.body ? (
                <Txt variant="small" color="muted">
                  {step.body}
                </Txt>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", gap: 12 },
  rail: { alignItems: "center" },
  number: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  thread: { width: 1, flexGrow: 1, marginVertical: 4 },
  words: { flex: 1, paddingTop: 2, gap: 2 },
  gap: { paddingBottom: 14 },
});
