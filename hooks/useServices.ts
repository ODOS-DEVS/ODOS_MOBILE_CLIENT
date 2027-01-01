import { API_BASE_URL } from "@/constants/auth";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { toCategory, toDetail, toSummary, type Raw } from "@/services/serviceWire";
import { searchServices } from "@/services/serviceMarketplaceService";
import { saveSearch } from "@/services/shopperAlerts";
import type { ServiceSearch, ServiceSummary } from "@/types/service";
import { problemText } from "@/utils/problemText";
import { savedSearchKey } from "@/utils/savedSearch";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const HOUR_MS = 60 * 60_000;

/** The trades ODOS lists, which change rarely. */
export function useServiceCategories() {
  const { data, problem, refresh } = useCachedQuery<Raw[]>(`${API_BASE_URL}/services/categories`, { staleTimeMs: HOUR_MS });
  const categories = useMemo(
    () => (data ?? []).map(toCategory).sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title)),
    [data],
  );
  return { categories, isLoading: data === undefined && !problem, problem, refresh };
}

export function useService(serviceId: string) {
  const { data, ...rest } = useCachedQuery<Raw>(serviceId ? `${API_BASE_URL}/services/${encodeURIComponent(serviceId)}` : null, { staleTimeMs: 60_000 });
  const service = useMemo(() => (data ? toDetail(data) : null), [data]);
  return { service, ...rest };
}

/** One shop's live listings, or every one when no shop is named. */
export function useServiceList(storeId?: string | null, enabled = true) {
  const url = `${API_BASE_URL}/services?limit=100${storeId ? `&store_id=${encodeURIComponent(storeId)}` : ""}`;
  const { data, ...rest } = useCachedQuery<Raw[]>(enabled ? url : null, { staleTimeMs: 5 * 60_000 });
  const services = useMemo(() => (data ?? []).map(toSummary), [data]);
  return { services, ...rest };
}

type Found = { key: string; items: ServiceSummary[]; total: number; hasMore: boolean };

/** Results for a search, page by page. The last answer stays, dimmed, while the next one comes. */
export function useServiceBrowse(search: ServiceSearch) {
  const key = JSON.stringify(search);
  const [found, setFound] = useState<Found | null>(null);
  const [failed, setFailed] = useState<{ key: string; error: unknown } | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const wanted = useRef(key);

  const load = useCallback(async () => {
    wanted.current = key;
    setFailed(null);
    setMoreFailed(false);
    try {
      const page = await searchServices(JSON.parse(key) as ServiceSearch);
      if (wanted.current === key) setFound({ key, ...page });
    } catch (error) {
      if (wanted.current === key) setFailed({ key, error });
    }
  }, [key]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new search starts by clearing the old one's failure
    void load();
  }, [load]);

  const loadMore = useCallback(async () => {
    if (!found || found.key !== key || !found.hasMore || isLoadingMore) return;
    setIsLoadingMore(true);
    setMoreFailed(false);
    try {
      const page = await searchServices(JSON.parse(key) as ServiceSearch, { offset: found.items.length });
      setFound((now) => {
        if (now?.key !== key) return now;
        const seen = new Set(now.items.map((item) => item.id));
        return { key, items: [...now.items, ...page.items.filter((item) => !seen.has(item.id))], total: page.total, hasMore: page.hasMore };
      });
    } catch {
      setMoreFailed(true);
    } finally {
      setIsLoadingMore(false);
    }
  }, [found, isLoadingMore, key]);

  const current = found?.key === key;
  const error = failed?.key === key ? failed.error : null;
  return {
    items: found?.items ?? [],
    total: found?.total ?? 0,
    hasMore: current && found.hasMore,
    error: error && !current ? error : null,
    isLoading: !found && !error,
    isStale: Boolean(found) && !current && !error,
    isLoadingMore,
    moreFailed,
    loadMore,
    refresh: load,
  };
}

/** Keeps a services search, so ODOS can say when something new matches it. */
export function useSaveServiceSearch(query: string, filters: Record<string, string>) {
  const { accessToken } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const [saved, setSaved] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const key = savedSearchKey("services", query, filters);

  const save = async () => {
    if (!requireAuth({ title: "Log in to save searches", message: "We’ll tell you when something new matches." }) || !accessToken) return;
    setIsSaving(true);
    try {
      await saveSearch(accessToken, { query, scope: "services", filters });
      setSaved((keys) => [...keys, key]);
      showSuccessToast("Search saved. We’ll tell you once a day when something new matches.");
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t save that. Check your connection and try again."));
    } finally {
      setIsSaving(false);
    }
  };
  return { isSaved: saved.includes(key), isSaving, save };
}
