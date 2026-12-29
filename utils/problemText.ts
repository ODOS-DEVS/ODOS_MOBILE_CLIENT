import { ApiError } from "@/services/apiClient";

/** What to tell someone when an action failed: the API's own reason, or `fallback` for a lost connection. */
export function problemText(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.message.trim() ? error.message : fallback;
}
