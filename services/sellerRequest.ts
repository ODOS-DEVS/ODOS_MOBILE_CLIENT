import { parseApiErrorMessage } from "@/services/apiClient";
import type { VendorSessionContext } from "@/types/vendor";

export async function parseResponse<T>(response: Response) {
  let payload: T | null = null;
  try {
    payload = (await response.json()) as T;
  } catch {
    payload = null;
  }
  return payload;
}

export async function parseErrorMessage(response: Response) {
  return parseApiErrorMessage(response, "We couldn't complete that request.");
}

export function buildHeaders(accessToken?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return headers;
}

function requireUserId(session: VendorSessionContext) {
  if (!session.userId) {
    throw new Error("Please sign in to continue.");
  }
}

export function requireAccessToken(session: VendorSessionContext) {
  requireUserId(session);
  if (!session.accessToken) {
    throw new Error("Please sign in to continue.");
  }
  return session.accessToken;
}

/**
 * Server-side paging for the vendor lists.
 *
 * `/vendor/products` and `/vendor/orders` have accepted `q`, `limit` and
 * `offset` all along — the app simply never sent them and pulled the whole
 * catalogue on every focus. A vendor with a few hundred listings paid for all
 * of it, every time, before a single row appeared.
 *
 * `q` goes to the server rather than filtering in memory on purpose: once a
 * list is paged, filtering locally would only ever search the rows already
 * downloaded, so a product on page 7 would be invisible to its own name.
 */
export type VendorListPage = {
  q?: string;
  limit?: number;
  offset?: number;
};

export function buildVendorListQuery({ q, limit, offset }: VendorListPage = {}) {
  const params = new URLSearchParams();
  const needle = q?.trim();
  if (needle) {
    params.set("q", needle);
  }
  if (typeof limit === "number") {
    params.set("limit", String(limit));
  }
  if (typeof offset === "number") {
    params.set("offset", String(offset));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** The most rows the seller lists give at once; asking for more is cut to this. */
export const VENDOR_MAX_PAGE = 100;
