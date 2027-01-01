import { ACCESS_TOKEN_STORAGE_KEY } from "@/constants/auth";
import { useAuth } from "@/context/AuthContext";
import { CONNECTION_RESUMED, useRealtime } from "@/context/RealtimeContext";
import { useScreenIsWatched } from "@/hooks/useDeliveryTracking";
import { ApiError } from "@/services/apiClient";
import { ordersService } from "@/services/ordersService";
import type { Order, ReturnRequestPayload } from "@/types/order";
import { orderPollMs } from "@/utils/deliveryStatus";
import { isGone } from "@/utils/fetchCache";
import { isOrderLive } from "@/utils/orderState";
import { orderView, withDeliveries } from "@/utils/orderView";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useRef, useState } from "react";

export * from "@/services/checkoutService";
export type * from "@/types/order";

const byNewest = (left: Order, right: Order) =>
  new Date(right.placed_at ?? right.created_at).getTime() - new Date(left.placed_at ?? left.created_at).getTime();

/** The signed-in shopper's key, whether or not the auth context has read it back yet. */
function useToken() {
  const { accessToken } = useAuth();
  return useCallback(async () => {
    const token = accessToken || (await SecureStore.getItemAsync(ACCESS_TOKEN_STORAGE_KEY).catch(() => null));
    if (!token) throw new ApiError("Log in again to see your orders.", 401);
    return token;
  }, [accessToken]);
}

/** Every order the shopper has placed. For one order's page use `useOrder`, which is far lighter. */
export function useOrders() {
  const { user } = useAuth();
  const userId = user?.id;
  const { subscribe } = useRealtime();
  const getToken = useToken();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [isMutatingOrder, setIsMutatingOrder] = useState(false);
  const [ordersError, setOrdersError] = useState<unknown>(null);

  const refreshOrders = useCallback(async () => {
    if (!userId) {
      setOrders([]);
      setOrdersError(null);
      setIsLoadingOrders(false);
      return;
    }
    setIsLoadingOrders(true);
    try {
      setOrders(await ordersService.list(await getToken()));
      setOrdersError(null);
    } catch (error) {
      // What is already on screen stays: a lost signal must not read as "you have no orders".
      setOrdersError(error);
    } finally {
      setIsLoadingOrders(false);
    }
  }, [getToken, userId]);

  useEffect(() => {
    void refreshOrders();
  }, [refreshOrders]);

  useEffect(() => {
    if (!userId) return;
    const stopUpdates = subscribe("order.updated", (event) => {
      const next = event.payload as Order | undefined;
      if (!next?.id) return;
      setOrders((current) =>
        current.some((order) => order.id === next.id)
          ? current.map((order) => (order.id === next.id ? next : order))
          : [next, ...current].sort(byNewest),
      );
    });
    // A rider's step comes without the order.
    const stopSteps = subscribe("delivery.status_changed", () => void refreshOrders());
    const stopResumed = subscribe(CONNECTION_RESUMED, () => void refreshOrders());
    return () => {
      stopUpdates();
      stopSteps();
      stopResumed();
    };
  }, [refreshOrders, subscribe, userId]);

  const createReturnRequest = useCallback(
    async (orderId: string, payload: ReturnRequestPayload) => {
      setIsMutatingOrder(true);
      try {
        return await ordersService.createReturn(await getToken(), orderId, payload);
      } finally {
        setIsMutatingOrder(false);
      }
    },
    [getToken],
  );

  return { orders, isLoadingOrders, isMutatingOrder, ordersError, createReturnRequest, refreshOrders };
}

export type OrderErrorKind = "not_found" | "network" | null;

/**
 * One order, kept fresh while its page is on screen: live events, and a slow poll behind them for
 * when an event is missed. The poll quickens while a rider has a package.
 */
export function useOrder(orderId?: string) {
  const { user } = useAuth();
  const userId = user?.id;
  const { subscribe } = useRealtime();
  const getToken = useToken();
  const watched = useScreenIsWatched();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoadingOrder, setIsLoadingOrder] = useState(Boolean(orderId));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMutatingOrder, setIsMutatingOrder] = useState(false);
  const [orderError, setOrderError] = useState<unknown>(null);
  const orderErrorKind: OrderErrorKind = orderError === null ? null : isGone(orderError) ? "not_found" : "network";
  // Only the newest answer may land: a slow old one must not undo what came after it.
  const latest = useRef(0);

  useEffect(
    () => () => {
      latest.current = -1;
    },
    [],
  );

  const load = useCallback(async () => {
    if (!orderId || !userId) {
      setOrder(null);
      setIsLoadingOrder(false);
      return null;
    }
    const turn = ++latest.current;
    try {
      const next = await ordersService.get(await getToken(), orderId);
      if (turn !== latest.current) return next;
      setOrder(next);
      setOrderError(null);
      return next;
    } catch (error) {
      // The order already on screen stays, with its code: the signal often goes just when it's needed.
      if (turn === latest.current) {
        setOrderError(error);
      }
      return null;
    } finally {
      if (turn === latest.current) setIsLoadingOrder(false);
    }
  }, [getToken, orderId, userId]);

  const refreshOrder = useCallback(async () => {
    setIsRefreshing(true);
    try {
      return await load();
    } finally {
      setIsRefreshing(false);
    }
  }, [load]);

  // On arrival, and again whenever the reader comes back to the page.
  useEffect(() => {
    if (watched) void load();
  }, [load, watched]);

  /** An answer that names no riders: keep the ones on screen, then ask the call that does. */
  const accept = useCallback(
    (next: Order) => {
      latest.current += 1;
      setOrder((shown) => withDeliveries(next, shown));
      void load();
    },
    [load],
  );

  useEffect(() => {
    if (!userId || !orderId) return;
    const stopUpdates = subscribe("order.updated", (event) => {
      const next = event.payload as Order | undefined;
      if (next?.id === orderId) accept(next);
    });
    const stopSteps = subscribe("delivery.status_changed", (event) => {
      if ((event.payload as { order_id?: string } | undefined)?.order_id === orderId) void load();
    });
    const stopResumed = subscribe(CONNECTION_RESUMED, () => void load());
    return () => {
      stopUpdates();
      stopSteps();
      stopResumed();
    };
  }, [accept, load, orderId, subscribe, userId]);

  const pollMs = order
    ? orderPollMs(orderView(order).packages.map((p) => p.delivery?.status), isOrderLive(order))
    : false;
  useEffect(() => {
    if (!pollMs || !watched) return;
    const timer = setInterval(() => void load(), pollMs);
    return () => clearInterval(timer);
  }, [load, pollMs, watched]);

  /** Runs one change and shows its answer. The caller shows what went wrong. */
  const change = useCallback(
    async <T,>(run: (token: string, id: string) => Promise<T>, after: (answer: T) => void) => {
      if (!orderId) throw new Error("This order isn't open.");
      setIsMutatingOrder(true);
      try {
        const answer = await run(await getToken(), orderId);
        after(answer);
        return answer;
      } finally {
        setIsMutatingOrder(false);
      }
    },
    [getToken, orderId],
  );

  const confirmDelivery = useCallback(
    (packageId?: string) => change((t, id) => ordersService.confirm(t, id, packageId), accept),
    [accept, change],
  );
  const reportProblem = useCallback(
    (report: { reason: string; details?: string; packageId?: string }) =>
      change((t, id) => ordersService.reportProblem(t, id, report), accept),
    [accept, change],
  );
  const reschedule = useCallback(
    (request: { note?: string; packageId?: string }) => change((t, id) => ordersService.reschedule(t, id, request), accept),
    [accept, change],
  );
  const rateDelivery = useCallback(
    (rating: number) => change((t, id) => ordersService.rate(t, id, rating), accept),
    [accept, change],
  );
  /** Read `cancellation_status` on the answer: "requested" means someone still has to agree. */
  const cancelOrder = useCallback(
    (reasonCode: string, note: string | null) =>
      change((t, id) => ordersService.cancel(t, id, { reasonCode, note }), accept),
    [accept, change],
  );
  const createReturn = useCallback(
    (payload: ReturnRequestPayload) =>
      change((t, id) => ordersService.createReturn(t, id, payload), () => void load()),
    [change, load],
  );
  const setReceiver = useCallback(
    (name: string | null) => change((t, id) => ordersService.setReceiver(t, id, name), accept),
    [accept, change],
  );
  const setLocation = useCallback(
    (place: { latitude: number; longitude: number }) => change((t, id) => ordersService.setLocation(t, id, place), accept),
    [accept, change],
  );
  const getNewCode = useCallback(
    (packageId: string) => change((t, id) => ordersService.newCode(t, id, packageId), accept),
    [accept, change],
  );
  const removeOrder = useCallback(() => change((t, id) => ordersService.remove(t, id), () => {}), [change]);

  return {
    order,
    isLoadingOrder,
    isRefreshing,
    isMutatingOrder,
    orderError,
    orderErrorKind,
    refreshOrder,
    confirmDelivery,
    reportProblem,
    reschedule,
    rateDelivery,
    cancelOrder,
    createReturn,
    setReceiver,
    setLocation,
    getNewCode,
    removeOrder,
  };
}
