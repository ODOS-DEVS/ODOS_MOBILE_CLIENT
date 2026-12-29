import { Badge, Button, formatMoney, Icon, IconButton, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { VendorOrder } from "@/types/vendorOrder";
import { deliveryStep } from "@/utils/deliveryStatus";
import { riderCanBeFollowed } from "@/utils/liveTracking";
import { resolveApiMediaUrl } from "@/utils/media";
import { shopReceives } from "@/utils/shopPayout";
import {
  isVendorOrderOverdue,
  lineOptions,
  nextStep,
  phoneForDialer,
  vendorOrderIsOpen,
  vendorOrderStatusLabel,
  vendorOrderStatusTone,
  waitLabel,
} from "@/utils/vendorOrderFulfillment";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

const LINES_SHOWN = 3;

export type OrderRowProps = {
  order: VendorOrder;
  busy: boolean;
  selecting: boolean;
  selected: boolean;
  onOpen: (order: VendorOrder) => void;
  onToggle: (order: VendorOrder) => void;
  onStartSelecting: (order: VendorOrder) => void;
  onAdvance: (order: VendorOrder) => void;
  onCall: (order: VendorOrder) => void;
  onSlip: (order: VendorOrder) => void;
};

/** One order: what to put in the bag, who it is for, and the next step without opening it. */
export const OrderRow = memo(function OrderRow({
  order,
  busy,
  selecting,
  selected,
  onOpen,
  onToggle,
  onStartSelecting,
  onAdvance,
  onCall,
  onSlip,
}: OrderRowProps) {
  const { colors } = useTheme();
  const open = vendorOrderIsOpen(order.status);
  const next = nextStep(order);
  const payout = shopReceives(order);
  const late = isVendorOrderOverdue(order);
  const asked = order.cancellationStatus === "requested";
  const followed = riderCanBeFollowed(order.delivery?.status, "seller");
  const lines = order.items.slice(0, LINES_SHOWN);
  const more = order.items.length - lines.length;
  const who = [order.customerName, order.addressCity].filter(Boolean).join(", ");

  return (
    <View style={[styles.row, { borderBottomColor: colors.line, backgroundColor: selected ? colors.surfaceMuted : colors.background }]}>
      <Press
        sink={0.99}
        onPress={() => (selecting ? onToggle(order) : onOpen(order))}
        onLongPress={() => (selecting ? onToggle(order) : onStartSelecting(order))}
        accessibilityRole={selecting ? "checkbox" : "button"}
        accessibilityState={selecting ? { checked: selected } : undefined}
        accessibilityLabel={`Order ${order.orderNumber}, ${vendorOrderStatusLabel(order)}${who ? `, ${who}` : ""}${open ? `, ${waitLabel(order)}` : ""}`}
        accessibilityHint={selecting ? undefined : "Opens the order. Hold to choose several."}
        style={styles.main}
      >
        <View>
          <Media
            source={resolveApiMediaUrl(order.items[0]?.imageUrl)}
            name={order.items[0]?.title ?? order.orderNumber}
            width={56}
            style={styles.photo}
          />
          {selecting ? (
            <View
              style={[
                styles.tick,
                { borderColor: selected ? colors.foreground : colors.line, backgroundColor: selected ? colors.foreground : colors.surface },
              ]}
            >
              {selected ? <Icon name="check" size={14} strokeWidth={3} color={colors.background} /> : null}
            </View>
          ) : null}
        </View>
        <View style={styles.words}>
          <View style={styles.top}>
            <Txt weight="semibold" tabular numberOfLines={1} style={styles.number}>
              {order.orderNumber}
            </Txt>
            <Badge label={vendorOrderStatusLabel(order)} tone={vendorOrderStatusTone(order)} />
          </View>
          {who ? (
            <Txt variant="small" color="muted" numberOfLines={1}>
              {who}
            </Txt>
          ) : null}
          {open ? (
            <Txt variant="small" weight={late ? "medium" : "regular"} color={late ? "danger" : "muted"}>
              {waitLabel(order)}
            </Txt>
          ) : null}
          <View style={styles.lines}>
            {lines.map((line) => {
              const options = lineOptions(line);
              return (
                <Txt key={line.id} variant="label" weight="regular" numberOfLines={2}>
                  <Txt variant="label" weight="semibold" tabular>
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
          {asked ? <Badge label="Shopper asked to cancel" tone="warning" icon="circle-alert" /> : null}
          {followed && order.delivery ? <Badge label={deliveryStep(order.delivery.status, "seller")} tone="accent" icon="bike" /> : null}
          {order.packageCount > 1 ? (
            <Txt variant="small" color="muted">
              Your part of a {order.packageCount}-shop order
            </Txt>
          ) : null}
        </View>
      </Press>

      {selecting ? null : (
        <View style={styles.foot}>
          <View style={styles.pay}>
            {order.status !== "cancelled" && payout !== null ? (
              <>
                <Txt weight="semibold" tabular numberOfLines={1}>
                  {formatMoney(payout)}
                </Txt>
                <Txt variant="caption" color="muted">
                  to you
                </Txt>
              </>
            ) : null}
          </View>
          {phoneForDialer(order.customerPhone) && open ? (
            <IconButton icon="phone" variant="soft" label={`Call ${order.customerName ?? "the customer"}`} onPress={() => onCall(order)} />
          ) : null}
          {open && !followed ? (
            <IconButton icon="receipt-text" variant="soft" label={`Packing slip for order ${order.orderNumber}`} onPress={() => onSlip(order)} />
          ) : null}
          {next && !asked ? (
            <Button
              label={next.label}
              loading={busy}
              onPress={() => onAdvance(order)}
              accessibilityLabel={`${next.label}, order ${order.orderNumber}`}
              style={styles.step}
            />
          ) : null}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { paddingVertical: 16, borderBottomWidth: 1, gap: 12 },
  main: { flexDirection: "row", gap: 14 },
  photo: { width: 56, height: 56, borderRadius: radius.md },
  tick: {
    position: "absolute",
    top: -6,
    left: -6,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  words: { flex: 1, minWidth: 0, gap: 2 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  number: { flexShrink: 1 },
  lines: { marginTop: 6, marginBottom: 2, gap: 2 },
  foot: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" },
  pay: { flexGrow: 1, flexShrink: 1 },
  step: { paddingHorizontal: 16 },
});
