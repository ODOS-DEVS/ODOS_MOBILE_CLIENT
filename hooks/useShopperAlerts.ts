import { useToast } from "@/context/ToastContext";
import { createAccountList } from "@/hooks/useAccountList";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import {
  deleteSavedSearch,
  listPriceAlerts,
  listSavedSearches,
  saveSearch,
  setSearchAlerts,
  unwatchPrice,
  watchPrice,
} from "@/services/shopperAlerts";
import type { PriceAlert, SavedSearch } from "@/types/shopperAlerts";
import { problemText } from "@/utils/problemText";
import { findSavedSearch } from "@/utils/savedSearch";
import { formatMoney } from "@/components/ui/formatMoney";
import { useCallback, useMemo, useState } from "react";

const useSearches = createAccountList<SavedSearch>(listSavedSearches);
const useAlerts = createAccountList<PriceAlert>(listPriceAlerts);

const NOT_SAVED = "We couldn't save that. Check your connection and try again.";

export function useSavedSearches() {
  const { items, isLoading, problem, refresh, change, accessToken } = useSearches();
  const { showErrorToast } = useToast();

  const setAlerts = useCallback(
    async (search: SavedSearch, on: boolean) => {
      if (!accessToken) return;
      const put = (alertsEnabled: boolean) =>
        change((list) => list.map((item) => (item.id === search.id ? { ...item, alertsEnabled } : item)));
      put(on);
      try {
        await setSearchAlerts(accessToken, search.id, on);
      } catch (error) {
        put(!on);
        showErrorToast(problemText(error, NOT_SAVED));
      }
    },
    [accessToken, change, showErrorToast],
  );

  const remove = useCallback(
    async (search: SavedSearch) => {
      if (!accessToken) return;
      const before = items;
      change((list) => list.filter((item) => item.id !== search.id));
      try {
        await deleteSavedSearch(accessToken, search.id);
      } catch (error) {
        change(() => before);
        showErrorToast(problemText(error, "We couldn't delete that search. Check your connection and try again."));
      }
    },
    [accessToken, change, items, showErrorToast],
  );

  return { searches: items, isLoading, problem, refresh, setAlerts, remove };
}

/** Save this search, and whether it is saved already. */
export function useSaveSearch(query: string, filters: Record<string, string>) {
  const { items, accessToken, change } = useSearches();
  const { requireAuth } = useRequireAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const saved = useMemo(() => findSavedSearch(items, "products", query, filters), [filters, items, query]);

  const save = useCallback(async () => {
    const allowed = requireAuth({
      title: "Log in to save searches",
      message: "We'll tell you when something new matches.",
    });
    if (!allowed || !accessToken || saved) return;
    setIsSaving(true);
    try {
      const made = await saveSearch(accessToken, { query, scope: "products", filters });
      change((list) => [made, ...list.filter((item) => item.id !== made.id)]);
      showSuccessToast("Search saved. We'll tell you once a day when something new matches.");
    } catch (error) {
      showErrorToast(problemText(error, NOT_SAVED));
    } finally {
      setIsSaving(false);
    }
  }, [accessToken, change, filters, query, requireAuth, saved, showErrorToast, showSuccessToast]);

  return { isSaved: Boolean(saved), isSaving, save };
}

export function usePriceAlerts() {
  const { items, isLoading, problem, refresh } = useAlerts();
  return { alerts: items, isLoading, problem, refresh };
}

/** The price alert on one product. */
export function usePriceAlert(productId: string) {
  const { items, accessToken, change } = useAlerts();
  const { requireAuth } = useRequireAuth();
  const { showToast, showErrorToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const alert = items.find((item) => item.productId === productId && item.active);

  const toggle = useCallback(async () => {
    const allowed = requireAuth({
      title: "Log in to set price alerts",
      message: "We'll send you a notification when it gets cheaper.",
    });
    if (!allowed || !accessToken || isSaving) return;
    setIsSaving(true);
    try {
      if (alert) {
        await unwatchPrice(accessToken, productId);
        change((list) => list.filter((item) => item.productId !== productId));
        showToast("Price alert turned off");
      } else {
        const made = await watchPrice(accessToken, productId);
        change((list) => [made, ...list.filter((item) => item.productId !== productId)]);
        showToast(`We'll tell you if it drops below ${formatMoney(made.priceAtSubscription)}`);
      }
    } catch (error) {
      showErrorToast(problemText(error, "We couldn't change that alert. Check your connection and try again."));
    } finally {
      setIsSaving(false);
    }
  }, [accessToken, alert, change, isSaving, productId, requireAuth, showErrorToast, showToast]);

  return { isOn: Boolean(alert), isSaving, toggle };
}
