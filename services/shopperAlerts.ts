import { apiJson } from "@/services/apiClient";
import type { PriceAlert, SavedSearch, SavedSearchScope } from "@/types/shopperAlerts";

type SavedSearchRead = {
  id: string;
  name: string | null;
  query: string;
  scope: SavedSearchScope;
  filters: Record<string, string> | null;
  alerts_enabled: boolean;
  last_notified_at: string | null;
  created_at: string;
};

type PriceAlertRead = {
  product_id: string;
  active: boolean;
  price_at_subscription: number;
  current_price: number | null;
  product: { id: string; title: string; image_url: string | null; store_id: string | null; available: boolean } | null;
};

const toSavedSearch = (row: SavedSearchRead): SavedSearch => ({
  id: row.id,
  name: row.name,
  query: row.query,
  scope: row.scope,
  filters: row.filters ?? {},
  alertsEnabled: row.alerts_enabled,
  lastNotifiedAt: row.last_notified_at,
  createdAt: row.created_at,
});

const toPriceAlert = (row: PriceAlertRead): PriceAlert => ({
  productId: row.product_id,
  active: row.active,
  priceAtSubscription: Number(row.price_at_subscription),
  currentPrice: row.current_price == null ? null : Number(row.current_price),
  product: row.product
    ? {
        id: row.product.id,
        title: row.product.title,
        imageUrl: row.product.image_url,
        storeId: row.product.store_id,
        available: row.product.available,
      }
    : null,
});

const searchPath = (id: string) => `/me/saved-searches/${encodeURIComponent(id)}`;
const alertPath = (productId: string) => `/me/price-alerts/${encodeURIComponent(productId)}`;

export async function listSavedSearches(accessToken: string) {
  return (await apiJson<SavedSearchRead[]>("/me/saved-searches", { accessToken })).map(toSavedSearch);
}

/** Saving the same words and filters twice gives back the first one. */
export async function saveSearch(
  accessToken: string,
  input: { query: string; scope: SavedSearchScope; filters: Record<string, string> },
) {
  return toSavedSearch(
    await apiJson<SavedSearchRead>("/me/saved-searches", {
      accessToken,
      method: "POST",
      json: { ...input, alerts_enabled: true },
    }),
  );
}

export async function setSearchAlerts(accessToken: string, id: string, on: boolean) {
  return toSavedSearch(
    await apiJson<SavedSearchRead>(searchPath(id), { accessToken, method: "PATCH", json: { alerts_enabled: on } }),
  );
}

export function deleteSavedSearch(accessToken: string, id: string) {
  return apiJson<void>(searchPath(id), { accessToken, method: "DELETE" });
}

export async function listPriceAlerts(accessToken: string) {
  return (await apiJson<PriceAlertRead[]>("/me/price-alerts", { accessToken })).map(toPriceAlert);
}

/** The server reads the price to compare with, so none is sent. */
export async function watchPrice(accessToken: string, productId: string) {
  return toPriceAlert(await apiJson<PriceAlertRead>(alertPath(productId), { accessToken, method: "PUT" }));
}

export function unwatchPrice(accessToken: string, productId: string) {
  return apiJson<void>(alertPath(productId), { accessToken, method: "DELETE" });
}
