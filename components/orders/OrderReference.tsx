import { formatMoney, Icon, Rule, Txt, type IconName } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { Order } from "@/types/order";
import { onDayAt } from "@/utils/orderDates";
import { paymentStateLabel } from "@/utils/orderState";
import { orderView } from "@/utils/orderView";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Figures } from "./Figures";

function Block({ title, icon, children }: { title: string; icon?: IconName; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <>
      <Rule />
      <View style={styles.block}>
        <View style={styles.title}>
          {icon ? <Icon name={icon} size={18} color={colors.muted} /> : null}
          <Txt variant="subheading" accessibilityRole="header">
            {title}
          </Txt>
        </View>
        {children}
      </View>
    </>
  );
}

/** What was agreed when the order was placed, and everything recorded since. */
export function OrderReference({ order }: { order: Order }) {
  const { colors } = useTheme();
  const history = [...orderView(order).history].reverse();
  const line = (text: string | null | undefined) =>
    text?.trim() ? (
      <Txt variant="label" weight="regular" color="muted" selectable>
        {text}
      </Txt>
    ) : null;

  return (
    <View style={styles.wrap}>
      <Block title="Order summary">
        <Figures
          rows={[
            { label: "Items", value: formatMoney(order.subtotal_amount) },
            { label: "Delivery", value: order.shipping_amount ? formatMoney(order.shipping_amount) : "Free" },
            order.discount_amount > 0 && {
              label: order.voucher_code ? `Voucher ${order.voucher_code}` : "Discount",
              value: `−${formatMoney(order.discount_amount)}`,
              tone: "success",
            },
            { label: "Total", value: formatMoney(order.total_amount), total: true },
          ]}
        />
      </Block>
      <Block title="Delivery address" icon="map-pin">
        <View>
          {line(order.address_full_name)}
          {line(order.address_street)}
          {line([order.address_city, order.address_region].filter(Boolean).join(", "))}
          {line(order.address_phone)}
          {order.delivery_instructions ? line(`Note for the rider: ${order.delivery_instructions}`) : null}
        </View>
      </Block>
      <Block title="Payment" icon="credit-card">
        <View>
          {line(order.payment_label)}
          {line(paymentStateLabel(order))}
        </View>
      </Block>
      {history.length ? (
        <Block title="Order history">
          <View>
            {history.map((event, index) => (
              <View key={`${event.at}-${index}`} style={styles.event}>
                <View style={styles.rail}>
                  <View style={[styles.dot, { backgroundColor: index ? colors.muted : colors.foreground }]} />
                  {index < history.length - 1 ? <View style={[styles.thread, { backgroundColor: colors.line }]} /> : null}
                </View>
                <View style={styles.words}>
                  <Txt variant="label" weight={index ? "regular" : "medium"}>
                    {event.label}
                  </Txt>
                  <Txt variant="small" color="muted" tabular>
                    {onDayAt(event.at)}
                  </Txt>
                </View>
              </View>
            ))}
          </View>
        </Block>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 20 },
  block: { gap: 12 },
  title: { flexDirection: "row", alignItems: "center", gap: 8 },
  event: { flexDirection: "row", gap: 12 },
  rail: { width: 10, alignItems: "center", paddingTop: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  thread: { width: 1, flexGrow: 1, marginTop: 6 },
  words: { flex: 1, paddingBottom: 16, gap: 1 },
});
