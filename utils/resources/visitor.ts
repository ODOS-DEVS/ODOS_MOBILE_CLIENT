import * as SecureStore from "expo-secure-store";

/**
 * A random id for this phone, so a view or a "was this helpful?" answer from
 * someone who is signed out counts once. Nothing about the person goes into it.
 */
const KEY = "odos_resource_visitor";

let pending: Promise<string> | null = null;

const fresh = () =>
  Array.from({ length: 24 }, () => Math.floor(Math.random() * 36).toString(36)).join("");

export function visitorId(): Promise<string> {
  pending ??= (async () => {
    try {
      const kept = await SecureStore.getItemAsync(KEY);
      if (kept && /^[a-z0-9-]{16,64}$/i.test(kept)) return kept;
      const id = fresh();
      await SecureStore.setItemAsync(KEY, id);
      return id;
    } catch {
      return fresh();
    }
  })();
  return pending;
}
