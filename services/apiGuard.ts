import { API_BASE_URL } from "@/constants/auth";
import { currentKey, isRetired, retireKey } from "@/services/sessionKeys";

/**
 * Every request the app makes passes through here, whoever wrote it.
 *
 * - One that carries a key this phone has given up never leaves, and an answer
 *   to one sent just before is dropped, so nothing of the last person is shown.
 * - A refusal of the current key logs the phone out, once. A late refusal of an
 *   earlier key says nothing about whoever is logged in now.
 * - Nothing hangs for ever on a dead connection.
 */
export type Refusal = "ended" | "blocked";

const REQUEST_TIMEOUT_MS = 30_000;
// Photos and documents on a slow connection are slow, not stuck.
const UPLOAD_TIMEOUT_MS = 120_000;
const BLOCKED = "ACCOUNT_BLOCKED";

let onRefused: ((why: Refusal) => void) | null = null;

export function onSessionRefused(handler: ((why: Refusal) => void) | null) {
  onRefused = handler;
}

/** Both are still a TypeError, which is how screens tell a request with no answer from a refusal. */
const NO_CONNECTION = "We couldn’t reach ODOS. Check your connection and try again.";
const TOO_SLOW = "That’s taking longer than expected. Check your connection and try again.";

const SHOP_CHECK_EVERY_MS = 30_000;
let onShopRefused: (() => void) | null = null;
let shopCheckedAt = 0;

/** Told when a seller's page is refused: the shop may have been suspended since the account was read. */
export function onSellerRefused(handler: (() => void) | null) {
  onShopRefused = handler;
}

/** Named like a cancelled request, which is what it is to the screen that asked. */
class LoggedOutError extends Error {
  constructor() {
    super("You’re logged out.");
    this.name = "AbortError";
  }
}

const urlOf = (input: RequestInfo | URL) =>
  typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

function keyOf(input: RequestInfo | URL, init?: RequestInit) {
  const headers = init?.headers ?? (typeof input === "object" && "headers" in input ? input.headers : undefined);
  if (!headers) return null;
  return /^Bearer (.+)$/i.exec(new Headers(headers).get("Authorization") ?? "")?.[1] ?? null;
}

/** Deleting the account answers a wrong password with 401, which is not a refused key. */
const asksPassword = (path: string, init?: RequestInit) => path === "/account" && init?.method?.toUpperCase() === "DELETE";

export function guard(send: typeof fetch): typeof fetch {
  return async (input, init) => {
    const url = urlOf(input);
    const path = url.startsWith(API_BASE_URL) ? url.slice(API_BASE_URL.length).split("?")[0] : null;
    const key = path === null ? null : keyOf(input, init);
    // Telling the server a key is ended is the one thing a given-up key is for.
    const goodbye = path === "/auth/logout";
    if (key && !goodbye && isRetired(key)) throw new LoggedOutError();

    const isUpload = typeof FormData !== "undefined" && init?.body instanceof FormData;
    const limit = init?.signal ? null : new AbortController();
    const timer = limit ? setTimeout(() => limit.abort(), isUpload ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS) : null;
    let response: Response;
    try {
      response = await send(input, limit ? { ...init, signal: limit.signal } : init);
    } catch (error) {
      if (limit?.signal.aborted) {
        // It may have arrived and been acted on, so nobody can say it failed.
        throw new TypeError(TOO_SLOW, { cause: error });
      }
      // The phone's own words for this are for developers, and some screens show them as they are.
      if (path !== null && error instanceof Error && error.name !== "AbortError" && !init?.signal?.aborted) {
        throw new TypeError(NO_CONNECTION, { cause: error });
      }
      throw error;
    } finally {
      if (timer) clearTimeout(timer);
    }

    if (!key || goodbye) return response;
    if (isRetired(key)) throw new LoggedOutError();
    if (key === currentKey()) {
      const blocked = response.status === 403 && response.headers.get("X-Error-Code") === BLOCKED;
      const ended = response.status === 401 && !asksPassword(path ?? "", init);
      if (blocked || ended) {
        retireKey(key);
        onRefused?.(blocked ? "blocked" : "ended");
      } else if (response.status === 403 && path?.startsWith("/vendor/") && Date.now() - shopCheckedAt > SHOP_CHECK_EVERY_MS) {
        shopCheckedAt = Date.now();
        onShopRefused?.();
      }
    }
    return response;
  };
}

/** Put in place once, when the app's code loads. A reload in development starts from the real one again. */
export function installApiGuard() {
  const scope = globalThis as typeof globalThis & { odosFetch?: typeof fetch };
  scope.odosFetch ??= globalThis.fetch.bind(globalThis);
  globalThis.fetch = guard(scope.odosFetch);
}
