/**
 * How long a job takes, in the words people use. Minutes are stored because the
 * free times are worked out from them; nobody says "480 minutes".
 */

export type DurationChoice = { label: string; minutes: number | null };

export const DURATION_CHOICES: DurationChoice[] = [
  { label: "About 30 minutes", minutes: 30 },
  { label: "About an hour", minutes: 60 },
  { label: "About 2 hours", minutes: 120 },
  { label: "Half a day", minutes: 240 },
  { label: "A full day", minutes: 480 },
  { label: "Two days", minutes: 960 },
  { label: "Depends on the job", minutes: null },
];

export const HOUR = 60;

/** What a trade means by "a day": eight working hours. A form that asks in days must multiply by this too. */
export const WORKING_DAY = 480;

/** A length in plain words, rounded where the list has no name for it. */
export function formatDuration(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || minutes <= 0) {
    return "Depends on the job";
  }

  const exact = DURATION_CHOICES.find((choice) => choice.minutes === minutes);
  if (exact) return exact.label;

  if (minutes < HOUR) return `About ${minutes} minutes`;
  if (minutes < WORKING_DAY) {
    const hours = Math.round(minutes / HOUR);
    return hours === 1 ? "About an hour" : `About ${hours} hours`;
  }

  const days = Math.round(minutes / WORKING_DAY);
  return days === 1 ? "A full day" : `About ${days} days`;
}

/** A length as it is typed in a form. */
export type DurationDraft = { text: string; unit: "hours" | "days" };

export const durationDraft = (minutes: number | null | undefined): DurationDraft =>
  !minutes
    ? { text: "", unit: "hours" }
    : minutes % WORKING_DAY === 0
      ? { text: String(minutes / WORKING_DAY), unit: "days" }
      : { text: String(Math.round((minutes / HOUR) * 100) / 100), unit: "hours" };

/** Minutes, null when left empty, or undefined when what was typed isn't a length of time. */
export function durationMinutes({ text, unit }: DurationDraft): number | null | undefined {
  const typed = text.trim().replace(",", ".");
  if (!typed) return null;
  const value = Number(typed);
  if (!/^\d*\.?\d+$/.test(typed) || !(value > 0)) return undefined;
  return Math.round(value * (unit === "days" ? WORKING_DAY : HOUR));
}
