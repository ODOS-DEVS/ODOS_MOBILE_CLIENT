const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const read = (iso?: string | null) => {
  const date = iso ? new Date(iso) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

/** "24 Dec 2026", or nothing when there is no date to show. */
export function onDay(iso?: string | null): string {
  const date = read(iso);
  return date ? `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}` : "";
}

/** "24 Dec", for a line with little room. */
export function onShortDay(iso?: string | null): string {
  const date = read(iso);
  return date ? `${date.getDate()} ${MONTHS[date.getMonth()]}` : "";
}

/** "24 Dec 2026, 14:23". */
export function onDayAt(iso?: string | null): string {
  const date = read(iso);
  if (!date) return "";
  const two = (value: number) => String(value).padStart(2, "0");
  return `${onDay(iso)}, ${two(date.getHours())}:${two(date.getMinutes())}`;
}
