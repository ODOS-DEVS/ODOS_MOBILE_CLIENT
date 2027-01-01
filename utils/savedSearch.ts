import type { SavedSearch, SavedSearchScope } from "@/types/shopperAlerts";

/**
 * What makes two searches the same one, and how a saved search is put back on
 * screen. The keys are the API's allow-list; anything else is not part of the
 * search. Kept in step with the website's `libs/saved-search.ts`.
 */
export const SAVED_SEARCH_FILTER_KEYS: Record<SavedSearchScope, readonly string[]> = {
  products: ["category", "subcategory", "store", "tag", "free", "sort", "min_price", "max_price"],
  services: ["category_id", "city", "min_price", "max_price", "min_rating", "sort"],
};

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined | null>;

function read(source: ParamSource, key: string): string | undefined {
  const raw = source instanceof URLSearchParams ? source.get(key) : source[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** Collapse whitespace the way the API does, so the UI and the server agree on "the same query". */
export function normaliseQuery(query: string | null | undefined): string {
  return (query ?? "").split(/\s+/).filter(Boolean).join(" ").slice(0, 120);
}

/** The filters on a results URL that belong to the saved search, sorted for stable comparison. */
export function filtersFromParams(source: ParamSource, scope: SavedSearchScope = "products"): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of SAVED_SEARCH_FILTER_KEYS[scope]) {
    const value = read(source, key);
    if (value !== undefined) out[key] = value.slice(0, 120);
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

/** True when there is something worth saving: a query, or at least one filter. */
export function isSavable(query: string | null | undefined, filters: Record<string, string>): boolean {
  return normaliseQuery(query).length > 0 || Object.keys(filters).length > 0;
}

/**
 * A comparison key matching the API's de-duplication: same scope, same query
 * ignoring case and spacing, same filters. Used to show "Saved" on a results
 * page that has already been saved.
 */
export function savedSearchKey(scope: SavedSearchScope, query: string | null | undefined, filters: Record<string, string>): string {
  const sorted = Object.entries(filters)
    .filter(([, v]) => v !== "")
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([scope, normaliseQuery(query).toLowerCase(), sorted]);
}

export function findSavedSearch(
  saved: SavedSearch[] | undefined,
  scope: SavedSearchScope,
  query: string | null | undefined,
  filters: Record<string, string>,
): SavedSearch | undefined {
  const key = savedSearchKey(scope, query, filters);
  return saved?.find((s) => savedSearchKey(s.scope, s.query, s.filters) === key);
}

/** Where a saved search opens: its words and filters, ready to be route params. */
export function savedSearchRoute(search: Pick<SavedSearch, "scope" | "query" | "filters">) {
  const params: Record<string, string> = {};
  if (search.query) params.q = search.query;
  for (const [key, value] of Object.entries(search.filters)) {
    if (SAVED_SEARCH_FILTER_KEYS[search.scope].includes(key) && value) params[key] = value;
  }
  const pathname = search.scope === "services" ? "/(root)/screens/services" : search.query ? "/(root)/screens/search" : "/(root)/screens/products";
  return { pathname, params };
}

const FILTER_LABEL: Record<string, string> = {
  category: "Category",
  subcategory: "Type",
  store: "Store",
  tag: "Collection",
  free: "Free delivery",
  sort: "Sorted",
  min_price: "From",
  max_price: "Up to",
  category_id: "Category",
  city: "In",
  min_rating: "Rated",
};

const SORT_LABEL: Record<string, string> = {
  price_low: "price, low to high",
  price_high: "price, high to low",
  "price-asc": "price, low to high",
  "price-desc": "price, high to low",
  newest: "newest first",
  rating: "best rated",
  popular: "most popular",
  relevance: "best match",
};

const TAG_LABEL: Record<string, string> = { new: "New arrivals", popular: "Popular", flash: "Flash deals" };

function humanise(slug: string): string {
  const words = slug.replace(/[-_]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : slug;
}

/**
 * The filters as short phrases for a list row: "Category: Electronics",
 * "Up to GH₵300". `formatMoney` is passed in so this stays free of the
 * locale formatter and testable on its own.
 */
export function describeFilters(filters: Record<string, string>, formatMoney: (n: number) => string): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(filters)) {
    const label = FILTER_LABEL[key];
    if (!label || !value) continue;
    if (key === "min_price" || key === "max_price") {
      const n = Number(value);
      if (Number.isFinite(n)) out.push(`${label} ${formatMoney(n)}`);
    } else if (key === "free") {
      if (value !== "0" && value !== "false") out.push(label);
    } else if (key === "sort") {
      out.push(`${label} by ${SORT_LABEL[value] ?? humanise(value).toLowerCase()}`);
    } else if (key === "tag") {
      out.push(TAG_LABEL[value] ?? humanise(value));
    } else if (key === "min_rating") {
      out.push(`${label} ${value}+`);
    } else if (key === "city") {
      out.push(`${label} ${value}`);
    } else {
      out.push(`${label}: ${humanise(value)}`);
    }
  }
  return out;
}

/** The title of a saved search row. */
export function savedSearchTitle(search: Pick<SavedSearch, "name" | "query" | "scope">): string {
  if (search.name) return search.name;
  if (search.query) return `“${search.query}”`;
  return search.scope === "services" ? "All services" : "All products";
}
