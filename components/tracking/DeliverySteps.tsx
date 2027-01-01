import { Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { TrackedEvent } from "@/types/tracking";
import { clockTime } from "@/utils/liveTracking";
import React from "react";
import { StyleSheet, View } from "react-native";

/** What has happened to this delivery so far, oldest first. */
export function DeliverySteps({ events }: { events: TrackedEvent[] }) {
  const { colors } = useTheme();
  if (events.length === 0) return null;
  return (
    <View accessibilityRole="list" accessibilityLabel="Delivery steps so far">
      {events.map((event, i) => {
        const latest = i === events.length - 1;
        return (
          <View key={`${event.status}-${event.at}`} style={[styles.step, latest ? null : styles.before]}>
            {latest ? null : <View style={[styles.line, { backgroundColor: colors.line }]} />}
            <View style={[styles.dot, { backgroundColor: latest ? colors.accent : colors.line }]} />
            <Txt variant="label" weight={latest ? "medium" : "regular"} color={latest ? "foreground" : "muted"} style={styles.label}>
              {event.label}
            </Txt>
            <Txt variant="small" color="muted" tabular>
              {clockTime(event.at)}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", gap: 12 },
  before: { paddingBottom: 12 },
  line: { position: "absolute", left: 3.5, top: 10, bottom: -8, width: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  label: { flex: 1 },
});
