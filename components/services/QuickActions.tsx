import { haptic, Icon, Press, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import * as Linking from "expo-linking";
import React from "react";
import { StyleSheet, View } from "react-native";

export type QuickAction = { icon: IconName; label: string; hint?: string; onPress: () => void };

/** Opens the phone's map on an address. */
export const openDirections = (address: string) => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`);

/** The two to four things people come back to a page for, each one tap. */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  const { colors } = useTheme();
  if (!actions.length) return null;
  return (
    <View style={styles.row}>
      {actions.map((action) => (
        <Press
          key={action.label}
          sink={0.94}
          onPress={() => {
            haptic.tap();
            action.onPress();
          }}
          accessibilityLabel={action.label}
          accessibilityHint={action.hint}
          style={[styles.tile, { backgroundColor: colors.surfaceMuted }]}
        >
          <Icon name={action.icon} size={22} strokeWidth={2.2} color={colors.foreground} />
          <Txt variant="small" weight="semibold" align="center" numberOfLines={2} maxFontSizeMultiplier={1.3}>
            {action.label}
          </Txt>
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, minHeight: 82, alignItems: "center", justifyContent: "center", gap: 7, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 6, paddingVertical: 12 },
});
