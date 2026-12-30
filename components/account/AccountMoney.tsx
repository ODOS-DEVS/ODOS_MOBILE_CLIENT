import { formatMoney, Icon, Press, Txt, type IconName } from "@/components/ui";
import { levelOf } from "@/components/wallet/WalletPocket";
import { radius } from "@/constants/theme";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useLoyalty } from "@/hooks/useLoyalty";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

function Half({ icon, label, value, href }: { icon: IconName; label: string; value: string; href: string }) {
  const { colors } = useTheme();
  return (
    <Press onPress={() => router.push(href as Href)} sink={0.98} accessibilityLabel={`${label}, ${value}`} style={styles.half}>
      <View style={styles.label}>
        <Icon name={icon} size={15} color={colors.accentInk} />
        <Txt variant="small" color="muted" numberOfLines={1}>
          {label}
        </Txt>
      </View>
      <Txt variant="heading" accessibilityRole="none" tabular numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4}>
        {value}
      </Txt>
    </Press>
  );
}

/** The wallet's balance and the points earned, side by side. */
export function AccountMoney() {
  const { colors } = useTheme();
  const { customerWallet } = useProfile();
  const { account } = useLoyalty();
  return (
    <View style={[styles.row, { borderColor: colors.line }]}>
      <Half
        icon="wallet"
        label="Wallet"
        value={customerWallet ? formatMoney(customerWallet.available_balance) : "Open"}
        href="/(root)/screens/profileScreens/Account/Wallet"
      />
      <View style={[styles.rule, { backgroundColor: colors.line }]} />
      <Half
        icon="award"
        label={account ? `${levelOf(account.tier_level).name} rewards` : "Rewards"}
        value={account ? `${account.total_points.toLocaleString("en-GH")} points` : "Open"}
        href="/(root)/screens/loyalty"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous" },
  half: { flex: 1, minWidth: 0, gap: 2, paddingHorizontal: 14, paddingVertical: 12 },
  label: { flexDirection: "row", alignItems: "center", gap: 6 },
  rule: { width: 1, marginVertical: 12 },
});
