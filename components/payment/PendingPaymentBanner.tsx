import { Icon, IconButton, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { forgetPendingPayment, usePendingPayment } from "@/utils/pendingPayment";
import { PENDING_PAYMENT_WORDS } from "@/utils/pendingPaymentRecord";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** The way back to a payment that was started and never settled. */
export function PendingPaymentBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const { user } = useAuth();
  const pending = usePendingPayment();
  if (!pending || !user) return null;
  return (
    <View style={[styles.bar, { backgroundColor: colors.warningSoft }, style]}>
      <Press
        accessibilityRole="button"
        accessibilityLabel={`${PENDING_PAYMENT_WORDS[pending.kind]} Check it`}
        onPress={() => router.push({ pathname: "/payments/return", params: { reference: pending.reference, kind: pending.kind } })}
        style={styles.main}
      >
        <Icon name="clock" size={18} color={colors.warning} />
        <Txt variant="label" weight="regular" style={styles.words}>
          {PENDING_PAYMENT_WORDS[pending.kind]}{" "}
          <Txt variant="label" weight="semibold" style={styles.link}>
            Check{"\u00a0"}it
          </Txt>
        </Txt>
      </Press>
      <IconButton icon="x" label="Stop reminding me about this payment" onPress={() => forgetPendingPayment()} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", borderRadius: radius.md, paddingLeft: 14, paddingRight: 2 },
  main: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  words: { flex: 1 },
  link: { textDecorationLine: "underline" },
});
