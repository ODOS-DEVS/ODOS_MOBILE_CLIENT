import type { AuthUser } from "@/types/auth";
import { normalizeAuthUser } from "@/types/auth";
import * as SecureStore from "expo-secure-store";

/** Who was logged in last, so opening the app without a connection still knows them. */
const KEY = "odos_known_user";

export async function readKnownUser(): Promise<AuthUser | null> {
  try {
    const saved: unknown = JSON.parse((await SecureStore.getItemAsync(KEY)) ?? "null");
    if (!saved || typeof saved !== "object" || !("id" in saved) || !saved.id) return null;
    return normalizeAuthUser(saved as Record<string, unknown>);
  } catch {
    return null;
  }
}

export async function rememberUser(user: AuthUser | null) {
  try {
    if (!user) return await SecureStore.deleteItemAsync(KEY);
    // A photo kept as text is far too big for the secure store.
    const avatar_url = user.avatar_url?.startsWith("data:") ? null : user.avatar_url;
    await SecureStore.setItemAsync(KEY, JSON.stringify({ ...user, avatar_url }), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  } catch {
    // The next launch asks the server instead.
  }
}
