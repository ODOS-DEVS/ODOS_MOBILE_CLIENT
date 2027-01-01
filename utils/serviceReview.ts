/**
 * Which edits send a live or paused listing back to ODOS for review: the words
 * shoppers read, and new photos. Price, length and times don't. Said before
 * saving, because the listing is hidden until it is approved again.
 */
export const REVIEWED_SERVICE_FIELDS = ["title", "summary", "description", "categoryId", "serviceAreas", "requirementsNote", "cancellationPolicy"] as const;

type ReviewedFields = Record<(typeof REVIEWED_SERVICE_FIELDS)[number], string>;

export function editTriggersReview(status: string | undefined, initial: ReviewedFields, next: ReviewedFields): boolean {
  if (status !== "active" && status !== "paused") return false;
  return REVIEWED_SERVICE_FIELDS.some((key) => (initial[key] ?? "").trim() !== (next[key] ?? "").trim());
}

/** Whether adding a photo to a listing in this state sends it back to review. */
export function photoTriggersReview(status: string | undefined): boolean {
  return status === "active" || status === "paused";
}

/** Adding a package or an extra, or changing its words. `initial` is null for a new one. */
type MenuText = { name: string; description?: string | null; inclusions?: readonly string[] };

export function menuEditTriggersReview(status: string | undefined, initial: MenuText | null, next: MenuText): boolean {
  if (status !== "active" && status !== "paused") return false;
  if (!initial) return true;
  const text = (m: MenuText) =>
    [m.name.trim(), (m.description ?? "").trim(), ...(m.inclusions ?? []).map((i) => i.trim()).filter(Boolean)].join("\n");
  return text(initial) !== text(next);
}
