import { ACCESS_TOKEN_STORAGE_KEY } from "@/constants/auth";
import { currentKey, isRetired } from "@/services/sessionKeys";
import * as SecureStore from "expo-secure-store";

/** The key requests go out with, for code that runs outside React. Null when logged out. */
export async function getAuthToken(): Promise<string | null> {
  const held = currentKey();
  if (held) return held;
  const stored = await SecureStore.getItemAsync(ACCESS_TOKEN_STORAGE_KEY).catch(() => null);
  return stored && !isRetired(stored) ? stored : null;
}
