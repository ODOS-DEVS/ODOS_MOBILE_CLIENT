import { ReceiverSheet } from "@/components/orders/ReceiverSheet";
import { PurchaseProgress } from "@/components/payment/PurchaseProgress";
import { ResultView } from "@/components/payment/ResultView";
import { Button, Card, formatMoney, haptic, ListRow, RowGroup, Txt } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { useOrder } from "@/hooks/useOrders";
import type { Order } from "@/types/order";
import { whatHappensNext } from "@/utils/delivery";
import { onShortDay } from "@/utils/orderDates";
import { problemText } from "@/utils/problemText";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

export const openOrder = (orderId: string) =>
  router.replace({ pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId } });
export const openOrders = () => router.replace("/(root)/screens/profileScreens/orders");
export const openHome = () => router.replace("/(root)/(tabs)");

/** Paid for. Stays live, so the shop's answer appears while it is being watched. */
export function OrderPlaced({ order: placed }: { order: Order }) {
  const { order: fresh, setReceiver, isMutatingOrder } = useOrder(placed.id);
  const { showErrorToast } = useToast();
  const [isNaming, setIsNaming] = useState(false);
  const order = fresh ?? placed;

  useEffect(() => {
    haptic.success();
  }, []);

  const nameReceiver = async (name: string | null) => {
    try {
      await setReceiver(name);
      haptic.success();
      setIsNaming(false);
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, "We couldn't save that. Check your connection and try again."));
    }
  };

  return (
    <>
      <ResultView
        tone="good"
        title="Your order is in"
        message={
          <>
            {formatMoney(order.total_amount)} paid{order.payment_type === "wallet" ? " from your wallet" : ""}.{"\n"}Order {order.order_number}
          </>
        }
        actions={
          <>
            <Button full size="lg" variant="accent" label="Follow my order" onPress={() => openOrder(order.id)} />
            <Button full variant="ghost" label="Keep shopping" onPress={openHome} />
          </>
        }
      >
        <Card outline style={styles.next}>
          <View style={styles.words}>
            <Txt variant="subheading">{order.deliver_on ? `Coming ${onShortDay(order.deliver_on)}` : "What happens next"}</Txt>
            <Txt variant="label" weight="regular" color="muted">
              {whatHappensNext(order)}
            </Txt>
          </View>
          <PurchaseProgress events={order.timeline} />
        </Card>
        {order.delivery_method === "collect" ? null : (
          <RowGroup>
            <ListRow
              icon="user"
              title={order.receiver_name ? `${order.receiver_name} will receive it` : "Someone else will receive it"}
              description={order.receiver_name ? "Send them your code. They need it at the door." : "Tell the rider who to ask for"}
              onPress={() => setIsNaming(true)}
            />
          </RowGroup>
        )}
      </ResultView>
      <ReceiverSheet open={isNaming} order={order} busy={isMutatingOrder} onClose={() => setIsNaming(false)} onSave={(name) => void nameReceiver(name)} />
    </>
  );
}

const styles = StyleSheet.create({
  next: { gap: 16 },
  words: { gap: 3 },
});
