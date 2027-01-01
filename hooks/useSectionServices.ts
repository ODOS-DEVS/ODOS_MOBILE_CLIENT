import { searchServices } from "@/services/serviceMarketplaceService";
import { useEffect, useState } from "react";

type Services = Awaited<ReturnType<typeof searchServices>>["items"];

let known: Services | null = null;

/** Services people can book. Empty until there are some, so nothing leads to an empty page. */
export function useSectionServices(limit = 8) {
  const [services, setServices] = useState<Services>(known ?? []);
  useEffect(() => {
    let live = true;
    searchServices({}, { limit })
      .then(({ items }) => {
        known = items;
        if (live) setServices(items);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [limit]);
  return services;
}
