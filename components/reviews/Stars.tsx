import { haptic, Icon, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

const FIVE = [1, 2, 3, 4, 5];
const FEELING = ["Tap a star", "Poor", "Not great", "Okay", "Good", "Excellent"];

export function Stars({ value, size = 15 }: { value: number; size?: number }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${value} out of 5 stars`} style={styles.row}>
      {FIVE.map((star) => {
        const on = star <= Math.round(value);
        return <Icon key={star} name="star" size={size} color={on ? colors.accent : colors.line} filled={on} />;
      })}
    </View>
  );
}

export function StarPicker({ value, onChange, missing = false }: { value: number; onChange: (next: number) => void; /** Asked for and not given yet. */ missing?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.picker}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Your rating" style={styles.targets}>
        {FIVE.map((star) => (
          <Press
            key={star}
            sink={0.85}
            accessibilityRole="radio"
            accessibilityState={{ checked: star === value }}
            accessibilityLabel={`${star} ${star === 1 ? "star" : "stars"}`}
            onPress={() => {
              haptic.tap();
              onChange(star);
            }}
            style={styles.target}
          >
            <Icon name="star" size={34} color={star <= value ? colors.warning : colors.muted} filled={star <= value} />
          </Press>
        ))}
      </View>
      <Txt variant="label" color={missing && !value ? "danger" : "muted"} accessibilityLiveRegion="polite">
        {missing && !value ? "Tap a star first" : FEELING[Math.round(value)] ?? FEELING[0]}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 2 },
  picker: { alignItems: "center", gap: 4 },
  targets: { flexDirection: "row" },
  target: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
});
