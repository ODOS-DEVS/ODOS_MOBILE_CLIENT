import { useVendorSession } from "@/hooks/useVendorSession";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

type Pages<T> = { key: string; items: T[]; hasMore: boolean; error?: unknown };

/**
 * A long seller list, read from the server a page at a time as it is scrolled.
 * `key` is what is being asked for (the search words, a filter): change it and the
 * list starts again.
 */
export function useSellerPages<T>({
  key,
  pageSize = 25,
  load,
  idOf,
}: {
  key: string;
  pageSize?: number;
  load: (accessToken: string, page: { limit: number; offset: number }) => Promise<T[]>;
  idOf: (item: T) => string;
}) {
  const { accessToken } = useVendorSession();
  const [pages, setPages] = useState<Pages<T> | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const latest = useRef({ load, idOf, key, accessToken, pageSize });
  useEffect(() => {
    latest.current = { load, idOf, key, accessToken, pageSize };
  });
  const loadingMore = useRef(false);

  const loadFirst = useCallback(async () => {
    const asked = latest.current;
    if (!asked.accessToken) return;
    try {
      const items = await asked.load(asked.accessToken, { limit: asked.pageSize, offset: 0 });
      if (latest.current.key !== asked.key) return;
      setPages({ key: asked.key, items, hasMore: items.length === asked.pageSize });
    } catch (error) {
      if (latest.current.key !== asked.key) return;
      setPages((now) => ({
        key: asked.key,
        items: now?.key === asked.key ? now.items : [],
        hasMore: false,
        error,
      }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (accessToken) void loadFirst();
      // `key` restarts the list.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [accessToken, key, loadFirst]),
  );

  const current = pages?.key === key ? pages : null;

  const loadMore = useCallback(async () => {
    const asked = latest.current;
    if (!current?.hasMore || loadingMore.current || !asked.accessToken) return;
    loadingMore.current = true;
    setIsLoadingMore(true);
    try {
      const next = await asked.load(asked.accessToken, { limit: asked.pageSize, offset: current.items.length });
      setPages((now) => {
        if (!now || now.key !== asked.key) return now;
        // A new row at the top shifts every page by one, which would repeat the last row.
        const seen = new Set(now.items.map(asked.idOf));
        return {
          key: now.key,
          items: [...now.items, ...next.filter((item) => !seen.has(asked.idOf(item)))],
          hasMore: next.length === asked.pageSize,
        };
      });
    } catch (error) {
      setPages((now) => (now && now.key === asked.key ? { ...now, error } : now));
    } finally {
      loadingMore.current = false;
      setIsLoadingMore(false);
    }
  }, [current]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadFirst();
    setIsRefreshing(false);
  }, [loadFirst]);

  const update = useCallback((change: (items: T[]) => T[]) => {
    setPages((now) => (now ? { ...now, items: change(now.items) } : now));
  }, []);

  return {
    items: current?.items ?? [],
    error: current?.error,
    hasMore: current?.hasMore ?? false,
    isLoading: !current,
    isLoadingMore,
    isRefreshing,
    loadMore,
    refresh,
    update,
  };
}
