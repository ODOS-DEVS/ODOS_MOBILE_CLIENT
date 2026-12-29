import { API_BASE_URL } from "@/constants/auth";
import { refreshShownQueries } from "@/hooks/useCachedQuery";
import { useCallback } from "react";

/** Reads again whatever Home has on screen or just past it. Sections not reached yet read fresh when they are. */
export function useHomeRefresh() {
  return useCallback(() => refreshShownQueries((url) => /\/catalog\/|\/home-feed\//.test(url.slice(API_BASE_URL.length))), []);
}
