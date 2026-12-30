import { Icon, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { Image, StyleSheet, View } from "react-native";

const NETWORK = {
  MTN: require("@/assets/images/payment/mtn-official.png"),
  Telecel: require("@/assets/images/payment/telecel-icon.png"),
  AT: require("@/assets/images/payment/at-official.png"),
} as const;

const ICON: Record<string, IconName> = { wallet: "wallet", momo: "smartphone", card: "credit-card" };

/** The network's own mark where there is one, on white because the marks are dark, else what kind of payment it is. */
export function PayLogo({ kind, network }: { kind: string; network?: string | null }) {
  const { colors } = useTheme();
  const mark = network && network in NETWORK ? NETWORK[network as keyof typeof NETWORK] : null;
  return (
    <View style={[styles.box, { backgroundColor: mark ? colors.onImage : colors.surfaceMuted }]} importantForAccessibility="no-hide-descendants">
      {mark ? <Image source={mark} resizeMode="contain" style={styles.mark} /> : <Icon name={ICON[kind] ?? "credit-card"} size={20} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  mark: { width: 32, height: 32 },
});
