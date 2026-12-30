import OrderCard from "@/components/cards/OrderCard";
import { Icon, Press, Txt } from "@/components/ui";
import { useOrders } from "@/hooks/useOrders";
import type { Order } from "@/types/order";
import { isOrderLive, orderIsPaid } from "@/utils/orderState";
import { orderView, type FulfilmentStatus } from "@/utils/orderView";
import { router, useFocusEffect, type Href } from "expo-router";
import React, { useCallback, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";

/** What matters most now: something at the door or on the road, then a problem, then packing. */
const URGENCY: Partial<Record<FulfilmentStatus, number>> = { out_for_delivery: 5, ready_to_collect: 5, delayed: 4, rescheduled: 4, preparing: 3, confirmed: 2, pending: 1 };

/** An order counts as its most urgent package. One not paid for yet comes last. */
const urgency = (order: Order) => (orderIsPaid(order) ? Math.max(0, ...orderView(order).packages.map((pkg) => URGENCY[pkg.status] ?? 0)) : 0);

/** The order that matters most now, first thing on the page. Nothing when none is under way. */
export function AccountOrders({ refreshKey }: { refreshKey: number }) {
  const { orders, refreshOrders } = useOrders();
  const seen = useRef(false);

  useFocusEffect(
    useCallback(() => {
      // The first read is the hook's own.
      if (seen.current) void refreshOrders();
      seen.current = true;
    }, [refreshOrders]),
  );
  useEffect(() => {
    if (refreshKey) void refreshOrders();
  }, [refreshKey, refreshOrders]);

  // Sorting keeps the newest first among equals.
  const live = orders.filter(isOrderLive).sort((a, b) => urgency(b) - urgency(a));
  if (!live.length) return null;
  const others = live.length - 1;
  const rest = `${others} more ${others === 1 ? "order" : "orders"} under way`;
  return (
    <View>
      <OrderCard order={live[0]} />
      {others ? (
        <Press onPress={() => router.push("/(root)/screens/profileScreens/orders" as Href)} style={styles.others}>
          <Txt variant="label" weight="bold">
            {rest}
          </Txt>
          <Icon name="chevron-right" size={18} />
        </Press>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  others: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, minHeight: 48, marginBottom: -8 },
});
