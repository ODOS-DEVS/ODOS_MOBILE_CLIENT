import { BookingProgress } from "@/components/services/BookingProgress";
import { Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** Where things stand, what comes next, and how far along it is, in one outlined card. */
export function StatePanel({
  over,
  title,
  body,
  steps,
  stopped,
  children,
}: {
  /** The line above, such as the day of the job. */
  over?: string;
  title: string;
  body?: string;
  steps?: { labels: string[]; done: number } | null;
  stopped?: boolean;
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.panel, { borderColor: colors.line }]}>
      <View style={styles.words}>
        {over ? (
          <Txt variant="small" weight="medium" color="accentInk">
            {over}
          </Txt>
        ) : null}
        <Txt variant="heading">{title}</Txt>
        {body ? (
          <Txt variant="small" color="muted" accessibilityLiveRegion="polite">
            {body}
          </Txt>
        ) : null}
      </View>
      {steps ? <BookingProgress {...steps} stopped={stopped} /> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 14, gap: 14 },
  words: { gap: 3 },
});
