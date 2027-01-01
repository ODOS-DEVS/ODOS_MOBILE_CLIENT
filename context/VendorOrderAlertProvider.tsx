import VendorOrderAlertOverlay from "@/components/vendor/VendorOrderAlertOverlay";
import { formatMoney } from "@/components/ui/formatMoney";
import { useAuth } from "@/context/AuthContext";
import { CONNECTION_RESUMED, useRealtime } from "@/context/RealtimeContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { acknowledgeVendorOrderOnServer, vendorOrderFromEvent } from "@/services/vendorOrdersService";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import { playVendorOrderAlertEffects } from "@/utils/vendorOrderAlertEffects";
import { emitVendorOrderAlert, subscribeVendorOrderAlerts, type VendorOrderAlertPayload } from "@/utils/vendorOrderAlertBus";
import {
  acknowledgeVendorOrder,
  cancelVendorOrderReminders,
  findDueForegroundReminders,
  scheduleVendorOrderReminders,
  syncVendorOrderReminderState,
  vendorOrderAlertToPayload,
} from "@/utils/vendorOrderReminders";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

export function triggerVendorOrderAlert(payload: VendorOrderAlertPayload) {
  emitVendorOrderAlert(payload);
}

export { cancelVendorOrderReminders };

const SHOWN_MS = { new: 45_000, reminder: 60_000 };
const SCAN_MS = 30_000;
/** An order known for longer than this is being updated, not arriving. */
const NEW_FOR_MS = 30_000;

function wantsOrderAlerts(user: ReturnType<typeof useAuth>["user"]) {
  return Boolean(
    user?.roles?.includes("vendor") &&
      user.allow_notifications &&
      (user.vendor_notify_orders ?? user.vendor_order_notifications ?? false),
  );
}

/**
 * Keeps the shop's orders up to date wherever the seller is in the app, and speaks up when one
 * arrives or has been left waiting.
 */
export function VendorOrderAlertProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { subscribe } = useRealtime();
  const { session } = useVendorSession();
  const token = session.accessToken;
  const userId = user?.id ?? null;
  const isVendor = Boolean(user?.roles?.includes("vendor"));
  const alertsOn = wantsOrderAlerts(user);
  const [alert, setAlert] = useState<VendorOrderAlertPayload | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const knownSince = useRef(new Map<string, number>());

  const dismiss = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
    setAlert(null);
  }, []);
  useEffect(() => dismiss, [dismiss]);

  // One shop's orders must not be there for the next person to sign in.
  useEffect(() => {
    const known = knownSince.current;
    return () => {
      useVendorOrdersStore.getState().clear();
      known.clear();
      dismiss();
    };
  }, [dismiss, userId]);

  useEffect(
    () =>
      useVendorOrdersStore.subscribe((state, before) => {
        if (state.byId === before.byId) return;
        for (const id of Object.keys(state.byId)) {
          if (!knownSince.current.has(id)) knownSince.current.set(id, Date.now());
        }
      }),
    [],
  );

  useEffect(
    () =>
      subscribeVendorOrderAlerts((payload) => {
        if (!alertsOn) return;
        const reminder = payload.kind === "reminder";
        const since = knownSince.current.get(payload.orderId);
        if (!reminder && since && Date.now() - since > NEW_FOR_MS) return;

        const items = `${payload.productCount} ${payload.productCount === 1 ? "item" : "items"}`;
        void playVendorOrderAlertEffects({
          title: reminder ? `Order ${payload.orderNumber} is still waiting` : "New order on ODOS",
          body: `${payload.orderNumber}, ${items}, ${formatMoney(payload.totalAmount)}`,
          isReminder: reminder,
        });
        if (!reminder) void scheduleVendorOrderReminders(payload);

        setAlert(payload);
        if (hideTimer.current) clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(dismiss, SHOWN_MS[reminder ? "reminder" : "new"]);
      }),
    [alertsOn, dismiss],
  );

  useEffect(() => {
    if (!isVendor || !token) return;
    const store = useVendorOrdersStore.getState;
    let counting: ReturnType<typeof setTimeout> | undefined;

    const stopOrders = subscribe("vendor.order.updated", (event) => {
      const order = vendorOrderFromEvent(event.payload);
      if (order) store().put(order);
      // Several updates arrive together when an order moves; one count covers them.
      clearTimeout(counting);
      counting = setTimeout(() => void store().refreshSummary(token), 800);
    });

    const stopNotices = subscribe("notification.created", (event) => {
      const notice = event.payload as Record<string, unknown> | null;
      const kind = typeof notice?.kind === "string" ? notice.kind : "";
      const minutes = Number(/^vendor_order_reminder_(\d+)/.exec(kind)?.[1] ?? Number.NaN);
      const reminder = Number.isFinite(minutes);
      const orderId = notice?.route_target_id;
      if (kind === "order_cancellation_requested" && typeof orderId === "string") {
        void store().refreshOne(token, orderId).catch(() => undefined);
        return;
      }
      if ((kind !== "vendor_order_received" && !reminder) || typeof orderId !== "string") return;
      // The notice has only words in it. The order has the real count and amount.
      void store()
        .refreshOne(token, orderId)
        .then((order) =>
          triggerVendorOrderAlert({
            ...vendorOrderAlertToPayload(order),
            kind: reminder ? "reminder" : "new",
            reminderMinutes: reminder ? minutes : undefined,
          }),
        )
        // The notice is still in the shop's notifications.
        .catch(() => undefined);
    });

    return () => {
      clearTimeout(counting);
      stopOrders();
      stopNotices();
    };
  }, [isVendor, subscribe, token]);

  useEffect(() => {
    if (!isVendor || !token) return;
    const refresh = () => {
      const store = useVendorOrdersStore.getState();
      void store.refreshSummary(token);
      void store.load(token, "active");
      return store.load(token, "new");
    };
    // Nobody rang for an order that came while the connection was down. The newest speaks for them all.
    const catchUp = async () => {
      const { byId: before, queues } = useVendorOrdersStore.getState();
      const knewAll = queues.new.loaded && !queues.new.hasMore;
      await refresh();
      if (!knewAll) return;
      const { byId, queues: now } = useVendorOrdersStore.getState();
      const missed = now.new.ids.filter((id) => !before[id]).pop();
      if (missed) triggerVendorOrderAlert({ ...vendorOrderAlertToPayload(byId[missed]), kind: "new" });
    };
    void refresh();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    const stopResumed = subscribe(CONNECTION_RESUMED, () => void catchUp());
    return () => {
      listener.remove();
      stopResumed();
    };
  }, [isVendor, subscribe, token]);

  useEffect(() => {
    if (!alertsOn) return;
    const scan = async () => {
      const orders = Object.values(useVendorOrdersStore.getState().byId);
      await syncVendorOrderReminderState(orders);
      (await findDueForegroundReminders(orders)).forEach(triggerVendorOrderAlert);
    };
    const timer = setInterval(() => void scan(), SCAN_MS);
    return () => clearInterval(timer);
  }, [alertsOn]);

  const markSeen = useCallback(
    (payload: VendorOrderAlertPayload) => {
      void acknowledgeVendorOrder(payload.orderId);
      // The phone has gone quiet already. The server's own reminders stop when it hears.
      if (token) void acknowledgeVendorOrderOnServer(token, payload.orderId).catch(() => undefined);
    },
    [token],
  );

  return (
    <>
      {children}
      <VendorOrderAlertOverlay alert={alert} onDismiss={dismiss} onSeen={markSeen} />
    </>
  );
}
