import { useToast } from "@/context/ToastContext";
import { createAccountList } from "@/hooks/useAccountList";
import { mapStore, type StoreApiItem, type StoreItem } from "@/hooks/useCommerce";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiJson } from "@/services/apiClient";
import { problemText } from "@/utils/problemText";
import { useCallback, useMemo, useState } from "react";

type SavedStoreRead = { store: StoreApiItem; saved_at: string };

const useList = createAccountList<StoreItem>(async (accessToken) =>
  (await apiJson<SavedStoreRead[]>("/saved-stores", { accessToken })).map((row) => mapStore(row.store)),
);

export function useSavedStores() {
  const { items, isLoading, problem, refresh } = useList();
  return { stores: items, isLoading, problem, refresh };
}

/** The Save store button's two states, for any place a shop appears. */
export function useSaveStore(store: StoreItem | null) {
  const { items, accessToken, change } = useList();
  const { requireAuth } = useRequireAuth();
  const { showToast, showErrorToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const id = store?.id;
  const isSaved = useMemo(() => items.some((item) => item.id === id), [id, items]);

  const toggle = useCallback(async () => {
    if (!store || isSaving) return;
    const allowed = requireAuth({
      title: "Log in to save stores",
      message: "Saved stores follow your account, so they are there on any phone or computer you log in from.",
    });
    if (!allowed || !accessToken) return;

    const put = (saved: boolean) =>
      change((list) => {
        const rest = list.filter((item) => item.id !== store.id);
        return saved ? [store, ...rest] : rest;
      });
    setIsSaving(true);
    put(!isSaved);
    try {
      await apiJson<void>(`/saved-stores/${encodeURIComponent(store.id)}`, {
        accessToken,
        method: isSaved ? "DELETE" : "POST",
      });
      showToast(isSaved ? `Removed ${store.title}` : `Saved ${store.title}`);
    } catch (error) {
      put(isSaved);
      showErrorToast(problemText(error, "We couldn't save that. Check your connection and try again."));
    } finally {
      setIsSaving(false);
    }
  }, [accessToken, change, isSaved, isSaving, requireAuth, showErrorToast, showToast, store]);

  return { isSaved, isSaving, toggle };
}
