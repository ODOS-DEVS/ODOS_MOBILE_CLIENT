import { haptic, Icon, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { isPale, swatchColor } from "@/utils/swatch";
import React from "react";
import { StyleSheet, View } from "react-native";

type OptionProps = { options: string[]; value: string | null; onChange: (next: string) => void; missing?: boolean };

/** One choice. The chosen one is outlined in orange. */
function Tile({ label, selected, swatch, onPress }: { label: string; selected: boolean; swatch?: string | null; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Press
      sink={0.93}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[styles.tile, swatch ? styles.withSwatch : null, selected ? { borderColor: colors.accent, backgroundColor: colors.accentSoft } : { borderColor: colors.line }]}
    >
      {swatch ? (
        <View style={[styles.swatch, { backgroundColor: swatch, borderColor: colors.line }]}>
          {selected ? <Icon name="check" size={14} color={isPale(swatch) ? colors.alwaysDark : colors.onImage} /> : null}
        </View>
      ) : null}
      <Txt variant="label" weight={selected ? "bold" : "medium"} maxFontSizeMultiplier={1.5}>
        {label}
      </Txt>
    </Press>
  );
}

function Options({ name, options, value, onChange, missing, swatches = false }: OptionProps & { name: string; swatches?: boolean }) {
  return (
    <View style={styles.group}>
      <Txt variant="label" weight="bold" color={missing ? "danger" : "foreground"} accessibilityLiveRegion={missing ? "assertive" : "none"}>
        {missing || !value ? `Choose a ${name.toLowerCase()}` : `${name}: ${value}`}
      </Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel={name} style={styles.row}>
        {options.map((option) => (
          <Tile key={option} label={option} swatch={swatches ? swatchColor(option) : null} selected={value === option} onPress={() => onChange(option)} />
        ))}
      </View>
    </View>
  );
}

export const ColourOptions = (props: OptionProps) => <Options name="Colour" swatches {...props} />;

export const SizeOptions = (props: OptionProps) => <Options name="Size" {...props} />;

const styles = StyleSheet.create({
  group: { gap: 10 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { minWidth: 48, minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1.5, borderRadius: radius.md, borderCurve: "continuous", paddingHorizontal: 14, paddingVertical: 6 },
  withSwatch: { paddingLeft: 8 },
  swatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, alignItems: "center", justifyContent: "center" },
});
