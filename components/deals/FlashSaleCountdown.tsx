import { Icon, Txt, type TxtProps } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useCountdown } from "@/hooks/useCountdown";
import { formatCountdownLabel } from "@/utils/countdown";
import React from "react";
import { StyleSheet, View } from "react-native";

const words = (seconds: number) => (seconds > 0 ? `Ends in ${formatCountdownLabel(seconds, { compact: true })}` : "Sale ended");

/** The time left as plain text, for a row that has its own shape. */
export function TimeLeft({ endsAt, ...text }: { endsAt?: string | null } & Omit<TxtProps, "children">) {
  return (
    <Txt variant="label" tabular {...text}>
      {words(useCountdown(endsAt))}
    </Txt>
  );
}

/** The time left on a flash price, in a tag. */
export function FlashSaleCountdown({ endsAt }: { endsAt?: string | null }) {
  const { colors } = useTheme();
  const left = useCountdown(endsAt);
  const live = left > 0;
  return (
    <View style={[styles.tag, { backgroundColor: live ? colors.accentSoft : colors.surfaceMuted }]}>
      <Icon name="zap" size={13} color={live ? colors.accentInk : colors.muted} filled />
      <Txt variant="caption" weight="semibold" tabular color={live ? "accentInk" : "muted"} numberOfLines={1}>
        {words(left)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});

export default FlashSaleCountdown;
