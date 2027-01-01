import { Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { Booking, BookingHold } from "@/types/service";
import React from "react";
import { StyleSheet, View } from "react-native";

/** How far a job has come, in the steps both sides know. Null once it is off the path. */
export function bookingSteps(booking: Booking, hold: BookingHold | null | undefined): { labels: string[]; done: number } | null {
  if (["cancelled", "declined", "expired"].includes(booking.status)) return null;
  const paid = booking.paymentTiming !== "free";
  const labels = paid ? ["Accepted", "Paid", "Done", "Released"] : ["Accepted", "Started", "Done"];
  const finished = booking.status === "completed" || (booking.status === "disputed" && Boolean(hold?.workCompletedAt));
  let done = 0;
  if (booking.status !== "pending_provider") done = 1;
  if (paid ? ["confirmed", "in_progress", "completed", "disputed"].includes(booking.status) : ["in_progress", "completed"].includes(booking.status)) done = 2;
  if (finished) done = 3;
  if (paid && hold?.releasedAt) done = 4;
  return { labels, done };
}

/** One slim piece per step, filled as each is done. */
export function BookingProgress({ labels, done, stopped = false }: { labels: string[]; done: number; stopped?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={done >= labels.length ? `${labels[labels.length - 1]}. All done.` : `${done ? `${labels[done - 1]}. ` : ""}Next, ${labels[done].toLowerCase()}.`}
      style={styles.steps}
    >
      {labels.map((label, index) => (
        <View key={label} style={styles.step}>
          <View style={[styles.line, { backgroundColor: index >= done ? colors.line : stopped ? colors.muted : colors.accent }]} />
          <Txt variant="caption" weight={index < done ? "medium" : "regular"} color={index < done ? "foreground" : "muted"} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {label}
          </Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: "row", gap: 4 },
  step: { flex: 1, gap: 5 },
  line: { height: 4, borderRadius: 2 },
});
