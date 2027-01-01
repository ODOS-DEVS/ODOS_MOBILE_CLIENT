import { haptic, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One answer out of a few, each on its own line so a long one is never cut. */
export function ChoiceList<T extends string>({
  label,
  options,
  value,
  onChange,
  errorMessage,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  errorMessage?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Txt variant="label">{label}</Txt>
      {/* Above the answers: below a long list nobody would see it. */}
      {errorMessage ? (
        <Txt variant="small" color="danger" accessibilityRole="alert">
          {errorMessage}
        </Txt>
      ) : null}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.list, { borderColor: errorMessage ? colors.danger : colors.line }]}>
        {options.map((option, index) => {
          const chosen = option.value === value;
          return (
            <Press
              key={option.value}
              sink={0.99}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              accessibilityLabel={option.label}
              onPress={() => {
                haptic.tap();
                onChange(option.value);
              }}
              style={[styles.option, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}
            >
              <View style={[styles.ring, { borderColor: chosen ? colors.foreground : colors.muted }]}>
                {chosen ? <View style={[styles.mark, { backgroundColor: colors.foreground }]} /> : null}
              </View>
              <Txt style={styles.words} weight={chosen ? "medium" : "regular"}>
                {option.label}
              </Txt>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  list: { borderWidth: 1, borderRadius: radius.lg, overflow: "hidden" },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48, paddingHorizontal: 14, paddingVertical: 10 },
  ring: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  mark: { width: 10, height: 10, borderRadius: 5 },
  words: { flex: 1 },
});
