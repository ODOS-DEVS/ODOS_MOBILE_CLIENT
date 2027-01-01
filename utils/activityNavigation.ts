import { noticeHref, targetFromPush } from "@/utils/notificationRoutes";
import { router, type Href } from "expo-router";

const LIST = "/(root)/screens/Notification";

/** Opens what a push is about, or the list when it names nothing. */
export function navigateFromPushData(data: Record<string, unknown>) {
  router.push((noticeHref(targetFromPush(data)) ?? LIST) as Href);
}

export function notificationIdFromPushData(data: Record<string, unknown>): string | null {
  const id = data.notificationId;
  return typeof id === "string" && id.trim() ? id.trim() : null;
}
