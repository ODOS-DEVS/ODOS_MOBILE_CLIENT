import { DeliverySteps } from "@/components/tracking";
import { Card, formatMoney, Sheet, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { Order } from "@/types/order";
import type { TrackedEvent } from "@/types/tracking";
import { deliveryMethodLabel } from "@/utils/orderArrival";
import { onDayAt } from "@/utils/orderDates";
import { isOrderDelivered, paymentStateLabel } from "@/utils/orderState";
import { isCollect, orderView } from "@/utils/orderView";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Figures } from "./Figures";

function Block({ title, lines }: { title: string; lines: (string | null | undefined | false)[] }) {
  return (
    <View style={styles.block}>
      <Txt variant="subheading" accessibilityRole="header">
        {title}
      </Txt>
      {lines.map((line, index) =>
        line && line.trim() ? (
          <Txt key={index} variant="label" weight="regular" color="muted" selectable>
            {line}
          </Txt>
        ) : null,
      )}
    </View>
  );
}

/** Where it goes, how it was paid for and what it came to. */
export function OrderReference({ order }: { order: Order }) {
  return (
    <>
      <Card outline>
        {isCollect(order) ? (
          <Block title="Who is collecting" lines={[order.address_full_name, order.address_phone]} />
        ) : (
          <Block
            title={isOrderDelivered(order) ? "Delivered to" : "Going to"}
            lines={[
              order.receiver_name ? `${order.receiver_name} will receive it for ${order.address_full_name}` : order.address_full_name,
              order.address_line || order.address_street,
              [order.address_city, order.address_region].filter(Boolean).join(", "),
              order.address_phone,
              order.delivery_instructions && `Note for the rider: ${order.delivery_instructions}`,
            ]}
          />
        )}
      </Card>
      <Card outline style={styles.paid}>
        <Block title="Payment" lines={[order.payment_label, paymentStateLabel(order)]} />
        <Figures
          rows={[
            { label: "Items", value: formatMoney(order.subtotal_amount) },
            { label: deliveryMethodLabel(order), value: order.shipping_amount ? formatMoney(order.shipping_amount) : "Free" },
            order.discount_amount > 0 && {
              label: order.voucher_code ? `Voucher ${order.voucher_code}` : "Discount",
              value: `−${formatMoney(order.discount_amount)}`,
              tone: "success",
            },
            { label: "Total", value: formatMoney(order.total_amount), total: true },
          ]}
        />
      </Card>
    </>
  );
}

/** Everything recorded about the order, newest first, and the rider's own steps. */
export function OrderHistorySheet({ order, rider, open, onClose }: { order: Order; rider: TrackedEvent[]; open: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const history = [...orderView(order).history].reverse();
  return (
    <Sheet open={open} onClose={onClose} title="Order history" description={`Order ${order.order_number}`}>
      {rider.length ? (
        <View style={styles.wrap}>
          <Txt variant="subheading">Your rider</Txt>
          <DeliverySteps events={rider} />
          <Txt variant="subheading">Your order</Txt>
        </View>
      ) : null}
      <View>
        {history.map((event, index) => (
          <View key={`${event.at}-${index}`} style={styles.event}>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: index ? colors.line : colors.accent }]} />
              {index < history.length - 1 ? <View style={[styles.thread, { backgroundColor: colors.line }]} /> : null}
            </View>
            <View style={styles.words}>
              <Txt variant="label" weight={index ? "medium" : "bold"}>
                {event.label}
              </Txt>
              <Txt variant="small" color="muted" tabular>
                {onDayAt(event.at)}
              </Txt>
            </View>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  paid: { gap: 12 },
  block: { gap: 2 },
  event: { flexDirection: "row", gap: 14 },
  rail: { width: 10, alignItems: "center", paddingTop: 5 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  thread: { width: 2, borderRadius: 1, flexGrow: 1, marginTop: 4 },
  words: { flex: 1, paddingBottom: 14, gap: 1 },
});
