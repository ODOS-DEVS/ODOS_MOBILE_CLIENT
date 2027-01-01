const HOUR = 60;
const DAY = 24 * HOUR;

const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;

/**
 * How long something has waited, the way a person says it. Minutes matter in the first
 * hours, not after a day, and after a week the hours stop mattering too.
 */
export function formatElapsed(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes < 1) return "under a minute";
  const total = Math.floor(minutes);
  if (total < HOUR) return plural(total, "minute");
  if (total < 3 * HOUR) {
    const rest = total % HOUR;
    const hours = plural(Math.floor(total / HOUR), "hour");
    return rest === 0 ? hours : `${hours} ${plural(rest, "minute")}`;
  }
  if (total < DAY) return plural(Math.floor(total / HOUR), "hour");
  const days = Math.floor(total / DAY);
  if (days < 7) {
    const hours = Math.floor((total % DAY) / HOUR);
    return hours === 0 ? plural(days, "day") : `${plural(days, "day")} ${plural(hours, "hour")}`;
  }
  if (days < 60) return plural(days, "day");
  return plural(Math.floor(days / 30), "month");
}
