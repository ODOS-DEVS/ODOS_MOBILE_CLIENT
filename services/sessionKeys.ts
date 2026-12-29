/**
 * The key this phone is logged in with, and the ones it has given up.
 *
 * Kept outside React because every request has to ask, including those started
 * by a screen that still remembers an old key.
 */
let current: string | null = null;
const retired = new Set<string>();

export const currentKey = () => current;

export function holdKey(token: string | null) {
  current = token;
}

/** From here on nothing leaves the phone with this key. */
export function retireKey(token: string) {
  retired.add(token);
  if (current === token) current = null;
}

export const isRetired = (token: string) => retired.has(token);
