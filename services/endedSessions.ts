import { API_BASE_URL } from "@/constants/auth";
import { retireKey } from "@/services/sessionKeys";
import * as SecureStore from "expo-secure-store";

/**
 * Logging out has to reach the server, or the key this phone held would go on
 * working. The phone logs out at once; the key waits here until the server has
 * said it is ended, through no signal and the app being closed.
 */
const WAITING_KEY = "odos_ended_sessions";
const RETRY_MS = 15_000;
const TIMEOUT_MS = 8_000;
const KEEP = 5;

let timer: ReturnType<typeof setTimeout> | null = null;
let queue: Promise<void> = Promise.resolve();
let sending: Promise<void> | null = null;

async function waiting(): Promise<string[]> {
  try {
    const list: unknown = JSON.parse((await SecureStore.getItemAsync(WAITING_KEY)) ?? "[]");
    return Array.isArray(list) ? list.filter((token): token is string => typeof token === "string") : [];
  } catch {
    return [];
  }
}

async function keep(tokens: string[]) {
  if (!tokens.length) return SecureStore.deleteItemAsync(WAITING_KEY);
  return SecureStore.setItemAsync(WAITING_KEY, JSON.stringify(tokens), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

/** True once ODOS itself has answered. A hotel Wi-Fi's sign-in page also says 200. */
async function tell(token: string) {
  const stop = new AbortController();
  const limit = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      signal: stop.signal,
    });
    return response.ok && typeof ((await response.json()) as { message?: unknown } | null)?.message === "string";
  } catch {
    return false;
  } finally {
    clearTimeout(limit);
  }
}

/** One change to the list at a time, so two log-outs can't lose each other's key. */
function change(next: (tokens: string[]) => string[]) {
  const work = async () => keep(next(await waiting()));
  queue = queue.then(work, work);
  return queue;
}

async function sendAll() {
  if (timer) clearTimeout(timer);
  timer = null;
  let left = false;
  for (const token of await waiting()) {
    if (await tell(token)) await change((all) => all.filter((item) => item !== token)).catch(() => undefined);
    else left = true;
  }
  if (left) timer = setTimeout(() => void sendEndedSessions(), RETRY_MS);
}

/** Ends whatever is still waiting, and keeps trying while anything is left. */
export function sendEndedSessions() {
  sending ??= sendAll().finally(() => {
    sending = null;
  });
  return sending;
}

/** Keys given up before the app was last closed. The stored one may still be among them. */
export async function recallEndedSessions() {
  for (const token of await waiting()) retireKey(token);
}

/**
 * Retires the key now and writes it down before anything else is cleared, so
 * closing the app this instant can't lose it.
 */
export async function endSession(token: string) {
  retireKey(token);
  try {
    await change((all) => [...all.filter((item) => item !== token), token].slice(-KEEP));
  } catch {
    // The phone wouldn't store it. One direct try is what's left.
    void tell(token);
    return;
  }
  // A round already under way started without this key.
  void Promise.resolve(sending).then(() => sendEndedSessions());
}
