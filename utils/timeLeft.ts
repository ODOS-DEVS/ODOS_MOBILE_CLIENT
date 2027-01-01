/** "47 hours", with no "in" on the front: the sentence decides that. Null once it has passed. */
export function timeLeft(iso: string | null | undefined, now = Date.now()): string | null {
  const ms = iso ? Date.parse(iso) - now : NaN;
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const some = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 1) return some(Math.max(1, Math.floor(ms / 60_000)), "minute");
  return hours < 48 ? some(hours, "hour") : some(Math.floor(hours / 24), "day");
}
