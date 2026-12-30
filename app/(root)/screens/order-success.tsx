import { openOrders, OrderPlaced } from "@/components/payment/OrderPlaced";
import { ResultView } from "@/components/payment/ResultView";
import { Button } from "@/components/ui";
import { useOrder } from "@/hooks/useOrders";
import { paymentOutcome } from "@/utils/paymentOutcome";
import { Redirect, useLocalSearchParams } from "expo-router";
import React from "react";

/** An order paid from the wallet: settled already, so there is nothing to confirm. */
export default function OrderSuccessScreen() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { order, isLoadingOrder, refreshOrder, isRefreshing } = useOrder(orderId);

  // A link can bring any order here. Only a paid one is thanked for; its own page knows every other state.
  if (order && paymentOutcome(order.payment_status, order) !== "paid") {
    return <Redirect href={{ pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId: order.id } }} />;
  }
  if (order) return <OrderPlaced order={order} />;
  if (isLoadingOrder) {
    return <ResultView tone="waiting" title="Finishing your order…" message="One moment." actions={null} />;
  }
  return (
    <ResultView
      tone="warning"
      title="We couldn't load your order"
      message="It's in your orders list. This page just couldn't fetch it."
      actions={
        <>
          <Button full size="lg" variant="accent" label="View your orders" onPress={openOrders} />
          <Button full size="lg" variant="outline" label="Try again" loading={isRefreshing} onPress={() => void refreshOrder()} />
        </>
      }
    />
  );
}
