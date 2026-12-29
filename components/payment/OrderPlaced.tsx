import { PurchaseProgress } from "@/components/payment/PurchaseProgress";
import { ResultView } from "@/components/payment/ResultView";
import { Button, formatMoney, haptic } from "@/components/ui";
import { useOrder } from "@/hooks/useOrders";
import type { Order } from "@/types/order";
import { router } from "expo-router";
import React, { useEffect } from "react";

export const openOrder = (orderId: string) =>
  router.replace({ pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId } });
export const openOrders = () => router.replace("/(root)/screens/profileScreens/orders");
export const openHome = () => router.replace("/(root)/(tabs)");

/** Paid for. Stays live, so the shop's answer appears while it is being watched. */
export function OrderPlaced({ order: placed }: { order: Order }) {
  const { order: fresh } = useOrder(placed.id);
  const order = fresh ?? placed;
  const shops = order.packages?.length ?? 1;
  const fromWallet = order.payment_type === "wallet";

  useEffect(() => {
    haptic.success();
  }, []);

  return (
    <ResultView
      tone="good"
      title={"Thank you, your order is\u00a0in"}
      message={`Order ${order.order_number} for ${formatMoney(order.total_amount)}${fromWallet ? ", paid from your ODOS wallet" : ""}. ${
        shops > 1 ? "Each vendor will confirm and pack their part, and you can follow every package separately." : "The vendor will confirm it and pack\u00a0it."
      }`}
      actions={
        <>
          <Button full size="lg" label="Track your order" onPress={() => openOrder(order.id)} />
          <Button full size="lg" variant="outline" label="Keep shopping" onPress={openHome} />
        </>
      }
    >
      <PurchaseProgress events={order.timeline} />
    </ResultView>
  );
}
