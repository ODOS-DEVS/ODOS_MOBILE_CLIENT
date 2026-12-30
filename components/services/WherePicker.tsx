import { haptic, Icon, Press, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceLocationMode } from "@/types/service";
import { placeLabel } from "@/utils/serviceBookings";
import React from "react";
import { StyleSheet, View } from "react-native";

const MARK: Record<ServiceLocationMode, IconName> = { customer: "house", provider: "store", remote: "laptop", agreed: "handshake" };

/** Only the ways this provider works. One way needs no question, so it is chosen already. */
export function WherePicker({ modes, value, onChange }: { modes: ServiceLocationMode[]; value: ServiceLocationMode | null; onChange: (mode: ServiceLocationMode) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Where" style={styles.grid}>
      {modes.map((mode) => {
        const picked = mode === value;
        return (
          <Press
            key={mode}
            sink={0.95}
            onPress={() => {
              haptic.tap();
              onChange(mode);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: picked }}
            accessibilityLabel={placeLabel(mode) ?? mode}
            style={[styles.tile, { backgroundColor: picked ? colors.foreground : colors.surfaceMuted }]}
          >
            <Icon name={MARK[mode]} size={26} strokeWidth={2.1} color={picked ? colors.background : colors.foreground} />
            <Txt weight="bold" color={picked ? "background" : "foreground"}>
              {placeLabel(mode) ?? mode}
            </Txt>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { flexGrow: 1, flexBasis: "45%", minHeight: 112, justifyContent: "space-between", gap: 14, borderRadius: radius.lg, borderCurve: "continuous", padding: 18 },
});
