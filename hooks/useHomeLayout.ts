import { API_BASE_URL } from "@/constants/auth";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { normaliseLayout } from "@/utils/homeLayout";
import { useMemo } from "react";

/** The order an administrator gave Home. Kept on the phone, so it opens in that order without waiting. */
export function useHomeLayout() {
  const { data, isLoading, refresh } = useCachedQuery<unknown>(`${API_BASE_URL}/catalog/homepage-layout`, {
    staleTimeMs: 5 * 60_000,
    saveAs: "odos-home-layout",
  });
  // Without an answer this is the built-in order, never an empty page.
  const layout = useMemo(() => normaliseLayout(data), [data]);
  return { layout, isLoading, refresh };
}
