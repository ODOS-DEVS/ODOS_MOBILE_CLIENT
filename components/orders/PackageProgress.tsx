import { duration, ease, Icon, Txt, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { onShortDay } from "@/utils/orderDates";
import { PROGRESS_STEPS, progressIndex, STATUS_LABEL, type FulfilmentStatus } from "@/utils/orderView";
import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, useWindowDimensions, View } from "react-native";

/** The bar between two steps. It fills when the step after it is recorded while the page is open. */
function Link({ filled, upright }: { filled: boolean; upright: boolean }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [fill] = useState(() => new Animated.Value(filled ? 1 : 0));
  useEffect(() => {
    Animated.timing(fill, {
      toValue: filled ? 1 : 0,
      duration: reduced ? 0 : duration.travel * 2,
      easing: ease.move,
      useNativeDriver: false,
    }).start();
  }, [fill, filled, reduced]);
  const size = fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });
  return (
    <View style={[upright ? styles.uprightLink : styles.link, { backgroundColor: colors.line }]}>
      <Animated.View style={[{ backgroundColor: colors.success }, upright ? { width: 2, height: size } : { height: 2, width: size }]} />
    </View>
  );
}

/**
 * How far one package has got, ticked only from what was recorded. A stage can be skipped (a
 * package can be sent without ever being marked as confirmed), and a skipped one stays hollow
 * instead of claiming something nobody wrote down.
 */
export function PackageProgress({ status, evidence }: { status: FulfilmentStatus; evidence: (string | null)[] }) {
  const { colors } = useTheme();
  const { fontScale, width } = useWindowDimensions();
  // Four columns on a narrow phone, or with large text, would break words in half, so they stack instead.
  const upright = width / fontScale < 375;
  const reached = status === "delayed" ? -1 : progressIndex(status);
  const last = evidence.reduce((found, at, index) => (at ? index : found), -1);

  return (
    <View accessibilityLabel="Package progress" style={upright ? styles.stack : styles.across}>
      {PROGRESS_STEPS.map((step, index) => {
        const at = evidence[index];
        const skipped = !at && index < last;
        const current = !at && !skipped && index === reached;
        const note = at ? onShortDay(at) : skipped ? "Not recorded" : null;
        const label = STATUS_LABEL[step];
        const dot = (
          <View
            style={[
              styles.dot,
              { borderColor: at ? colors.success : current ? colors.accent : colors.line, backgroundColor: at ? colors.success : colors.surface },
            ]}
          >
            {at ? <Icon name="check" size={14} color={colors.background} strokeWidth={3} /> : null}
          </View>
        );
        const link = index < PROGRESS_STEPS.length - 1 ? <Link upright={upright} filled={Boolean(evidence[index + 1] || (at && index < last))} /> : null;
        return (
          <View
            key={step}
            accessible
            accessibilityLabel={`${label}, ${at ? `done ${note}` : current ? "now" : skipped ? "not recorded" : "not yet"}`}
            style={upright ? styles.uprightStep : styles.step}
          >
            <View style={upright ? styles.uprightRail : styles.rail}>
              {dot}
              {link}
            </View>
            <View style={upright ? styles.uprightWords : styles.words}>
              <Txt variant="caption" weight={at || current ? "medium" : "regular"} color={at || current ? "foreground" : "muted"}>
                {label}
              </Txt>
              {note ? (
                <Txt variant="caption" color="muted" tabular>
                  {note}
                </Txt>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  across: { flexDirection: "row" },
  stack: {},
  step: { flex: 1, minWidth: 0, gap: 8 },
  rail: { flexDirection: "row", alignItems: "center" },
  link: { flex: 1, height: 2 },
  words: { paddingRight: 6 },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  uprightStep: { flexDirection: "row", gap: 12 },
  uprightRail: { alignItems: "center" },
  uprightLink: { width: 2, flexGrow: 1, minHeight: 16 },
  uprightWords: { flex: 1, paddingBottom: 14 },
});
