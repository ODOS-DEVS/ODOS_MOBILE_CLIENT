import type { StoreApiItem } from "@/hooks/useCommerce";
import { buildCatalogStoresUrl, CACHE_STALE, fetchJsonCached, peekCachedJson, subscribeCacheUpdates } from "@/utils/fetchCache";
import { useEffect, useSyncExternalStore } from "react";

export type StoreMark = { name: string; verified: boolean };

/**
 * Who sells a product. The API gives a product its shop's id and nothing else, so
 * the names come from the one list of shops, shared by every card on screen.
 */
const url = buildCatalogStoresUrl({});
const marks = new Map<string, StoreMark>();
const watchers = new Set<() => void>();
let askedAt = 0;

function learn(stores: StoreApiItem[]) {
  let changed = false;
  for (const { id, title, verification_status } of stores) {
    const verified = verification_status === "verified";
    const known = marks.get(id);
    if (known?.name === title && known.verified === verified) continue;
    marks.set(id, { name: title, verified });
    changed = true;
  }
  if (changed) watchers.forEach((tell) => tell());
}

subscribeCacheUpdates((changed, data) => {
  if (changed === url) learn(data as StoreApiItem[]);
});

function ask() {
  if (Date.now() - askedAt < CACHE_STALE.stores) return;
  askedAt = Date.now();
  const cached = peekCachedJson<StoreApiItem[]>(url);
  if (cached) learn(cached);
  // A card without a shop name still sells the product, so a failure is not shown.
  fetchJsonCached<StoreApiItem[]>(url, { staleTimeMs: CACHE_STALE.stores })
    .then(learn)
    .catch(() => {
      askedAt = 0;
    });
}

const watch = (tell: () => void) => {
  watchers.add(tell);
  return () => watchers.delete(tell);
};

export function useStoreMark(storeId?: string | null): StoreMark | undefined {
  useEffect(() => {
    if (storeId) ask();
  }, [storeId]);
  const read = () => (storeId ? marks.get(storeId) : undefined);
  return useSyncExternalStore(watch, read, read);
}
