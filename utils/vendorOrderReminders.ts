import type { VendorOrderAlertPayload } from "@/utils/vendorOrderAlertBus";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import { Platform } from "react-native";

/** What a reminder needs to know about an order, whichever store it came from. */
type RemindableOrder = {
  id: string;
  orderNumber: string;
  status: string;
  productCount: number;
  totalAmount: number;
  customerName?: string | null;
};

const STORAGE_KEY = "odos_vendor_order_reminder_state_v1";
const REMINDER_TIERS_MINUTES = [5, 15, 30, 45] as const;
const isExpoGo = Constants.appOwnership === "expo";

type ReminderState = Record<
  string,
  {
    firstSeenAt: number;
    sentTiers: number[];
    acknowledgedAt?: number;
  }
>;

const ACK_STORAGE_KEY = "odos_vendor_order_acknowledged_v1";
let notificationOpsChain: Promise<void> = Promise.resolve();
const pendingNotificationCancels = new Set<string>();

function runSerializedNotificationOp<T>(operation: () => Promise<T>): Promise<T> {
  const next = notificationOpsChain.then(operation, operation);
  notificationOpsChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

// Past these the order is packed, and what happens next depends on the rider.
const NEEDS_ACTION = new Set(["pending", "confirmed", "processing"]);

async function readState(): Promise<ReminderState> {
  try {
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    return JSON.parse(raw) as ReminderState;
  } catch {
    return {};
  }
}

async function writeState(state: ReminderState) {
  try {
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Best-effort persistence.
  }
}

function reminderNotificationId(orderId: string, minutes: number) {
  return `vendor-order-reminder-${orderId}-${minutes}`;
}

async function cancelReminderNotifications(orderId: string) {
  if (isExpoGo || Platform.OS === "web") {
    return;
  }

  if (pendingNotificationCancels.has(orderId)) {
    return;
  }

  pendingNotificationCancels.add(orderId);

  try {
    await runSerializedNotificationOp(async () => {
      const Notifications = await import("expo-notifications");
      await Promise.all(
        REMINDER_TIERS_MINUTES.map((minutes) =>
          Notifications.cancelScheduledNotificationAsync(
            reminderNotificationId(orderId, minutes),
          ).catch(() => undefined),
        ),
      );
    });
  } finally {
    pendingNotificationCancels.delete(orderId);
  }
}

export async function acknowledgeVendorOrder(orderId: string) {
  await cancelVendorOrderReminders(orderId);

  const state = await readState();
  if (state[orderId]) {
    state[orderId].acknowledgedAt = Date.now();
    await writeState(state);
  }

  try {
    const existing = await SecureStore.getItemAsync(ACK_STORAGE_KEY);
    const acknowledged = existing ? (JSON.parse(existing) as string[]) : [];
    if (!acknowledged.includes(orderId)) {
      acknowledged.push(orderId);
      await SecureStore.setItemAsync(ACK_STORAGE_KEY, JSON.stringify(acknowledged));
    }
  } catch {
    // Best-effort local acknowledge marker.
  }
}

export async function isVendorOrderAcknowledgedLocally(orderId: string) {
  try {
    const state = await readState();
    if (state[orderId]?.acknowledgedAt) {
      return true;
    }
    const existing = await SecureStore.getItemAsync(ACK_STORAGE_KEY);
    if (!existing) {
      return false;
    }
    return (JSON.parse(existing) as string[]).includes(orderId);
  } catch {
    return false;
  }
}

export async function scheduleVendorOrderReminders(payload: VendorOrderAlertPayload) {
  if (isExpoGo || Platform.OS === "web") {
    return;
  }

  const state = await readState();
  state[payload.orderId] = {
    firstSeenAt: Date.now(),
    sentTiers: [],
  };
  await writeState(state);

  try {
    await runSerializedNotificationOp(async () => {
      const Notifications = await import("expo-notifications");

      for (const minutes of REMINDER_TIERS_MINUTES) {
        await Notifications.scheduleNotificationAsync({
        identifier: reminderNotificationId(payload.orderId, minutes),
        content: {
          title:
            minutes >= 30
              ? `Order ${payload.orderNumber} is running late`
              : `Order ${payload.orderNumber} is waiting`,
          body: `It has been waiting ${minutes} minutes. Open it to take the next step.`,
          sound: "vendor_order.wav",
          priority: Notifications.AndroidNotificationPriority.MAX,
          data: {
            type: "vendor_order_reminder",
            routeType: "vendor_order",
            routeTargetId: payload.orderId,
            orderId: payload.orderId,
            orderNumber: payload.orderNumber,
            productCount: payload.productCount,
            totalAmount: payload.totalAmount,
            reminderMinutes: minutes,
            alertKind: "reminder",
          },
          ...(Platform.OS === "android" ? { channelId: "vendor-orders" } : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: minutes * 60,
        },
      });
      }
    });
  } catch {
    // Scheduled reminders are best-effort on this device.
  }
}

export async function cancelVendorOrderReminders(orderId: string) {
  const state = await readState();
  delete state[orderId];
  await writeState(state);
  await cancelReminderNotifications(orderId);
}

/** After this long a reminder is no use to anyone, whether or not its order was seen again. */
const FORGET_AFTER_MS = 24 * 60 * 60 * 1000;

/** Drops reminders for orders that have moved on. Only some orders are loaded, so an unknown one keeps its own. */
export async function syncVendorOrderReminderState(orders: RemindableOrder[]) {
  const finished = new Set(orders.filter((order) => !NEEDS_ACTION.has(order.status)).map((order) => order.id));
  const state = await readState();
  const stale = Object.keys(state).filter(
    (orderId) => finished.has(orderId) || Date.now() - state[orderId].firstSeenAt > FORGET_AFTER_MS,
  );
  if (stale.length === 0) return;
  for (const orderId of stale) delete state[orderId];
  await writeState(state);
  for (const orderId of stale) await cancelReminderNotifications(orderId);
}

export async function findDueForegroundReminders(
  orders: RemindableOrder[],
): Promise<VendorOrderAlertPayload[]> {
  const now = Date.now();
  const state = await readState();
  const due: VendorOrderAlertPayload[] = [];

  for (const order of orders) {
    if (!NEEDS_ACTION.has(order.status)) {
      continue;
    }

    const entry = state[order.id];
    if (!entry || entry.acknowledgedAt) {
      continue;
    }

    const ageMinutes = (now - entry.firstSeenAt) / 60_000;

    for (const minutes of REMINDER_TIERS_MINUTES) {
      if (ageMinutes < minutes || entry.sentTiers.includes(minutes)) {
        continue;
      }

      entry.sentTiers.push(minutes);
      due.push({
        orderId: order.id,
        orderNumber: order.orderNumber,
        productCount: order.productCount,
        totalAmount: order.totalAmount,
        customerName: order.customerName,
        kind: "reminder",
        reminderMinutes: minutes,
      });
      break;
    }
  }

  await writeState(state);
  return due;
}

export function vendorOrderAlertToPayload(order: RemindableOrder): VendorOrderAlertPayload {
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    productCount: order.productCount,
    totalAmount: order.totalAmount,
    customerName: order.customerName,
    kind: "new",
  };
}
