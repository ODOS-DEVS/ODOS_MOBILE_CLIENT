import { EmptyState, ErrorState } from "@/components/ui";
import { OrderDetail } from "@/components/vendor/orders/OrderDetail";
import { SellerScreen, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { useScreenIsWatched } from "@/hooks/useDeliveryTracking";
import { useRequireVendor } from "@/hooks/useRequireVendor";
import { ApiError } from "@/services/apiClient";
import { getOdosRidersEnabled } from "@/services/vendorOrdersService";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import { orderPollMs } from "@/utils/deliveryStatus";
import { vendorOrderIsOpen } from "@/utils/vendorOrderFulfillment";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";

export default function VendorOrderDetailScreen() {
  const params = useLocalSearchParams<{ orderId?: string }>();
  const orderId = params.orderId?.trim() || null;
  const { hasVendorAccess, session } = useRequireVendor();
  const token = session.accessToken;
  const order = useVendorOrdersStore((state) => (orderId ? state.byId[orderId] : undefined));
  const refreshOne = useVendorOrdersStore((state) => state.refreshOne);
  const [error, setError] = useState<unknown>(null);
  const [ridersOn, setRidersOn] = useState(false);
  const watched = useScreenIsWatched();

  const refresh = useCallback(async () => {
    if (!orderId || !token) return;
    try {
      await refreshOne(token, orderId);
      setError(null);
    } catch (problem) {
      setError(problem);
    }
  }, [orderId, refreshOne, token]);

  useEffect(() => {
    if (!token) return;
    getOdosRidersEnabled(token)
      .then(setRidersOn)
      // Without an answer the shop can still send orders out itself.
      .catch(() => undefined);
  }, [token]);

  useEffect(() => {
    if (!watched || !hasVendorAccess) return;
    const first = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(first);
  }, [hasVendorAccess, refresh, watched]);

  // Live updates arrive by socket; this covers a connection that dropped without saying so.
  const every = order ? orderPollMs([order.delivery?.status], vendorOrderIsOpen(order.status)) : false;
  useEffect(() => {
    if (!every || !watched) return;
    const timer = setInterval(() => void refresh(), every);
    return () => clearInterval(timer);
  }, [every, refresh, watched]);

  if (hasVendorAccess && order) return <OrderDetail order={order} ridersOn={ridersOn} onRefresh={refresh} />;

  const missing = !orderId || (error instanceof ApiError && [404, 422].includes(error.status));
  return (
    <SellerScreen title="Order">
      {missing ? (
        <EmptyState
          icon="package-x"
          title="Order not found"
          message="This order isn’t in your shop. It may belong to another seller."
          action={{ label: "See your orders", onPress: () => router.replace("/vendor/orders") }}
        />
      ) : error ? (
        <ErrorState error={error} title="We couldn’t load this order" onRetry={() => void refresh()} />
      ) : (
        <SellerSkeleton />
      )}
    </SellerScreen>
  );
}
