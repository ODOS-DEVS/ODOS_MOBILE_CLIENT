import { Txt } from "@/components/ui";
import { duration, ease, useAnimatedValue, useReducedMotion } from "@/components/ui/motion";
import { useTheme } from "@/context/ThemeContext";
import type { Booking, BookingHold } from "@/types/service";
import React, { useEffect } from "react";
import { Animated, StyleSheet, View } from "react-native";

/** How far a job has come, in the steps both sides know. Null once it is off the path. */
export function bookingSteps(booking: Booking, hold: BookingHold | null | undefined): { labels: string[]; done: number } | null {
  if (["cancelled", "declined", "expired"].includes(booking.status)) return null;
  const paid = booking.paymentTiming !== "free";
  const labels = paid ? ["Accepted", "Paid", "Done", "Released"] : ["Accepted", "Started", "Done"];
  const finished = booking.status === "completed" || Boolean(hold?.workCompletedAt);
  let done = 0;
  if (booking.status !== "pending_provider") done = 1;
  if (paid ? ["confirmed", "in_progress", "completed", "disputed"].includes(booking.status) : ["in_progress", "completed"].includes(booking.status)) done = 2;
  if (finished) done = 3;
  if (paid && hold?.releasedAt) done = 4;
  return { labels, done };
}

export function BookingProgress({ labels, done, stopped = false }: { labels: string[]; done: number; stopped?: boolean }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const fill = useAnimatedValue(0);
  useEffect(() => {
    if (reduced) fill.setValue(done);
    else Animated.timing(fill, { toValue: done, duration: duration.sheet * 2, easing: ease.move, useNativeDriver: false }).start();
  }, [done, fill, reduced]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={done >= labels.length ? `${labels[labels.length - 1]}. All done.` : `${done ? `${labels[done - 1]}. ` : ""}Next, ${labels[done].toLowerCase()}.`}
      style={styles.row}
    >
      {labels.map((label, index) => {
        const reached = index < done;
        return (
          <View key={label} style={styles.step}>
            <View style={[styles.track, { backgroundColor: colors.line }]}>
              <Animated.View
                style={[
                  styles.fill,
                  {
                    backgroundColor: stopped ? colors.danger : colors.success,
                    width: fill.interpolate({ inputRange: [index, index + 1], outputRange: ["0%", "100%"], extrapolate: "clamp" }),
                  },
                ]}
              />
            </View>
            <Txt variant="caption" weight={reached ? "semibold" : "regular"} color={reached ? "foreground" : "muted"} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {label}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 6 },
  step: { flex: 1, gap: 7 },
  track: { height: 5, borderRadius: 3, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
});
