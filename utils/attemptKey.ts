/** Long enough to check and try again, short enough that buying the same things later is a new order. */
const SAME_TRY_MS = 10 * 60_000;

let last: { body: string; key: string; at: number } | null = null;

/**
 * Names a request so ODOS knows a second try from a second order. The same request
 * keeps its name until it is answered, even when the page was left in between.
 */
export function attemptKey(request: unknown): string {
  const body = JSON.stringify(request);
  if (!last || last.body !== body || Date.now() - last.at > SAME_TRY_MS) {
    last = { body, key: `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`, at: Date.now() };
  }
  return last.key;
}

/** It was answered, so asking for the same again is meant. */
export function attemptAnswered() {
  last = null;
}
