const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function read(iso: string | null | undefined) {
  const at = iso ? new Date(iso) : null;
  return at && !Number.isNaN(at.getTime()) ? at : null;
}

/** "5 Jul", or "5 Jul 2025" in another year. In UTC, which is Ghana's time all year. */
export function shortDay(iso: string | null | undefined): string | null {
  const at = read(iso);
  if (!at) return null;
  const day = `${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]}`;
  return at.getUTCFullYear() === new Date().getUTCFullYear() ? day : `${day} ${at.getUTCFullYear()}`;
}

/** "5 Jul, 14:05". */
export function shortDayTime(iso: string | null | undefined): string | null {
  const at = read(iso);
  return at ? `${shortDay(iso)}, ${at.toISOString().slice(11, 16)}` : null;
}
