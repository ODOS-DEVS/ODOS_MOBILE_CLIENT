/** Which list a saved search runs again. */
export type SavedSearchScope = "products" | "services";

export type SavedSearch = {
  id: string;
  name: string | null;
  query: string;
  scope: SavedSearchScope;
  /** Only the keys the API keeps (see `SAVED_SEARCH_FILTER_KEYS`). */
  filters: Record<string, string>;
  alertsEnabled: boolean;
  lastNotifiedAt: string | null;
  createdAt: string;
};

export type PriceAlert = {
  productId: string;
  active: boolean;
  priceAtSubscription: number;
  currentPrice: number | null;
  product: {
    id: string;
    title: string;
    imageUrl: string | null;
    storeId: string | null;
    /** False while hidden, out of stock or the shop is closed. */
    available: boolean;
  } | null;
};
