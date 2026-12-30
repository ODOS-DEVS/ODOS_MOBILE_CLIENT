import { Icon, Sheet, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { VendorOrder, VendorOrderStatus } from "@/types/vendorOrder";
import { shortDayTime } from "@/utils/shortDate";
import { vendorOrderStatusLabel, vendorOrderSteps } from "@/utils/vendorOrderFulfillment";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The steps of an order with the time of each, then anything that was written along the way. */
export function OrderHistorySheet({ order, open, onClose }: { order: VendorOrder; open: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const steps = vendorOrderSteps(order);
  const now = steps.indexOf(order.status);
  const label = (status: string) => {
    const words = vendorOrderStatusLabel({ ...order, deliveryStatus: null, status: status as VendorOrderStatus });
    return words.charAt(0).toUpperCase() + words.slice(1);
  };
  const timeOf = (step: string) => shortDayTime(order.timeline.filter((event) => event.status === step).pop()?.occurredAt);
  const notes = order.timeline.filter((event) => event.note || !steps.includes(event.status as VendorOrderStatus));

  return (
    <Sheet open={open} onClose={onClose} title="Order history">
      {now >= 0 ? (
        <View accessibilityRole="list">
          {steps.map((step, index) => {
            const done = index <= now;
            return (
              <View key={step} accessible accessibilityLabel={`${label(step)}, ${index === now ? "now" : done ? "done" : "not yet"}`} style={styles.step}>
                <View style={styles.rail}>
                  <View style={[styles.dot, { backgroundColor: done ? colors.accent : colors.surfaceMuted }]}>
                    {done ? <Icon name="check" size={13} strokeWidth={3} color={colors.accentForeground} /> : null}
                  </View>
                  {index === steps.length - 1 ? null : <View style={[styles.line, { backgroundColor: index < now ? colors.accent : colors.surfaceMuted }]} />}
                </View>
                <Txt weight={index === now ? "bold" : "medium"} color={done ? "foreground" : "muted"} style={styles.words}>
                  {label(step)}
                </Txt>
                {done ? (
                  <Txt variant="small" color="muted" tabular style={styles.time}>
                    {timeOf(step)}
                  </Txt>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
      {notes.map((event) => (
        <View key={event.id}>
          <Txt variant="label" weight="regular">
            {event.note ?? label(event.status)}
          </Txt>
          <Txt variant="caption" color="muted" tabular>
            {[shortDayTime(event.occurredAt), event.actorRole ? `by the ${event.actorRole === "vendor" ? "shop" : event.actorRole.replace(/_/g, " ")}` : null].filter(Boolean).join(", ")}
          </Txt>
        </View>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", gap: 14, minHeight: 48 },
  rail: { alignItems: "center", width: 24 },
  dot: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  line: { flex: 1, width: 4 },
  words: { flex: 1 },
  time: { marginTop: 2 },
});
