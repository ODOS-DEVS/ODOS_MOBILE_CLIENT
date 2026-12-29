/** Days and times as a booking shows them. Days are the phone's own, never UTC's. */

const two = (value: number) => String(value).padStart(2, "0");

export const isoDay = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

/** Midday, so no clock change can move it to the day before. */
export const fromDay = (day: string) => new Date(`${day}T12:00:00`);

/** `count` days from today, as YYYY-MM-DD. */
export function nextDays(count: number, from = new Date()): string[] {
  return Array.from({ length: count }, (_, index) => isoDay(new Date(from.getFullYear(), from.getMonth(), from.getDate() + index, 12)));
}

export function dayLabel(day: string, now = new Date()): string {
  const [today, tomorrow] = nextDays(2, now);
  if (day === today) return "Today";
  if (day === tomorrow) return "Tomorrow";
  return fromDay(day).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** "Tue 5 Jan, 14:00". */
export function whenLabel(iso: string): string {
  return `${new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}, ${timeLabel(iso)}`;
}

/** "Tuesday 5 January 2027". */
export const longDay = (iso: string) =>
  (iso.length === 10 ? fromDay(iso) : new Date(iso)).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const LONGEST = 90;

/** Every day this provider can be booked on, from the first one their notice allows. */
export function bookableDays(leadTimeHours: number, maxAdvanceDays: number, now = new Date()): string[] {
  const first = isoDay(new Date(now.getTime() + Math.max(0, leadTimeHours) * 3_600_000));
  return nextDays(Math.min(Math.max(1, maxAdvanceDays), LONGEST) + 1, now).filter((day) => day >= first);
}
