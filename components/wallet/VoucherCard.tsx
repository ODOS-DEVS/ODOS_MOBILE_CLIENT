import { Button, Card, formatPrice, Icon, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { VoucherWalletItem } from "@/hooks/useVouchers";
import { onShortDay } from "@/utils/orderDates";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One saved voucher: what it gives, its terms, and its code while it can still be used. */
export function VoucherCard({ voucher, onUse, onCopy }: { voucher: VoucherWalletItem; onUse: () => void; onCopy: () => void }) {
  const { colors } = useTheme();
  const active = voucher.status === "active";
  const from = voucher.storeName ?? voucher.issuerName;
  // The wallet also calls a voucher its shop has paused "expired"; only a past date is.
  const past = Boolean(voucher.expiresAt && new Date(voucher.expiresAt) < new Date());
  const until = voucher.status === "used" ? "Used" : past ? `Ended ${onShortDay(voucher.expiresAt)}` : !active ? "Not available now" : voucher.expiresAt ? `Until ${onShortDay(voucher.expiresAt)}` : "No end date";
  return (
    <Card outline style={styles.card}>
      <View style={styles.words}>
        <Txt variant="heading" accessibilityRole="none" color={active ? "foreground" : "muted"}>
          {voucher.rewardText.replace(/\bOFF\b/, "off")}
        </Txt>
        <Txt variant="label" color={active ? "foreground" : "muted"}>
          {voucher.title}
        </Txt>
        <Txt variant="small" color="muted">
          {from ? `From ${from}. ` : ""}
          {voucher.minSubtotal > 0 ? `Spend ${formatPrice(voucher.minSubtotal)} or more. ` : ""}
          {voucher.chosenProductsOnly ? "On chosen products. " : ""}
          {voucher.maxDiscount ? `Up to ${formatPrice(voucher.maxDiscount)} off. ` : ""}
          {until}
        </Txt>
      </View>
      {active ? (
        <View style={styles.foot}>
          <Press onPress={onCopy} accessibilityLabel={`Copy code ${voucher.code}`} style={[styles.code, { borderColor: colors.line }]}>
            <Txt variant="label" weight="bold" tabular numberOfLines={1} style={styles.shrink}>
              {voucher.code}
            </Txt>
            <Icon name="copy" size={15} color={colors.muted} />
          </Press>
          <Button size="sm" label="Use" accessibilityLabel={`Use ${voucher.title}`} onPress={onUse} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  words: { gap: 2 },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  code: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, borderWidth: 1, borderStyle: "dashed", borderRadius: radius.md, paddingHorizontal: 12 },
  shrink: { flexShrink: 1 },
});
