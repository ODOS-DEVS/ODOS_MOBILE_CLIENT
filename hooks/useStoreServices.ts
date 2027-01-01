import { searchServices } from "@/services/serviceMarketplaceService";
import { useEffect, useState } from "react";

type Services = Awaited<ReturnType<typeof searchServices>>["items"];
const NONE: Services = [];

/** What a shop can be booked for. Asks only when the shop says it offers services. */
export function useStoreServices(storeId?: string) {
  const [answer, setAnswer] = useState<{ storeId?: string; items: Services; total: number }>({ items: NONE, total: 0 });
  useEffect(() => {
    if (!storeId) return;
    let live = true;
    searchServices({ storeId }, { limit: 6 })
      .then(({ items, total }) => {
        if (live) setAnswer({ storeId, items, total });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [storeId]);
  return answer.storeId === storeId ? answer : { items: NONE, total: 0 };
}
