import { Badge, Button, formatMoney, Icon, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { VendorOrder } from "@/types/vendorOrder";
import { deliveryStep } from "@/utils/deliveryStatus";
import { clockTime, riderCanBeFollowed } from "@/utils/liveTracking";
import { resolveApiMediaUrl } from "@/utils/media";
import { shortDay } from "@/utils/shortDate";
import { shopReceives } from "@/utils/shopPayout";
import {
  dayName,
  isCollect,
  isVendorOrderOverdue,
  lineOptions,
  nextStep,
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
  selecting?: boolean;
  selected?: boolean;
  onOpen: (order: VendorOrder) => void;
  /** Leave out where orders can't be chosen together. */
  onToggle?: (order: VendorOrder) => void;
  onAdvance: (order: VendorOrder) => void;
};

/** How it leaves, when that changes what the shop does. */
function wayOut(order: VendorOrder) {
  if (isCollect(order)) return "Customer collects";
  if (order.odosCollects) return "ODOS rider comes for it";
  const day = order.deliverOn ? dayName(order.deliverOn) : null;
  return day ? `For ${day}` : null;
}

/** One order as a ticket: what goes in the bag, who for, and the next step without opening it. */
export const OrderRow = memo(function OrderRow({ order, busy, selecting = false, selected = false, onOpen, onToggle, onAdvance }: OrderRowProps) {
  const { colors } = useTheme();
  const open = vendorOrderIsOpen(order.status);
  const next = nextStep(order);
  const payout = shopReceives(order);
  const late = isVendorOrderOverdue(order);
  const asked = order.cancellationStatus === "requested";
  const followed = riderCanBeFollowed(order.delivery?.status, "seller");
  const lines = order.items.slice(0, LINES_SHOWN);
  const more = order.items.length - lines.length;
  const way = wayOut(order);
  const by = order.status === "confirmed" || order.status === "processing" ? clockTime(order.readyBy) : null;

  const press = {
    onPress: () => (selecting ? onToggle?.(order) : onOpen(order)),
    onLongPress: onToggle ? () => onToggle(order) : undefined,
    accessibilityRole: selecting ? ("checkbox" as const) : ("button" as const),
    accessibilityState: selecting ? { checked: selected } : undefined,
    accessibilityLabel: `Order ${order.orderNumber}, ${vendorOrderStatusLabel(order)}${order.customerName ? `, ${order.customerName}` : ""}${open ? `, ${waitLabel(order)}` : ""}`,
    accessibilityHint: selecting || !onToggle ? undefined : "Opens the order. Hold to choose several.",
  };
  const photo = (size: number) => (
    <Media
      source={resolveApiMediaUrl(order.items[0]?.imageUrl)}
      name={order.items[0]?.title ?? order.orderNumber}
      width={size}
      style={{ width: size, height: size, borderRadius: radius.md }}
    />
  );

  if (!open) {
    return (
      <Press sink={0.99} {...press} style={styles.past}>
        {photo(52)}
        <View style={styles.words}>
          <Txt weight="semibold" numberOfLines={1}>
            {order.customerName ?? order.orderNumber}
          </Txt>
          <Txt variant="small" color="muted" tabular numberOfLines={1}>
            {order.orderNumber}, {shortDay(order.placedAt)}
          </Txt>
        </View>
        <View style={styles.end}>
          {order.status !== "cancelled" && payout !== null ? (
            <Txt weight="semibold" tabular>
              {formatMoney(payout)}
            </Txt>
          ) : null}
          <Txt variant="small" color={order.status === "cancelled" ? "danger" : "success"}>
            {vendorOrderStatusLabel(order)}
          </Txt>
        </View>
      </Press>
    );
  }

  return (
    <View style={[styles.ticket, { backgroundColor: selected ? colors.accentSoft : colors.surfaceMuted }]}>
      <Press sink={0.99} {...press} style={styles.main}>
        <View style={styles.top}>
          <View style={styles.words}>
            <Txt variant="subheading" numberOfLines={1}>
              {order.customerName ?? "Customer"}
            </Txt>
            <Txt variant="small" color={late ? "danger" : "muted"} weight={late ? "bold" : "medium"} tabular>
              {by ? `Pack by ${by}, ` : ""}
              {by ? waitLabel(order).toLowerCase() : waitLabel(order)}
            </Txt>
          </View>
          {selecting ? (
            <View style={[styles.tick, { backgroundColor: selected ? colors.accent : colors.background }]}>
              {selected ? <Icon name="check" size={18} strokeWidth={3} color={colors.accentForeground} /> : null}
            </View>
          ) : (
            <Txt weight="bold" tabular>
              {payout === null ? "" : formatMoney(payout)}
            </Txt>
          )}
        </View>
        <View style={styles.bag}>
          {photo(68)}
          <View style={styles.words}>
            {lines.map((line) => {
              const options = lineOptions(line);
              return (
                <Txt key={line.id} variant="label" weight="medium" numberOfLines={lines.length > 1 ? 1 : 2}>
                  <Txt variant="label" weight="bold" tabular>
                    {line.quantity} ×{" "}
                  </Txt>
                  {line.title}
                  {options ? `, ${options}` : ""}
                </Txt>
              );
            })}
            {more > 0 ? (
              <Txt variant="small" color="muted">
                and {more} more
              </Txt>
            ) : null}
          </View>
        </View>
      </Press>
      <View style={styles.foot}>
        <View style={styles.facts}>
          {asked ? <Badge label="Wants to cancel" tone="warning" icon="circle-alert" /> : null}
          {followed && order.delivery ? <Badge label={deliveryStep(order.delivery.status, "seller")} tone="accent" icon="bike" /> : null}
          {vendorOrderStatusLabel(order) === "Rescheduled" ? <Badge label="Rescheduled" tone={vendorOrderStatusTone(order)} /> : null}
          {way && !followed && !asked ? (
            <Txt variant="small" weight="semibold">
              {way}
            </Txt>
          ) : null}
        </View>
        {next && !asked && !selecting ? (
          <Button
            label={next.label}
            loading={busy}
            onPress={() => onAdvance(order)}
            accessibilityLabel={`${next.label}, order ${order.orderNumber}`}
            style={styles.step}
          />
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  ticket: { borderRadius: radius.xl, borderCurve: "continuous", padding: 16, gap: 14, marginBottom: 12 },
  main: { gap: 14 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  bag: { flexDirection: "row", alignItems: "center", gap: 14 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  tick: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  foot: { flexDirection: "row", alignItems: "center", gap: 10 },
  facts: { flex: 1, minWidth: 0, gap: 6 },
  step: { paddingHorizontal: 20 },
  past: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 72, paddingVertical: 10 },
  end: { alignItems: "flex-end" },
});
