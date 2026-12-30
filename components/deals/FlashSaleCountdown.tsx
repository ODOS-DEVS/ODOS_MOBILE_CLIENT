import { Icon, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useCountdown } from "@/hooks/useCountdown";
import { formatCountdownLabel, splitCountdown } from "@/utils/countdown";
import React from "react";
import { StyleSheet, View } from "react-native";

const words = (seconds: number) => (seconds > 0 ? `Ends in ${formatCountdownLabel(seconds, { compact: true })}` : "Sale ended");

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

const two = (value: number) => String(value).padStart(2, "0");

/** The time left, a small box for each part of it. */
export function FlashClock({ endsAt }: { endsAt?: string | null }) {
  const { colors } = useTheme();
  const left = useCountdown(endsAt);
  if (left <= 0) {
    return (
      <Txt variant="small" weight="semibold" color="muted">
        Sale ended
      </Txt>
    );
  }
  const { days, hours, minutes, seconds } = splitCountdown(left);
  const parts = days ? [`${days}d`, `${two(hours)}h`, `${two(minutes)}m`] : [two(hours), two(minutes), two(seconds)];
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={words(left)} style={styles.clock}>
      {parts.map((part, index) => (
        <View key={index} style={[styles.part, { backgroundColor: colors.foreground }]}>
          <Txt variant="caption" weight="bold" color="background" tabular maxFontSizeMultiplier={1.2}>
            {part}
          </Txt>
        </View>
      ))}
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
  clock: { flexDirection: "row", gap: 3 },
  part: { minWidth: 26, alignItems: "center", borderRadius: 5, paddingHorizontal: 5, paddingVertical: 3 },
});
