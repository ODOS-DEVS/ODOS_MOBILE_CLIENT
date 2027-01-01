import { discountPercent, formatPrice } from "../components/ui/formatMoney";

export type ProductSort = "featured" | "rating" | "price-asc" | "price-desc" | "discount";

export type ProductFilters = {
  category?: string;
  /** A type inside the category, by the name its shop gave it. */
  subcategory?: string;
  /** A shop's id. */
  store?: string;
  onSale?: boolean;
  freeDelivery?: boolean;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
};

export const SORTS: { value: ProductSort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "rating", label: "Top rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

export const PRICE_BANDS: { label: string; min?: number; max?: number }[] = [
  { label: `Under ${formatPrice(50)}`, max: 50 },
  { label: `${formatPrice(50)} to ${formatPrice(200)}`, min: 50, max: 200 },
  { label: `${formatPrice(200)} to ${formatPrice(500)}`, min: 200, max: 500 },
  { label: `Over ${formatPrice(500)}`, min: 500 },
];

export function priceWords({ minPrice, maxPrice }: Pick<ProductFilters, "minPrice" | "maxPrice">) {
  if (minPrice === undefined && maxPrice === undefined) return null;
  const band = PRICE_BANDS.find(({ min, max }) => min === minPrice && max === maxPrice);
  if (band) return band.label;
  if (minPrice === undefined) return `Up to ${formatPrice(maxPrice!)}`;
  return maxPrice === undefined ? `From ${formatPrice(minPrice)}` : `${formatPrice(minPrice)} to ${formatPrice(maxPrice)}`;
}

type Filterable = {
  storeId?: string;
  price?: number;
  oldPrice?: number;
  stock?: number;
  rating?: number;
  reviews?: unknown;
  category?: string;
  categorySlugs?: string[];
  subcategory?: string;
  subcategorySlugs?: string[];
};

const slugOf = (words: string) =>
  words
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const isOneOf = (wanted: string, name?: string, slugs?: string[]) => {
  const slug = slugOf(wanted);
  return (name ? slugOf(name) === slug : false) || Boolean(slugs?.some((item) => slugOf(item) === slug));
};

const offBy = (product: Filterable) => discountPercent(product.price ?? 0, product.oldPrice) ?? 0;
const reviewsOf = (product: Filterable) => Number(product.reviews) || 0;

/** Keeps what matches, in the order asked for. `featured` leaves the server's own order. */
export function filterProducts<T extends Filterable>(products: readonly T[], filters: ProductFilters, freeStores?: ReadonlySet<string>): T[] {
  const { category, subcategory, store, onSale, freeDelivery, inStock, minPrice, maxPrice, sort } = filters;
  const kept = products.filter((product) => {
    const price = product.price ?? 0;
    if (category && !isOneOf(category, product.category, product.categorySlugs)) return false;
    if (subcategory && !isOneOf(subcategory, product.subcategory, product.subcategorySlugs)) return false;
    if (store && product.storeId !== store) return false;
    if (onSale && offBy(product) === 0) return false;
    if (freeDelivery && !(product.storeId && freeStores?.has(product.storeId))) return false;
    if (inStock && product.stock === 0) return false;
    if (minPrice !== undefined && price < minPrice) return false;
    return maxPrice === undefined || price <= maxPrice;
  });
  switch (sort) {
    case "price-asc":
      return kept.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    case "price-desc":
      return kept.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    case "rating":
      return kept.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || reviewsOf(b) - reviewsOf(a));
    case "discount":
      return kept.sort((a, b) => offBy(b) - offBy(a));
    default:
      return kept;
  }
}

/** The server can narrow by category, type and shop. Anything else needs every product on the phone first. */
export const needsEverything = ({ onSale, freeDelivery, inStock, minPrice, maxPrice, sort }: ProductFilters) =>
  Boolean(onSale || freeDelivery || inStock || minPrice !== undefined || maxPrice !== undefined || (sort && sort !== "featured"));

export const activeCount = ({ category, subcategory, store, onSale, freeDelivery, inStock, minPrice, maxPrice }: ProductFilters) =>
  [category, subcategory, store, onSale, freeDelivery, inStock, minPrice !== undefined || maxPrice !== undefined].filter(Boolean).length;

type Params = Record<string, string | string[] | undefined>;

const one = (params: Params, key: string) => {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
};

const amount = (value?: string) => {
  const number = Number(value);
  return value && Number.isFinite(number) && number >= 0 ? number : undefined;
};

const OLD_SORTS: Record<string, ProductSort> = { price_low: "price-asc", price_high: "price-desc" };

/** The website's address words, so a link or a saved search means the same here. */
export function filtersFromRoute(params: Params, storeIdFor: (slugOrId: string) => string = (id) => id): ProductFilters {
  const sort = one(params, "sort");
  const known = sort ? (OLD_SORTS[sort] ?? sort) : undefined;
  const store = one(params, "store");
  return {
    category: one(params, "category"),
    subcategory: one(params, "subcategory"),
    store: store ? storeIdFor(store) : undefined,
    onSale: one(params, "tag") === "flash" || undefined,
    freeDelivery: Boolean(one(params, "free")) || undefined,
    minPrice: amount(one(params, "min_price")),
    maxPrice: amount(one(params, "max_price")),
    sort: SORTS.some(({ value }) => value === known) ? (known as ProductSort) : undefined,
  };
}

/** Back the other way, for saving a search. */
export function routeFromFilters(filters: ProductFilters, storeSlugFor: (id: string) => string = (id) => id): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.category) params.category = filters.category;
  if (filters.subcategory) params.subcategory = filters.subcategory;
  if (filters.store) params.store = storeSlugFor(filters.store);
  if (filters.onSale) params.tag = "flash";
  if (filters.freeDelivery) params.free = "1";
  if (filters.minPrice !== undefined) params.min_price = String(filters.minPrice);
  if (filters.maxPrice !== undefined) params.max_price = String(filters.maxPrice);
  if (filters.sort && filters.sort !== "featured") params.sort = filters.sort;
  return params;
}
