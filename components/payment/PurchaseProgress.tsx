import { duration, ease, Icon, Txt, useReducedMotion } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { useTheme } from "@/context/ThemeContext";
import type { OrderStatusEvent } from "@/types/order";
import { onDayAt } from "@/utils/orderDates";
import { purchaseSteps, type PurchaseStep } from "@/utils/purchaseProgress";
import React, { useEffect } from "react";
import { ActivityIndicator, Animated, StyleSheet, View } from "react-native";

/** What has happened to a purchase so far, and what it is waiting on. */
export function PurchaseProgress({
  events,
  stopped = false,
}: {
  events: readonly OrderStatusEvent[] | null | undefined;
  /** The payment is over without succeeding, so nothing is still on its way. */
  stopped?: boolean;
}) {
  const steps = purchaseSteps(events ?? []);
  const inFlight = stopped ? -1 : steps.findIndex((step) => !step.at);
  return (
    <View style={styles.list}>
      {steps.map((step, index) => (
        <StepRow key={step.step} step={step} waiting={index === inFlight} last={index === steps.length - 1} />
      ))}
    </View>
  );
}

function StepRow({ step, waiting, last }: { step: PurchaseStep; waiting: boolean; last: boolean }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const done = Boolean(step.at);
  const fill = useAnimatedValue(done ? 1 : 0);

  useEffect(() => {
    Animated.timing(fill, {
      toValue: done ? 1 : 0,
      duration: reduced ? 0 : duration.travel,
      easing: ease.snap,
      useNativeDriver: true,
    }).start();
  }, [done, fill, reduced]);

  return (
    <View
      accessible
      accessibilityLabel={`${step.label}, ${done ? onDayAt(step.at) : waiting ? step.waiting : "not yet"}`}
      style={styles.row}
    >
      <View style={styles.rail}>
        <View style={[styles.dot, { borderColor: colors.line, backgroundColor: colors.surface }]}>
          {waiting ? <ActivityIndicator size="small" color={colors.muted} style={styles.spin} /> : null}
          <Animated.View style={[styles.tick, { backgroundColor: colors.success, opacity: fill, transform: [{ scale: fill }] }]}>
            <Icon name="check" size={12} color={colors.background} />
          </Animated.View>
        </View>
        {last ? null : <View style={[styles.line, { backgroundColor: done ? colors.success : colors.line }]} />}
      </View>
      <View style={[styles.words, last ? null : styles.gap]}>
        <Txt variant="label" weight={done || waiting ? "semibold" : "regular"} color={done || waiting ? "foreground" : "muted"}>
          {step.label}
        </Txt>
        {done || waiting ? (
          <Txt variant="small" color="muted">
            {done ? onDayAt(step.at) : step.waiting}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { width: "100%" },
  row: { flexDirection: "row", gap: 12 },
  rail: { alignItems: "center" },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  spin: { position: "absolute", transform: [{ scale: 0.6 }] },
  tick: { ...StyleSheet.absoluteFill, margin: -1, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  line: { flex: 1, width: 2, minHeight: 14 },
  words: { flex: 1, gap: 1, paddingTop: 1 },
  gap: { paddingBottom: 14 },
});
