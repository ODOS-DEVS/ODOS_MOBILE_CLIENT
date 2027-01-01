import { readDevice, writeDevice } from "@/utils/deviceStorage";
import { create } from "zustand";

/** Short lists that belong to this phone, not to an account. */

function saved<T>(key: string, keep: (item: unknown) => item is T): T[] {
  try {
    const value: unknown = JSON.parse(readDevice(key) ?? "[]");
    return Array.isArray(value) ? value.filter(keep) : [];
  } catch {
    return [];
  }
}

function deviceList<T>(key: string, most: number, idOf: (item: T) => string, keep: (item: unknown) => item is T) {
  const useList = create<{ items: T[] }>(() => ({ items: saved(key, keep) }));
  const put = (items: T[]) => {
    useList.setState({ items });
    writeDevice(key, items.length ? JSON.stringify(items) : null);
  };
  return {
    useItems: () => useList((state) => state.items),
    /** To the front, and once only. */
    add: (item: T) => put([item, ...useList.getState().items.filter((other) => idOf(other) !== idOf(item))].slice(0, most)),
    remove: (id: string) => put(useList.getState().items.filter((other) => idOf(other) !== id)),
    clear: () => put([]),
  };
}

/** No price: it would be out of date by the time it was read. */
export type ViewedProduct = { id: string; title: string; imageUrl?: string; imageKey?: string };

export const recentlyViewed = deviceList<ViewedProduct>(
  "odos-recently-viewed",
  12,
  (item) => item.id,
  (item): item is ViewedProduct => Boolean(item && typeof (item as ViewedProduct).id === "string" && (item as ViewedProduct).title),
);

const recentSearches = deviceList<string>(
  "odos-recent-searches",
  6,
  (term) => term.toLowerCase(),
  (item): item is string => typeof item === "string" && item.trim() !== "",
);

export const searchHistory = {
  ...recentSearches,
  add: (term: string) => {
    const tidy = term.trim().replace(/\s+/g, " ");
    if (tidy.length > 1) recentSearches.add(tidy);
  },
  remove: (term: string) => recentSearches.remove(term.toLowerCase()),
};
