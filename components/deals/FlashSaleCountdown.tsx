import { Icon, Txt, type TxtProps } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useCountdown } from "@/hooks/useCountdown";
import { formatCountdownLabel, splitCountdown } from "@/utils/countdown";
import React from "react";
import { StyleSheet, View } from "react-native";

const words = (seconds: number) => (seconds > 0 ? `Ends in ${formatCountdownLabel(seconds, { compact: true })}` : "Sale ended");

/** Under this, the clock turns orange. */
const HURRY_SECONDS = 60 * 60;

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

const two = (value: number) => String(value).padStart(2, "0");

/** The sale's clock, big enough to feel. For night cloth only. */
export function FlashClock({ endsAt, size = "large" }: { endsAt?: string | null; size?: "large" | "small" }) {
  const left = useCountdown(endsAt);
  const { days, hours, minutes, seconds } = splitCountdown(left);
  const hurry = left > 0 && left < HURRY_SECONDS;
  const { fill, ink } = hurry ? cloth.dot : { fill: cloth.night.soft, ink: cloth.night.ink };
  const large = size === "large";
  if (left <= 0) {
    return (
      <Txt variant="heading" accessibilityRole="none" style={{ color: cloth.night.ink }}>
        This sale has ended
      </Txt>
    );
  }
  const parts: [string, string][] = days
    ? [[String(days), days === 1 ? "day" : "days"], [two(hours), "hours"], [two(minutes), "min"]]
    : [[two(hours), "hours"], [two(minutes), "min"], [two(seconds), "sec"]];
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={words(left)} style={styles.clock}>
      {parts.map(([value, unit]) => (
        <View key={unit} style={[styles.part, large ? styles.partLarge : null, { backgroundColor: fill }]}>
          <Txt variant={large ? "display" : "heading"} accessibilityRole="none" weight="extrabold" tabular maxFontSizeMultiplier={1.2} style={{ color: ink }}>
            {value}
          </Txt>
          <Txt variant="caption" maxFontSizeMultiplier={1.2} style={{ color: ink }}>
            {unit}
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
  clock: { flexDirection: "row", gap: 8 },
  part: { minWidth: 58, alignItems: "center", borderRadius: radius.md, borderCurve: "continuous", paddingHorizontal: 8, paddingVertical: 7 },
  partLarge: { flex: 1, maxWidth: 130, borderRadius: radius.lg, paddingVertical: 14 },
});

export default FlashSaleCountdown;
