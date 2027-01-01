import { useVendorSession } from "@/hooks/useVendorSession";
import { useStoreStore } from "@/stores/storeStore";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

/** Every product in the shop, with what each sold lately. Read again when the page is returned to. */
export function useCatalogue() {
  const { session } = useVendorSession();
  const products = useStoreStore((state) => state.products);
  const complete = useStoreStore((state) => state.productsComplete);
  const loading = useStoreStore((state) => state.isLoadingProducts);
  const error = useStoreStore((state) => state.productsError);
  const performance = useStoreStore((state) => state.productPerformance);
  const windowDays = useStoreStore((state) => state.performanceWindowDays);
  const fetchProducts = useStoreStore((state) => state.fetchProducts);
  const fetchPerformance = useStoreStore((state) => state.fetchProductPerformance);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!session.accessToken || !session.userId) return;
    await Promise.all([fetchProducts(session), fetchPerformance(session, { days: 30 })]);
  }, [fetchPerformance, fetchProducts, session]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  }, [load]);

  return { session, products, complete, loading, error, performance, windowDays, isRefreshing, refresh };
}
