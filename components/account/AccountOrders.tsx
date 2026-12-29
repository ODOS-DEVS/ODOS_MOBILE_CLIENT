import OrderCard from "@/components/cards/OrderCard";
import { EmptyState, ErrorState, SectionHeader, Skeleton } from "@/components/ui";
import { useOrders } from "@/hooks/useOrders";
import { orderStateCopy } from "@/utils/orderState";
import { router, useFocusEffect, type Href } from "expo-router";
import React, { useCallback, useEffect, useRef } from "react";
import { View } from "react-native";

const ORDERS = "/(root)/screens/profileScreens/orders" as Href;
const MOVING = new Set(["pending", "active", "warning"]);

/** The order someone most likely came to look at: the newest still on its way, or else the last one. */
export function AccountOrders({ refreshKey }: { refreshKey: number }) {
  const { orders, isLoadingOrders, ordersError, refreshOrders } = useOrders();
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

  const moving = orders.filter((order) => MOVING.has(orderStateCopy(order).tone));
  const shown = moving[0] ?? orders[0];
  const see = () => router.push(ORDERS);

  return (
    <View>
      <SectionHeader
        title={moving.length > 1 ? `${moving.length} orders on the go` : moving.length ? "Your order" : "Last order"}
        actionLabel={orders.length ? "All orders" : undefined}
        onAction={orders.length ? see : undefined}
      />
      {shown ? (
        <OrderCard order={shown} />
      ) : isLoadingOrders ? (
        <Skeleton height={150} />
      ) : ordersError ? (
        <ErrorState compact title="We couldn’t load your orders" message="Check your connection and try again." onRetry={() => void refreshOrders()} />
      ) : (
        <EmptyState
          compact
          icon="package"
          title="No orders yet"
          message="Once you buy something you can follow it from here."
          action={{ label: "Start shopping", variant: "outline", onPress: () => router.navigate("/(root)/(tabs)" as Href) }}
        />
      )}
    </View>
  );
}
