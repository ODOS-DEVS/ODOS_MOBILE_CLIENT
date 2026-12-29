import { Icon } from "@/components/ui/Icon";
import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

function short(count: number) {
  return count >= 1000 ? `${(count / 1000).toFixed(count >= 10_000 ? 0 : 1).replace(/\.0$/, "")}K` : String(count);
}

export function Rating({ value, count, style }: { value: number; count?: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`Rated ${value.toFixed(1)} out of 5${count ? ` from ${count} ${count === 1 ? "review" : "reviews"}` : ""}`}
      style={[styles.row, style]}
    >
      <Icon name="star" size={13} color={colors.warning} filled />
      <Txt variant="small" weight="medium" tabular>
        {value.toFixed(1)}
      </Txt>
      {count === undefined ? null : (
        <Txt variant="small" color="muted" tabular>
          ({short(count)})
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
});
