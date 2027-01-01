import { useAppChromeStore } from "@/stores/appChromeStore";
import React, { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";

import { computeTabBarMetrics, type TabBarMetrics } from "@/components/navigation/tabBarMetrics";

const TabBarMetricsContext = createContext<TabBarMetrics | null>(null);

export function TabBarMetricsProvider({ bottomInset = 0, children }: { bottomInset?: number; children: ReactNode }) {
  const metrics = useMemo(() => computeTabBarMetrics(bottomInset), [bottomInset]);

  // Publish for overlays mounted above the root Stack, which cannot read this
  // context. Reset on unmount so a pushed screen is not told a bar is there.
  const setTabBarHeight = useAppChromeStore((state) => state.setTabBarHeight);
  useEffect(() => {
    setTabBarHeight(metrics.barTotalHeight);
    return () => setTabBarHeight(0);
  }, [metrics.barTotalHeight, setTabBarHeight]);

  return (
    <TabBarMetricsContext.Provider value={metrics}>
      {children}
    </TabBarMetricsContext.Provider>
  );
}

export function useTabBarMetricsContext(): TabBarMetrics {
  const metrics = useContext(TabBarMetricsContext);

  if (!metrics) {
    throw new Error("useTabBarMetricsContext must be used within TabBarMetricsProvider");
  }

  return metrics;
}

export function useTabBarContentInsetFromContext(): number {
  return useTabBarMetricsContext().contentBottomInset;
}

/**
 * Content inset for screens that may render outside the tab navigator.
 *
 * The provider lives in app/(root)/(tabs)/_layout.tsx, so a screen pushed on
 * top of the tabs -- anything under app/(root)/screens/ -- mounts without it.
 * The accessor above throws in that case, which is correct for a tab screen
 * (a missing provider there is a real bug) but fatal for a pushed screen that
 * has no tab bar beneath it and nothing to inset for.
 */
export function useOptionalTabBarContentInset(): number {
  return useContext(TabBarMetricsContext)?.contentBottomInset ?? 0;
}
