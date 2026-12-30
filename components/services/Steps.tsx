import { Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

export type StepWords = { title: string; body?: string };

/** Things that happen one after another. On a field of cloth, give its `ink` and its fill as `paper`. */
export function Steps({ steps, ink, paper }: { steps: StepWords[]; ink?: string; paper?: string }) {
  const { colors } = useTheme();
  const words = ink ? { color: ink } : null;
  return (
    <View accessibilityRole="list">
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        return (
          <View key={step.title} style={styles.step} accessible accessibilityLabel={`Step ${index + 1}. ${step.title}. ${step.body ?? ""}`}>
            <View style={styles.rail}>
              <View style={[styles.number, { backgroundColor: ink ?? colors.foreground }]}>
                <Txt variant="small" weight="bold" tabular maxFontSizeMultiplier={1.2} style={{ color: paper ?? colors.background }}>
                  {index + 1}
                </Txt>
              </View>
              {last ? null : <View style={[styles.thread, { backgroundColor: ink ?? colors.line, opacity: ink ? 0.35 : 1 }]} />}
            </View>
            <View style={[styles.words, last ? null : styles.gap]}>
              <Txt weight="bold" style={words}>
                {step.title}
              </Txt>
              {step.body ? (
                <Txt variant="label" weight="regular" color="muted" style={words}>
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
  step: { flexDirection: "row", gap: 14 },
  rail: { alignItems: "center" },
  number: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  thread: { width: 3, borderRadius: 2, flexGrow: 1, marginVertical: 6 },
  words: { flex: 1, paddingTop: 2, gap: 2 },
  gap: { paddingBottom: 22 },
});
