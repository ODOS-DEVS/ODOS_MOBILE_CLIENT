/**
 * How many products a row on Home shows: a full shelf of eight, or four. The
 * grid is two across on a phone and four on a tablet, so both fill their last
 * line. Fewer than four are shown as they are.
 *
 * `limit` is the cap set in the admin's layout. It can shorten the shelf, never
 * lengthen it.
 */
export const FULL_SHELF = 8;
export const ONE_ROW = 4;
export const MARKETS_SHOWN = 5;

export function shelfCount(available: number, limit?: number | null): number {
  const cap = Math.min(available, limit && limit > 0 ? limit : FULL_SHELF, FULL_SHELF);
  if (cap >= FULL_SHELF) return FULL_SHELF;
  return Math.min(cap, ONE_ROW);
}

export function shelf<T>(items: readonly T[], limit?: number | null): T[] {
  return items.slice(0, shelfCount(items.length, limit));
}

/** Puts what an administrator picked first, in their order, and leaves the rest as they were. */
export function pinned<T>(items: readonly T[], ids: readonly string[], idOf: (item: T) => string): T[] {
  if (!ids.length) return [...items];
  const first = ids.map((id) => items.find((item) => idOf(item) === id)).filter((item): item is T => item !== undefined);
  return [...first, ...items.filter((item) => !first.includes(item))];
}

/** The posters at the top of Home take this many campaigns; the "On now" row starts after them. */
export const CAMPAIGN_POSTERS = 2;
