import { Press, Txt } from "@/components/ui";
import { haptic } from "@/components/ui/haptics";
import { useTheme } from "@/context/ThemeContext";
import type { HOME_TABS, HomeTab } from "@/hooks/useHomeProducts";
import React from "react";
import { StyleSheet, View } from "react-native";

/** Which products the foot of Home shows. */
export function HomeTabs({ tabs, value, onChange, inset }: { tabs: (typeof HOME_TABS)[number][]; value: HomeTab; onChange: (tab: HomeTab) => void; inset: number }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.row, { paddingHorizontal: inset, borderBottomColor: colors.line }]}>
      {tabs.map(({ key, label }) => {
        const selected = key === value;
        return (
          <Press
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
            onPress={() => {
              if (selected) return;
              haptic.tap();
              onChange(key);
            }}
            style={[styles.tab, { borderBottomColor: selected ? colors.accent : "transparent" }]}
          >
            <Txt variant="subheading" weight={selected ? "bold" : "medium"} color={selected ? "foreground" : "muted"} maxFontSizeMultiplier={1.4}>
              {label}
            </Txt>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 24, marginTop: 28, marginBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { minHeight: 44, justifyContent: "center", borderBottomWidth: 2.5 },
});
