import { Txt } from "@/components/ui";
import { spring, useReducedMotion } from "@/components/ui/motion";
import { cloth } from "@/constants/theme";
import type { Booking, BookingHold } from "@/types/service";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";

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

const DOT = 20;
const LINE = 6;

/** The dot, travelling the road of a job. It stands at the last step that is behind it. */
export function BookingProgress({ labels, done, stopped = false, ink, track }: { labels: string[]; done: number; stopped?: boolean; ink: string; track: string }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  // Each step has an equal share of the road, and its stop is at the end of it.
  const to = done / labels.length;
  const at = useSharedValue(reduced ? to : 0);
  useEffect(() => {
    at.set(reduced ? to : withDelay(260, withSpring(to, spring.settle)));
  }, [at, reduced, to]);
  const road = useAnimatedStyle(() => ({ width: DOT + at.value * (width - DOT) }));
  const dot = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * (width - DOT) }] }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={done >= labels.length ? `${labels[labels.length - 1]}. All done.` : `${done ? `${labels[done - 1]}. ` : ""}Next, ${labels[done].toLowerCase()}.`}
      style={styles.wrap}
    >
      <View style={styles.road} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <View style={[styles.line, styles.whole, { backgroundColor: track }]} />
        {width ? (
          <>
            <Animated.View style={[styles.line, { backgroundColor: ink }, road]} />
            <Animated.View style={[styles.dot, { borderColor: ink, backgroundColor: stopped ? ink : cloth.dot.fill }, dot]} />
          </>
        ) : null}
      </View>
      <View style={styles.names}>
        {labels.map((label, index) => (
          <Txt key={label} variant="caption" weight={index < done ? "bold" : "medium"} align="right" numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.name, { color: ink }]}>
            {label}
          </Txt>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  road: { height: DOT, justifyContent: "center" },
  line: { position: "absolute", left: 0, height: LINE, borderRadius: LINE / 2 },
  whole: { right: 0 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 4 },
  names: { flexDirection: "row" },
  name: { flex: 1 },
});
