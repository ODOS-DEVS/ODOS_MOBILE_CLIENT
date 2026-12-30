import { Button, duration, ease, formatMoney, haptic, Icon, IconButton, Press, Txt, useReducedMotion } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import { shopReceives } from "@/utils/shopPayout";
import type { VendorOrderAlertPayload } from "@/utils/vendorOrderAlertBus";
import { lineOptions, READY_IN_CHOICES } from "@/utils/vendorOrderFulfillment";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Animated, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const LINES_SHOWN = 3;

/** An order that has just come in, or has been left waiting, over whatever screen is open. */
export default function VendorOrderAlertOverlay({
  alert,
  onDismiss,
  onSeen,
}: {
  alert: VendorOrderAlertPayload | null;
  onDismiss: () => void;
  onSeen: (alert: VendorOrderAlertPayload) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { advance } = useVendorOrderActions();
  const reduced = useReducedMotion();
  const order = useVendorOrdersStore((state) => (alert ? state.byId[alert.orderId] : undefined));
  const [shown] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!alert) return;
    shown.setValue(reduced ? 1 : 0);
    ring.setValue(0);
    if (reduced) return;
    const arrive = Animated.sequence([
      Animated.timing(shown, { toValue: 1, duration: duration.travel, easing: ease.snap, useNativeDriver: true }),
      // The bell swings while the phone rings.
      Animated.loop(
        Animated.sequence(
          [1, -1, 0.6, -0.4, 0].map((toValue) => Animated.timing(ring, { toValue, duration: 110, useNativeDriver: true })),
        ),
        { iterations: 3 },
      ),
    ]);
    arrive.start();
    return () => arrive.stop();
  }, [alert, reduced, ring, shown]);

  if (!alert) return null;

  const late = alert.kind === "reminder";
  const receives = order ? shopReceives(order) : null;
  const lines = order?.items.slice(0, LINES_SHOWN) ?? [];
  const more = (order?.items.length ?? 0) - lines.length;
  const ink = late ? "danger" : "accent";

  const open = () => {
    onDismiss();
    router.push({ pathname: "/vendor/orders/[orderId]", params: { orderId: alert.orderId } });
  };

  return (
    <Modal visible transparent animationType="none" onRequestClose={onDismiss} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.backdrop, opacity: shown }]}>
        <Pressable style={styles.fill} onPress={onDismiss} accessibilityRole="button" accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        accessibilityLiveRegion="assertive"
        style={[
          styles.card,
          {
            top: insets.top + 8,
            backgroundColor: colors.surface,
            opacity: shown,
            transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [-48, 0] }) }],
          },
        ]}
      >
        <View style={styles.head}>
          <View style={[styles.bell, { backgroundColor: late ? colors.dangerSoft : colors.accentSoft }]}>
            <Animated.View style={{ transform: [{ rotate: ring.interpolate({ inputRange: [-1, 1], outputRange: ["-16deg", "16deg"] }) }] }}>
              <Icon name="bell-ring" size={24} color={colors[ink]} />
            </Animated.View>
          </View>
          <View style={styles.words}>
            <Txt variant="heading" accessibilityRole="header">
              {late ? "This order is waiting" : "New order"}
            </Txt>
            <Txt variant="label" weight="regular" color="muted" tabular>
              {alert.orderNumber}
              {alert.customerName ? ` from ${alert.customerName}` : ""}
            </Txt>
          </View>
          <IconButton icon="x" label="Close" onPress={onDismiss} />
        </View>

        {late && alert.reminderMinutes ? (
          <Txt weight="medium" color="danger">
            It has been waiting {alert.reminderMinutes} minutes.
          </Txt>
        ) : null}

        {lines.length > 0 ? (
          <View style={styles.lines}>
            {lines.map((line) => {
              const options = lineOptions(line);
              return (
                <Txt key={line.id} numberOfLines={2}>
                  <Txt weight="semibold" tabular>
                    {line.quantity} ×{" "}
                  </Txt>
                  {line.title}
                  {options ? ` (${options})` : ""}
                </Txt>
              );
            })}
            {more > 0 ? (
              <Txt variant="small" color="muted">
                and {more} more
              </Txt>
            ) : null}
          </View>
        ) : (
          <Txt>
            {alert.productCount} {alert.productCount === 1 ? "item" : "items"}
          </Txt>
        )}

        <Txt variant="subheading" tabular color={receives === null ? "foreground" : "success"}>
          {receives === null ? `${formatMoney(alert.totalAmount)} of goods` : `${formatMoney(receives)} to you`}
        </Txt>

        {order && order.status === "pending" && order.cancellationStatus !== "requested" ? (
          <View style={styles.ready}>
            <Txt variant="label">Accept it, ready in</Txt>
            <View style={styles.times}>
              {READY_IN_CHOICES.map(({ minutes, label }) => (
                <Press
                  key={minutes}
                  accessibilityLabel={`Accept, ready in ${label}`}
                  onPress={() => {
                    haptic.press();
                    onDismiss();
                    void advance(order, minutes);
                  }}
                  style={[styles.time, { backgroundColor: colors.accent }]}
                >
                  <Txt variant="subheading" color="accentForeground" tabular maxFontSizeMultiplier={1.3}>
                    {label.split(" ")[0]}
                  </Txt>
                  <Txt variant="caption" color="accentForeground" maxFontSizeMultiplier={1.2}>
                    {label.split(" ")[1]}
                  </Txt>
                </Press>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Button
            label="Got it"
            variant="outline"
            accessibilityHint="Closes this and stops the reminders for this order"
            onPress={() => {
              onSeen(alert);
              onDismiss();
            }}
            style={styles.quiet}
          />
          <Button label="Open order" onPress={open} style={styles.main} />
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: {
    position: "absolute",
    left: 12,
    right: 12,
    maxWidth: 520,
    marginHorizontal: "auto",
    borderRadius: radius.sheet,
    padding: 18,
    gap: 14,
    boxShadow: "0 12px 32px rgba(22,20,15,0.24)",
  },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  bell: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0 },
  lines: { gap: 4 },
  ready: { gap: 8 },
  times: { flexDirection: "row", gap: 8 },
  time: { flex: 1, minHeight: 60, borderRadius: radius.md, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", gap: 10 },
  quiet: { flex: 1 },
  main: { flex: 1.6 },
});
