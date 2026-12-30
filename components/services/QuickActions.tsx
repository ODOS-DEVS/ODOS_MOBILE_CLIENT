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
    <View style={[styles.row, { borderColor: colors.line }]}>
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
          style={styles.tile}
        >
          <Icon name={action.icon} size={20} color={colors.foreground} />
          <Txt variant="caption" align="center" numberOfLines={2} maxFontSizeMultiplier={1.3}>
            {action.label}
          </Txt>
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", paddingVertical: 6 },
  tile: { flex: 1, minHeight: 60, alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 4, paddingVertical: 6 },
});
