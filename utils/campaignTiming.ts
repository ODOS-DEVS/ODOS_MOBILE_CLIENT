export type Timed = { secondsRemaining: number; startsAt?: string | null; endsAt?: string | null };

const day = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/**
 * How long is left, in words. The server counts the seconds, so a phone with the
 * wrong date does not show a live sale as finished.
 */
export function campaignTiming({ secondsRemaining, startsAt, endsAt }: Timed): { label: string; urgent: boolean } | null {
  if (startsAt && Date.parse(startsAt) > Date.now()) return { label: `Starts ${day(startsAt)}`, urgent: false };
  if (secondsRemaining > 0) {
    const hours = Math.floor(secondsRemaining / 3600);
    if (hours < 1) return { label: `Ends in ${Math.max(1, Math.floor(secondsRemaining / 60))} min`, urgent: true };
    if (hours < 24) return { label: hours === 1 ? "Ends in 1 hour" : `Ends in ${hours} hours`, urgent: true };
    const days = Math.floor(hours / 24);
    return { label: days === 1 ? "Ends tomorrow" : `${days} days left`, urgent: days <= 2 };
  }
  if (endsAt) return { label: `Until ${day(endsAt)}`, urgent: false };
  return null;
}
