/**
 * How Home is arranged, set by an administrator and shared with the website.
 * Keep the rules here the same as the website's `libs/homepage-layout.ts`, so
 * one saved layout gives both the same order.
 */

/** Every section this app can draw, in its built-in order. */
export const SECTION_KEYS = [
  "hero",
  "categories",
  "deals",
  "promo_banners",
  "stores",
  "campaigns",
  "feed",
  "recently_viewed",
  "new_arrivals",
  "services",
  "markets",
  "how_it_works",
  "faq",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export type HomeSectionConfig = {
  key: SectionKey;
  enabled: boolean;
  /** Null means "use the wording this component ships with". */
  title: string | null;
  subtitle: string | null;
  limit: number | null;
  featured: string[];
};

export type HomeLayout = {
  sections: HomeSectionConfig[];
  /** Nothing has been published, so this is the built-in order. */
  isDefault: boolean;
};

type SectionRead = {
  key?: unknown;
  enabled?: unknown;
  title?: unknown;
  subtitle?: unknown;
  limit?: unknown;
  featured?: unknown;
};

type LayoutRead = { sections?: unknown; is_default?: unknown };

const KNOWN = new Set<string>(SECTION_KEYS);

/** Used when the server has no usable layout. */
export function defaultLayout(): HomeLayout {
  return {
    sections: SECTION_KEYS.map((key) => ({
      key,
      enabled: true,
      title: null,
      subtitle: null,
      limit: null,
      featured: [],
    })),
    isDefault: true,
  };
}

const text = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
};

/**
 * Turns whatever arrived into something safe to draw. Every field is checked: a
 * wrong type here would be a blank Home. Keys this build does not know are
 * dropped, and keys the layout never mentions are added, because phones and the
 * server update at different times.
 */
export function normaliseLayout(raw: unknown): HomeLayout {
  if (!raw || typeof raw !== "object") return defaultLayout();

  const payload = raw as LayoutRead;
  const rows = Array.isArray(payload.sections) ? (payload.sections as SectionRead[]) : [];

  const sections: HomeSectionConfig[] = [];
  const seen = new Set<string>();

  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const key = typeof row.key === "string" ? row.key : "";
    if (!KNOWN.has(key) || seen.has(key)) continue;
    seen.add(key);

    const limit =
      typeof row.limit === "number" && Number.isFinite(row.limit) && row.limit > 0
        ? Math.floor(row.limit)
        : null;

    sections.push({
      key: key as SectionKey,
      // Anything that is not an explicit `false` is on. A missing flag on a
      // section somebody added by hand should show it, not hide it.
      enabled: row.enabled !== false,
      title: text(row.title),
      subtitle: text(row.subtitle),
      limit,
      featured: Array.isArray(row.featured)
        ? row.featured.filter((item): item is string => typeof item === "string" && item.trim() !== "")
        : [],
    });
  }

  // A section newer than the saved layout goes between its built-in neighbours
  // if they still sit side by side, and last if they were moved apart.
  const stored = sections.map((section) => section.key as string);
  SECTION_KEYS.forEach((key, index) => {
    if (seen.has(key)) return;
    const row: HomeSectionConfig = { key, enabled: true, title: null, subtitle: null, limit: null, featured: [] };
    const before = SECTION_KEYS[index - 1];
    const after = SECTION_KEYS[index + 1];
    const at = before ? stored.indexOf(before) : -1;
    const slot =
      at >= 0 && stored[at + 1] === after ? sections.findIndex((section) => section.key === before) + 1 : sections.length;
    sections.splice(slot, 0, row);
    seen.add(key);
  });

  // Everything switched off would be an empty Home.
  if (!sections.some((section) => section.enabled)) return defaultLayout();

  return { sections, isDefault: payload.is_default === true };
}
