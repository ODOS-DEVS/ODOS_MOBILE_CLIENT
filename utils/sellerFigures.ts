/** Change since the period before, as "+12%". Null when there was nothing to compare with. */
export function changeSince(current: number | null | undefined, previous: number | null | undefined) {
  if (current == null || previous == null || previous <= 0) return null;
  const change = (current - previous) / previous;
  // Ten times or more reads better as a multiple than as a four-digit percentage.
  if (change >= 9) return { label: `×${Math.round(change + 1)}`, direction: 1 as const };
  const percent = Math.round(change * 100);
  if (percent === 0) return { label: "0%", direction: 0 as const };
  return { label: `${percent > 0 ? "+" : "−"}${Math.abs(percent)}%`, direction: percent > 0 ? (1 as const) : (-1 as const) };
}

export const share = (part: number, whole: number, digits = 0) => (whole > 0 ? `${((part / whole) * 100).toFixed(digits)}%` : "0%");

export function minutesInWords(minutes: number) {
  if (minutes < 1) return "Under a minute";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = minutes / 60;
  if (hours < 48) return `${hours < 10 ? hours.toFixed(1).replace(/\.0$/, "") : Math.round(hours)} hr`;
  return `${Math.round(hours / 24)} days`;
}

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const PERIODS = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
] as const;

export const periodDays = { "7d": 7, "30d": 30, "90d": 90 } as const;

export const plural = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString("en-GH")} ${count === 1 ? one : many}`;

/** The whole currency's worth of precision is noise on an axis: "1.2k" rather than "1,204.50". */
export function shortNumber(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(Math.round(value));
}

/** The year is left off while it is this year. */
export function longDay(iso: string) {
  const day = new Date(iso);
  const thisYear = day.getFullYear() === new Date().getFullYear();
  return day.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: thisYear ? undefined : "numeric" });
}
