import { duration, formatPrice, haptic, Icon, Press, Txt, useReducedMotion } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { VoucherWalletItem } from "@/hooks/useVouchers";
import { onShortDay } from "@/utils/orderDates";
import React from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

const NOTCH = 22;

/** A paper ticket. Using it tears the stub off and hands it over. */
export function VoucherTicket({ voucher, index, onUse, onCopy }: { voucher: VoucherWalletItem; index: number; onUse: () => void; onCopy: () => void }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const active = voucher.status === "active";
  const bright = clothFor(voucher.id, index);
  const fill = active ? bright.fill : colors.surfaceMuted;
  const ink = active ? bright.ink : colors.muted;
  const from = voucher.storeName ?? voucher.issuerName;
  // The wallet also calls a voucher its shop has paused "expired"; only a past date is.
  const past = Boolean(voucher.expiresAt && new Date(voucher.expiresAt) < new Date());
  const until = voucher.status === "used" ? "Used" : past ? `Ended ${onShortDay(voucher.expiresAt)}` : !active ? "Not available now" : voucher.expiresAt ? `Until ${onShortDay(voucher.expiresAt)}` : "No end date";

  const torn = useSharedValue(0);
  const stub = useAnimatedStyle(() => ({
    opacity: 1 - torn.value * 0.9,
    transform: [{ translateY: torn.value * 46 }, { rotate: `${torn.value * 7}deg` }],
  }));
  // Whole again, for whoever comes back to it.
  const used = () => {
    onUse();
    torn.set(withTiming(0, { duration: duration.change }));
  };
  const tear = () => {
    haptic.success();
    if (reduced) onUse();
    else torn.set(withTiming(1, { duration: 340, easing: Easing.in(Easing.quad) }, (ended) => ended && runOnJS(used)()));
  };

  return (
    <View>
      <View style={[styles.body, { backgroundColor: fill }]}>
        <Txt variant="title" accessibilityRole="none" style={{ color: ink }}>
          {voucher.rewardText.replace(/\bOFF\b/, "off")}
        </Txt>
        <Txt weight="medium" style={{ color: ink }}>
          {voucher.title}
        </Txt>
        <Txt variant="small" style={{ color: ink }}>
          {from ? `From ${from}. ` : ""}
          {voucher.minSubtotal > 0 ? `Spend ${formatPrice(voucher.minSubtotal)} or more. ` : ""}
          {until}
        </Txt>
      </View>
      {active ? (
        <>
          <View style={[styles.seam, { backgroundColor: fill }]}>
            <View style={[styles.notch, styles.left, { backgroundColor: colors.background }]} />
            <View style={[styles.dashes, { borderColor: ink }]} />
            <View style={[styles.notch, styles.right, { backgroundColor: colors.background }]} />
          </View>
          <Animated.View style={[styles.stub, { backgroundColor: fill }, stub]}>
            <Press onPress={onCopy} accessibilityLabel={`Copy code ${voucher.code}`} style={styles.code}>
              <Txt weight="bold" tabular numberOfLines={1} style={[styles.shrink, { color: ink }]}>
                {voucher.code}
              </Txt>
              <Icon name="copy" size={16} color={ink} />
            </Press>
            <Press onPress={tear} accessibilityLabel={`Use ${voucher.title}`} style={[styles.use, { backgroundColor: ink }]}>
              <Txt variant="label" weight="bold" style={{ color: fill }}>
                Use it
              </Txt>
            </Press>
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 4, borderRadius: radius.lg, borderCurve: "continuous", borderBottomLeftRadius: 6, borderBottomRightRadius: 6, padding: 20, paddingBottom: 12 },
  seam: { height: NOTCH, justifyContent: "center", marginVertical: -1, overflow: "hidden" },
  notch: { position: "absolute", width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2 },
  left: { left: -NOTCH / 2 },
  right: { right: -NOTCH / 2 },
  dashes: { marginHorizontal: 20, height: 0, borderTopWidth: 2, borderStyle: "dashed", opacity: 0.45 },
  stub: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16, transformOrigin: "left top" },
  code: { flexShrink: 1, flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48 },
  shrink: { flexShrink: 1 },
  use: { minHeight: 48, justifyContent: "center", borderRadius: 18, borderCurve: "continuous", paddingHorizontal: 22 },
});
