import { useAfterPurchase } from "@/components/checkout/usePlaceOrder";
import { BookingPaymentView, checkBookingPayment } from "@/components/payment/BookingPaymentResult";
import { openOrder, openOrders, OrderPlaced } from "@/components/payment/OrderPlaced";
import { PurchaseProgress } from "@/components/payment/PurchaseProgress";
import { ResultView } from "@/components/payment/ResultView";
import { usePaymentCheck } from "@/components/payment/usePaymentCheck";
import { Button, confirm, formatMoney } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { verifyCheckoutSessionRequest } from "@/services/checkoutService";
import { ordersService } from "@/services/ordersService";
import type { PaymentVerification } from "@/types/order";
import { paymentOutcome } from "@/utils/paymentOutcome";
import { forgetPendingPayment, usePendingPayment } from "@/utils/pendingPayment";
import { problemText } from "@/utils/problemText";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useCallback, useEffect, useRef, useState } from "react";

type Answer = { order: PaymentVerification } | { booking: Awaited<ReturnType<typeof checkBookingPayment>> };

const outcomeOf = (answer: Answer) =>
  "order" in answer
    ? paymentOutcome(answer.order.payment_status, answer.order.order)
    : paymentOutcome(answer.booking.payment_status);

/** What became of an order's payment. Only a paid order that is still open empties the cart. */
export function OrderPaymentResult({ reference, token }: { reference: string; token: string }) {
  const { showErrorToast, showInfoToast } = useToast();
  const afterPurchase = useAfterPurchase();
  const [isCancelling, setIsCancelling] = useState(false);
  const pending = usePendingPayment();
  const payPage = pending?.reference === reference ? pending.page : undefined;

  const check = useCallback(async (): Promise<Answer> => {
    try {
      return { order: await verifyCheckoutSessionRequest(token, reference) };
    } catch (error) {
      // A service booking's payment is not an order's, but can come back through the same door.
      const booking = await checkBookingPayment(token, reference).catch(() => null);
      if (booking) return { booking };
      throw error;
    }
  }, [reference, token]);
  const { answer, outcome, error, isChecking, again } = usePaymentCheck(check, outcomeOf);
  useBlockBackNavigation(!outcome && !error);

  const verified = answer && "order" in answer ? answer.order : null;
  const tidied = useRef(false);
  useEffect(() => {
    if (!outcome || outcome === "waiting") return;
    forgetPendingPayment(reference);
    if (outcome !== "paid" || !verified || tidied.current) return;
    tidied.current = true;
    afterPurchase(verified.order);
  }, [afterPurchase, outcome, reference, verified]);

  if (answer && "booking" in answer) {
    return <BookingPaymentView answer={answer.booking} isChecking={isChecking} onCheck={again} />;
  }

  const toOrders = <Button full size="lg" variant="outline" label="View your orders" onPress={openOrders} />;
  const toCart = <Button full size="lg" variant="outline" label="Back to cart" onPress={() => router.replace("/(root)/(tabs)/cart")} />;

  if (!verified) {
    return error ? (
      <ResultView
        tone="warning"
        title="We couldn't confirm your payment"
        message={
          error.name === "TypeError"
            ? "Check your connection and try again. If you were charged, your order will still appear in your orders."
            : `${error.message} If you were charged, your order will still appear in your orders.`
        }
        actions={
          <>
            <Button full size="lg" variant="accent" label="Check again" loading={isChecking} onPress={() => void again()} />
            <Button full size="lg" variant="outline" label="View your orders" onPress={openOrders} />
          </>
        }
      />
    ) : (
      <ResultView tone="waiting" title="Confirming your payment…" message="This only takes a moment. Please keep the app open." actions={toOrders} />
    );
  }

  const { order } = verified;
  if (outcome === "paid") return <OrderPlaced order={order} />;

  if (outcome === "closed") {
    const paid = formatMoney(order.total_amount);
    return (
      <ResultView
        tone="warning"
        title="This order was closed"
        message={`Order ${order.order_number} was ${
          /expired/i.test(order.status) ? "closed because the payment didn't arrive in time" : "cancelled"
        }, so nothing will be sent. ${
          order.refund_status === "successful"
            ? `Your payment of ${paid} has been refunded.`
            : `Your payment of ${paid} is being refunded in full. You don't need to do anything.`
        }`}
        actions={
          <>
            <Button full size="lg" variant="accent" label="View the order and refund" onPress={() => openOrder(order.id)} />
            {toCart}
          </>
        }
      />
    );
  }

  if (outcome === "waiting") {
    const giveUp = async () => {
      const sure = await confirm({
        title: "Give up on this payment?",
        message:
          "We'll cancel the order so nothing is held for it. If your payment has already gone through, we'll refund it in full. You don't need to do anything.",
        confirmLabel: "Cancel the order",
        cancelLabel: "Keep waiting",
        destructive: true,
      });
      if (!sure) return;
      setIsCancelling(true);
      try {
        const next = await ordersService.cancel(token, order.id, { reasonCode: "changed_my_mind", note: null });
        forgetPendingPayment(reference);
        showInfoToast(
          next.cancellation_status === "requested"
            ? "Noted. We'll cancel the order once the provider confirms the payment didn't go through."
            : "Order cancelled",
        );
        openOrders();
      } catch (problem) {
        showErrorToast(problemText(problem, "We couldn't cancel that order. Check your connection and try again."));
      } finally {
        setIsCancelling(false);
      }
    };
    const finishPaying = async (page: string) => {
      await WebBrowser.openAuthSessionAsync(page, Linking.createURL("/payments/return")).catch(() => null);
      await again();
    };
    return (
      <ResultView
        tone="waiting"
        title="Waiting for your payment"
        message={`${
          order.payment_type === "momo" ? "Approve the prompt on your phone" : "Follow the steps on the payment page"
        } to finish paying. This page updates itself the moment it comes through.`}
        actions={
          <>
            {payPage ? (
              <Button full size="lg" variant="accent" label="Open the payment page" onPress={() => void finishPaying(payPage)} />
            ) : (
              <Button full size="lg" variant="accent" label="Check now" loading={isChecking} onPress={() => void again()} />
            )}
            <Button full size="lg" variant="outline" label="View your orders" onPress={openOrders} />
            <Button full variant="ghost" label="I'm not paying for this" loading={isCancelling} onPress={() => void giveUp()} />
          </>
        }
      >
        <PurchaseProgress events={order.timeline} />
      </ResultView>
    );
  }

  const expired = outcome === "expired";
  return (
    <ResultView
      tone="warning"
      title={expired ? "Payment window closed" : "Payment not completed"}
      message={
        expired
          ? "The time to pay for this order ran out, so it was closed and nothing was charged. If money does leave your account, we refund it in full."
          : verified.message || "Your payment didn't go through, and you haven't been charged."
      }
      actions={
        <>
          {order.source === "buy_now" && order.items[0] ? (
            // It never went through the cart, so the way to try again is its own page.
            <Button
              full
              size="lg"
              variant="accent"
              label="Back to the product"
              onPress={() => router.dismissTo({ pathname: "/(root)/screens/[id]", params: { id: order.items[0].product_id } })}
            />
          ) : (
            <Button full size="lg" variant="accent" label="Back to cart" onPress={() => router.replace("/(root)/(tabs)/cart")} />
          )}
          <Button full size="lg" variant="outline" label="View your orders" onPress={openOrders} />
        </>
      }
    >
      <PurchaseProgress events={order.timeline} stopped />
    </ResultView>
  );
}
