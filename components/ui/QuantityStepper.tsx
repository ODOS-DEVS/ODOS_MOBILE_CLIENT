import { haptic } from "@/components/ui/haptics";
import { Icon } from "@/components/ui/Icon";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 20,
  label = "Quantity",
  size = "md",
  disabled = false,
  style,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  label?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const side = size === "sm" ? 36 : 44;
  const step = (by: number) => {
    haptic.tap();
    onChange(value + by);
  };
  const button = (by: 1 | -1, off: boolean) => (
    <Press
      disabled={off || disabled}
      onPress={() => step(by)}
      sink={0.9}
      hitSlop={(48 - side) / 2}
      accessibilityLabel={`${by > 0 ? "Increase" : "Decrease"} ${label.toLowerCase()}`}
      style={[styles.button, { width: side, height: side }]}
    >
      <Icon name={by > 0 ? "plus" : "minus"} size={16} />
    </Press>
  );

  return (
    <View style={[styles.box, { borderColor: colors.line, backgroundColor: colors.surface }, style]}>
      {button(-1, value <= min)}
      <Txt
        variant="label"
        align="center"
        tabular
        accessibilityLabel={`${label}, ${value}`}
        accessibilityLiveRegion="polite"
        maxFontSizeMultiplier={1.4}
        style={{ minWidth: size === "sm" ? 24 : 30 }}
      >
        {value}
      </Txt>
      {button(1, value >= max)}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", borderWidth: 1, borderRadius: radius.md },
  button: { alignItems: "center", justifyContent: "center" },
});
