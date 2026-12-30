import { haptic, Icon, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { isPale, swatchColor } from "@/utils/swatch";
import React from "react";
import { StyleSheet, View } from "react-native";

type OptionProps = { options: string[]; value: string | null; onChange: (next: string) => void; missing?: boolean };

/** Big enough to hit without looking. The chosen one turns to ink. */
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
      style={[styles.tile, swatch ? styles.withSwatch : null, { backgroundColor: selected ? colors.foreground : colors.surfaceMuted }]}
    >
      {swatch ? (
        <View style={[styles.swatch, { backgroundColor: swatch }]}>
          {selected ? <Icon name="check" size={18} color={isPale(swatch) ? colors.alwaysDark : colors.onImage} /> : null}
        </View>
      ) : null}
      <Txt weight="bold" color={selected ? "background" : "foreground"} maxFontSizeMultiplier={1.5}>
        {label}
      </Txt>
    </Press>
  );
}

function Options({ name, options, value, onChange, missing, swatches = false }: OptionProps & { name: string; swatches?: boolean }) {
  return (
    <View style={styles.group}>
      <Txt variant="subheading" color={missing ? "danger" : "foreground"} accessibilityLiveRegion={missing ? "assertive" : "none"}>
        {missing || !value ? `Choose a ${name.toLowerCase()}` : name}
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
  group: { gap: 12 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { minWidth: 62, minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, borderRadius: radius.md, borderCurve: "continuous", paddingHorizontal: 18, paddingVertical: 10 },
  withSwatch: { paddingLeft: 10 },
  swatch: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
});
