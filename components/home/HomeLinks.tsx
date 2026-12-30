import { Icon, Press, Txt, type IconName } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const LINKS: { label: string; icon: IconName; to: Href }[] = [
  { label: "Deals", icon: "badge-percent", to: "/(root)/screens/deals" },
  { label: "Shops", icon: "store", to: "/(root)/screens/stores/stores" },
  { label: "Services", icon: "calendar-days", to: "/(root)/screens/services" as Href },
  { label: "Markets", icon: "map-pin", to: "/(root)/screens/market" },
  { label: "Orders", icon: "package", to: "/(root)/screens/profileScreens/orders" as Href },
];

/** The five places people go most, always in the same spot. */
export function HomeLinks({ inset }: { inset: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { paddingHorizontal: inset }]}>
      {LINKS.map(({ label, icon, to }) => (
        <Press key={label} accessibilityRole="link" accessibilityLabel={label} sink={0.93} onPress={() => router.push(to)} style={styles.link}>
          <View style={[styles.square, { backgroundColor: colors.accentSoft }]}>
            <Icon name={icon} size={22} color={colors.accentInk} />
          </View>
          <Txt variant="caption" numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {label}
          </Txt>
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", paddingTop: 6 },
  link: { alignItems: "center", gap: 6, minWidth: 56 },
  square: { width: 48, height: 48, borderRadius: 14, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
});
