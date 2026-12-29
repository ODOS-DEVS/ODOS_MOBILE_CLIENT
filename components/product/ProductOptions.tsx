import { Chip, haptic, Icon, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { isPale, swatchColor } from "@/utils/swatch";
import React from "react";
import { StyleSheet, View } from "react-native";

type OptionProps = { options: string[]; value: string | null; onChange: (next: string) => void; missing?: boolean };

function Heading({ name, value, missing }: { name: string; value: string | null; missing?: boolean }) {
  return (
    <Txt variant="label" weight="semibold" color={missing ? "danger" : "foreground"}>
      {missing ? `Select a ${name.toLowerCase()}` : name}
      {value ? (
        <Txt variant="label" weight="regular" color="muted">
          {"  "}
          {value}
        </Txt>
      ) : null}
    </Txt>
  );
}

/** Colours as circles where the name is a known colour, and as words where it isn't. */
export function ColourOptions({ options, value, onChange, missing }: OptionProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.group}>
      <Heading name="Colour" value={value} missing={missing} />
      <View accessibilityRole="radiogroup" accessibilityLabel="Colour" style={styles.row}>
        {options.map((option) => {
          const hex = swatchColor(option);
          const selected = value === option;
          if (!hex) return <Chip key={option} label={option} selected={selected} onPress={() => onChange(option)} />;
          return (
            <Press
              key={option}
              sink={0.92}
              accessibilityRole="radio"
              accessibilityLabel={option}
              accessibilityState={{ checked: selected }}
              onPress={() => {
                haptic.tap();
                onChange(option);
              }}
              style={[styles.ring, { borderColor: selected ? colors.foreground : "transparent" }]}
            >
              <View style={[styles.swatch, { backgroundColor: hex, borderColor: colors.line }]}>
                {selected ? <Icon name="check" size={18} color={isPale(hex) ? colors.alwaysDark : colors.onImage} /> : null}
              </View>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

export function SizeOptions({ options, value, onChange, missing }: OptionProps) {
  return (
    <View style={styles.group}>
      <Heading name="Size" value={value} missing={missing} />
      <View accessibilityRole="radiogroup" accessibilityLabel="Size" style={styles.row}>
        {options.map((option) => (
          <Chip key={option} label={option} selected={value === option} onPress={() => onChange(option)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  ring: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  swatch: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: "center", justifyContent: "center" },
});
