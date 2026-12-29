import { formatMoney, Icon, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useLoyalty } from "@/hooks/useLoyalty";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

/** What there is to spend: the wallet, and the points beside it. */
export function AccountMoney() {
  const { colors } = useTheme();
  const { fontScale, width } = useWindowDimensions();
  const { customerWallet } = useProfile();
  const { account } = useLoyalty();
  const stacked = fontScale > 1.2 || width < 350;
  const balance = customerWallet ? formatMoney(customerWallet.available_balance) : "";
  const points = account ? account.total_points.toLocaleString("en-GH") : "";

  return (
    <View style={[styles.panel, { backgroundColor: colors.panel }, stacked ? null : styles.beside]}>
      <Half
        label="Wallet"
        value={balance || "Open"}
        note={customerWallet ? "Ready to spend" : "Your balance"}
        href="/(root)/screens/profileScreens/Account/Wallet"
        stacked={stacked}
      />
      <View style={[stacked ? styles.across : styles.down, { backgroundColor: colors.panelRaised }]} />
      <Half
        label="Rewards"
        value={points ? `${points} points` : "Open"}
        note={account ? `Worth ${formatMoney(account.points_value_ghs)}` : "Your points"}
        href="/(root)/screens/loyalty"
        stacked={stacked}
      />
    </View>
  );
}

function Half({ label, value, note, href, stacked }: { label: string; value: string; note: string; href: string; stacked: boolean }) {
  const { colors } = useTheme();
  return (
    <Press onPress={() => router.push(href as Href)} sink={0.98} accessibilityLabel={`${label}, ${value}, ${note}`} style={[styles.half, stacked ? null : styles.even]}>
      <View style={styles.top}>
        <Txt variant="label" style={{ color: colors.onPanelMuted }}>
          {label}
        </Txt>
        <Icon name="chevron-right" size={16} color={colors.onPanelMuted} />
      </View>
      <Txt variant="heading" tabular numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.onPanel }}>
        {value}
      </Txt>
      <Txt variant="small" style={{ color: colors.onPanelMuted }}>
        {note}
      </Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.lg, overflow: "hidden" },
  beside: { flexDirection: "row" },
  half: { padding: 16, gap: 4, minWidth: 0 },
  even: { flexGrow: 1, flexBasis: 0 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  down: { width: 1 },
  across: { height: 1 },
});
