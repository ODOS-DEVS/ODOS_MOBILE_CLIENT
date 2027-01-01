import { lightTheme } from "@/constants/theme";
import { ACCESS_TOKEN_STORAGE_KEY, API_BASE_URL } from "@/constants/auth";
import { useAuth } from "@/context/AuthContext";
import {
  navigateFromPushData,
  notificationIdFromPushData,
} from "@/utils/activityNavigation";
import { syncAppBadgeCount } from "@/utils/appBadge";
import { captureError } from "@/utils/errorReporting";
import { registerPushToken } from "@/utils/pushTokenApi";
import {
  emitVendorOrderAlert,
  vendorOrderAlertFromPushData,
} from "@/utils/vendorOrderAlertBus";
import Constants from "expo-constants";
import * as Device from "expo-device";
import type { NotificationResponse } from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useRef } from "react";
import { Platform } from "react-native";

async function getAccessToken(currentToken: string | null) {
  return currentToken || (await SecureStore.getItemAsync(ACCESS_TOKEN_STORAGE_KEY));
}

async function getProjectId() {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ||
    Constants.easConfig?.projectId ||
    null
  );
}

const pushData = (data: unknown) => (data && typeof data === "object" ? (data as Record<string, unknown>) : {});

/** Best effort: the notice stays unread in the list if it doesn't get through. */
async function markRead(notificationId: string, currentToken: string | null) {
  try {
    const token = await getAccessToken(currentToken);
    if (!token) return;
    await fetch(`${API_BASE_URL}/notifications/read-state`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ keys: [notificationId] }),
    });
  } catch {
    // Nothing to tell anyone.
  }
}

async function createChannels(Notifications: typeof import("expo-notifications")) {
  await Notifications.setNotificationChannelAsync("default", {
    name: "General",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  await Notifications.setNotificationChannelAsync("vendor-orders", {
    name: "Shop orders",
    description: "High-priority alerts when a shopper places a new order.",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 400, 180, 400, 180, 600],
    lightColor: lightTheme.accent,
    sound: "vendor_order.wav",
    enableVibrate: true,
    bypassDnd: false,
  });
  await Notifications.setNotificationChannelAsync("vendor-chats", {
    name: "Shopper messages",
    description: "Alerts when a customer sends your shop a chat message.",
    importance: Notifications.AndroidImportance.HIGH,
    enableVibrate: true,
  });
  await Notifications.setNotificationChannelAsync("customer-chats", {
    name: "Shop replies",
    description: "Alerts when a shop replies to your chat message.",
    importance: Notifications.AndroidImportance.HIGH,
    enableVibrate: true,
  });
}

export function PushNotificationsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, accessToken, isHydrating } = useAuth();
  const isExpoGo = Constants.appOwnership === "expo";
  const registeredTokenRef = useRef<string | null>(null);
  const expoGoWarningShownRef = useRef(false);
  const pendingPushDataRef = useRef<Record<string, unknown> | null>(null);
  /** The last tap acted on: a cold start tells of the same one twice. */
  const openedRef = useRef<string | null>(null);

  const openPush = useCallback((data: Record<string, unknown>, token: string | null) => {
    // The page doesn't wait for this.
    const notificationId = notificationIdFromPushData(data);
    if (notificationId) void markRead(notificationId, token);
    navigateFromPushData(data);
  }, []);

  // Read by the listeners, which are set up once and outlive any one log-in.
  const sessionRef = useRef({ user, accessToken, isHydrating });
  useEffect(() => {
    sessionRef.current = { user, accessToken, isHydrating };
    const waiting = pendingPushDataRef.current;
    if (!user || !waiting) return;
    pendingPushDataRef.current = null;
    openPush(waiting, accessToken);
  }, [accessToken, isHydrating, openPush, user]);

  useEffect(() => {
    if (isExpoGo) return;
    let cancelled = false;
    const subscriptions: { remove: () => void }[] = [];

    const setUp = async () => {
      const Notifications = await import("expo-notifications");
      if (cancelled) return;

      const onTap = (response: NotificationResponse) => {
        const { request, date } = response.notification;
        const tap = `${request.identifier} ${date}`;
        if (openedRef.current === tap) return;
        openedRef.current = tap;
        // Or the phone would hand over the same tap again after a reload.
        if (Platform.OS !== "web") Notifications.clearLastNotificationResponse();

        const data = pushData(request.content.data);
        const session = sessionRef.current;
        if (session.user) openPush(data, session.accessToken);
        // Still finding out who this is. With nobody logged in it is dropped, not kept for the next person.
        else if (session.isHydrating || session.accessToken) pendingPushDataRef.current = data;
      };

      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });

      subscriptions.push(
        Notifications.addNotificationResponseReceivedListener(onTap),
        Notifications.addNotificationReceivedListener((notification) => {
          const payload = pushData(notification.request.content.data);
          if (payload.type !== "vendor_order" && payload.type !== "vendor_order_reminder") return;
          const alertPayload = vendorOrderAlertFromPushData(payload);
          if (alertPayload) emitVendorOrderAlert(alertPayload);
        }),
      );

      // The tap that started the app. Browsers have no such call, and a preview should not stop on it.
      const first = Platform.OS === "web" ? null : Notifications.getLastNotificationResponse();
      if (first) onTap(first);

      if (Platform.OS === "android") await createChannels(Notifications);
    };

    void setUp().catch((error) => captureError(error, { phase: "push listeners" }));

    return () => {
      cancelled = true;
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, [isExpoGo, openPush]);

  useEffect(() => {
    let cancelled = false;

    const register = async () => {
      if (isExpoGo) {
        if (!expoGoWarningShownRef.current) {
          console.warn(
            "Push notifications disabled in Expo Go. Use a development build for real push notifications.",
          );
          expoGoWarningShownRef.current = true;
        }
        return;
      }

      // A browser has no push address to register.
      if (Platform.OS === "web" || !user || !user.allow_notifications || !Device.isDevice) {
        return;
      }

      const Notifications = await import("expo-notifications");

      // Skip the round-trip entirely if we're already granted/denied — only the very
      // first-ever ask benefits from the delay below (no OS prompt firing over a blank
      // screen the instant login resolves), and re-checking that costs nothing.
      const currentPermission = await Notifications.getPermissionsAsync();
      if (currentPermission.status === "undetermined") {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        if (cancelled) {
          return;
        }
      }
      const projectId = await getProjectId();
      if (!projectId) {
        return;
      }

      let finalStatus = currentPermission.status;

      if (finalStatus !== "granted") {
        const requestStatus = await Notifications.requestPermissionsAsync({
          ios: {
            allowAlert: true,
            allowBadge: true,
            allowSound: true,
          },
        });
        finalStatus = requestStatus.status;
      }

      if (finalStatus !== "granted") {
        return;
      }

      const pushToken = (
        await Notifications.getExpoPushTokenAsync({
          projectId,
        })
      ).data;

      if (!pushToken || registeredTokenRef.current === pushToken) {
        return;
      }

      const token = await getAccessToken(accessToken);
      if (!token) {
        return;
      }

      const ok = await registerPushToken(token, pushToken);
      if (ok) {
        registeredTokenRef.current = pushToken;
      }
    };

    // No connection, or no push service on this phone. The next start tries again.
    void register().catch((error) => captureError(error, { phase: "push registration" }));

    return () => {
      cancelled = true;
    };
  }, [accessToken, isExpoGo, user]);

  // Logged out. The server forgets this phone's push address when it ends the
  // key, so all that is left here is what the phone itself would still show.
  useEffect(() => {
    if (accessToken || isHydrating) {
      return;
    }

    registeredTokenRef.current = null;
    pendingPushDataRef.current = null;
    void syncAppBadgeCount(0);
    if (isExpoGo || Platform.OS === "web") {
      return;
    }
    // Reminders to pack an order are planned on the phone.
    void import("expo-notifications")
      .then((Notifications) => Notifications.cancelAllScheduledNotificationsAsync())
      .catch(() => undefined);
  }, [accessToken, isExpoGo, isHydrating]);

  return <>{children}</>;
}
