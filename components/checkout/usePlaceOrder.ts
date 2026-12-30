import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useProfile } from "@/context/ProfileContext";
import { createCheckoutSessionRequest, createWalletCheckoutRequest } from "@/services/checkoutService";
import { useDeliveryStore } from "@/stores/deliveryStore";
import type { Order, OrderPayload } from "@/types/order";
import { rememberPendingPayment } from "@/utils/pendingPayment";
import { readReturnParams } from "@/utils/paymentReturn";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";

export type Refusal = {
  message: string;
  /** The request never got an answer, so the message is ours and not the server's. */
  offline: boolean;
};

const refusalFrom = (error: unknown, offline: string): Refusal =>
  // fetch throws a TypeError when it could not reach the server at all.
  error instanceof Error && error.name !== "TypeError"
    ? { message: error.message, offline: false }
    : { message: offline, offline: true };

/** After an order is paid: takes what was bought out of the cart and forgets the choices made for it. */
export function useAfterPurchase() {
  const { dropBought } = useCart();
  const { clearCheckoutSelection, setCheckoutVoucherCode, refreshProfileData } = useProfile();
  const resetDeliveryMethod = useDeliveryStore((state) => state.resetDeliveryMethod);
  return useCallback(
    (order: Order) => {
      if (order.source === "cart") dropBought(order.items);
      clearCheckoutSelection();
      setCheckoutVoucherCode(null);
      resetDeliveryMethod();
      void refreshProfileData();
    },
    [clearCheckoutSelection, dropBought, refreshProfileData, resetDeliveryMethod, setCheckoutVoucherCode],
  );
}

export function usePlaceOrder() {
  const { accessToken } = useAuth();
  const afterPurchase = useAfterPurchase();
  const [isPlacing, setIsPlacing] = useState(false);

  /** Resolves to why the order was refused, or null when it went ahead. */
  const place = useCallback(
    async (order: OrderPayload): Promise<Refusal | null> => {
      if (!accessToken) return { message: "Log in again to place this order.", offline: false };
      const fromWallet = order.payment_type === "wallet";
      setIsPlacing(true);
      try {
        if (fromWallet) {
          const { order: placed } = await createWalletCheckoutRequest(accessToken, order);
          afterPurchase(placed);
          router.replace({ pathname: "/(root)/screens/order-success", params: { orderId: placed.id } });
          return null;
        }

        const back = Linking.createURL("/payments/return");
        const session = await createCheckoutSessionRequest(accessToken, { ...order, callback_url: back, cancel_url: back });
        // Noted before leaving the app, so the payment can be found again if nobody comes back this way.
        rememberPendingPayment(session.reference, "order", session.order_id, session.authorization_url);
        const result = await WebBrowser.openAuthSessionAsync(session.authorization_url, back).catch(() => null);
        router.replace({
          pathname: "/payments/return",
          params: {
            // The page may come back without saying which payment it was.
            orderId: session.order_id,
            reference: session.reference,
            ...(result?.type === "success" ? readReturnParams(result.url) : {}),
          },
        });
        return null;
      } catch (error) {
        return refusalFrom(
          error,
          fromWallet
            ? "The connection dropped, so we can't tell if your order went through. Check your orders before you try again."
            : "We couldn't start your payment. Check your connection and try again.",
        );
      } finally {
        setIsPlacing(false);
      }
    },
    [accessToken, afterPurchase],
  );

  return { place, isPlacing };
}
