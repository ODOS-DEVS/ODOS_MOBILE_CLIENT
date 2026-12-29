import { Icon, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { VendorOrder, VendorOrderStatus } from "@/types/vendorOrder";
import { shortDayTime } from "@/utils/shortDate";
import { VENDOR_ORDER_STATUS_LABELS, VENDOR_ORDER_STEPS } from "@/utils/vendorOrderFulfillment";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Panel } from "./Panel";

const words = (status: string) => {
  const text = VENDOR_ORDER_STATUS_LABELS[status as VendorOrderStatus] ?? status.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** The steps of an order with the time of each, then anything that was written along the way. */
export function OrderProgress({ order }: { order: VendorOrder }) {
  const { colors } = useTheme();
  const now = VENDOR_ORDER_STEPS.indexOf(order.status);
  const timeOf = (step: string) => shortDayTime(order.timeline.filter((event) => event.status === step).pop()?.occurredAt);
  const notes = order.timeline.filter((event) => event.note || !VENDOR_ORDER_STEPS.includes(event.status as VendorOrderStatus));

  return (
    <Panel title="Progress">
      {now >= 0 ? (
        <View accessibilityRole="list">
          {VENDOR_ORDER_STEPS.map((step, index) => {
            const done = index <= now;
            const last = index === VENDOR_ORDER_STEPS.length - 1;
            return (
              <View
                key={step}
                accessible
                accessibilityLabel={`${VENDOR_ORDER_STATUS_LABELS[step]}, ${index === now ? "now" : done ? "done" : "not yet"}`}
                style={styles.step}
              >
                <View style={styles.rail}>
                  <View style={[styles.dot, { backgroundColor: done ? colors.foreground : colors.surface, borderColor: done ? colors.foreground : colors.line }]}>
                    {done ? <Icon name="check" size={12} strokeWidth={3} color={colors.background} /> : null}
                  </View>
                  {last ? null : <View style={[styles.line, { backgroundColor: index < now ? colors.foreground : colors.line }]} />}
                </View>
                <Txt variant="label" weight={index === now ? "semibold" : "regular"} color={done ? "foreground" : "muted"} style={styles.words}>
                  {VENDOR_ORDER_STATUS_LABELS[step]}
                </Txt>
                {done ? (
                  <Txt variant="small" color="muted" tabular>
                    {timeOf(step)}
                  </Txt>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
      {notes.map((event) => (
        <View key={event.id} style={styles.note}>
          <Txt variant="label" weight="regular">
            {event.note ?? words(event.status)}
          </Txt>
          <Txt variant="caption" color="muted" tabular>
            {shortDayTime(event.occurredAt)}
          </Txt>
        </View>
      ))}
    </Panel>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", gap: 12, minHeight: 40 },
  rail: { alignItems: "center", width: 22 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  line: { flex: 1, width: 2 },
  words: { flex: 1, paddingTop: 1 },
  note: { gap: 2 },
});
