import { useCatalogProducts, type CatalogProductItem } from "@/hooks/useCatalog";
import { useDealsHub } from "@/hooks/useDealsHub";
import { useHomeFeed } from "@/hooks/useHomeFeed";
import { useMemo } from "react";

export const HOME_TABS = [
  { key: "you", label: "For you" },
  { key: "new", label: "New in" },
  { key: "sale", label: "On sale" },
] as const;
export type HomeTab = (typeof HOME_TABS)[number]["key"];

/** Long enough that a quiet month still has something in it. */
const NEW_FOR_DAYS = 90;
const MOST = 60;

function once(products: readonly CatalogProductItem[]) {
  const seen = new Set<string>();
  return products.filter((product) => product.stock !== 0 && !seen.has(product.id) && seen.add(product.id));
}

/** The products at the foot of Home. What ODOS picked for this person comes first, then the rest of the market. */
export function useHomeProducts(tab: HomeTab) {
  const { sections, isLoading: isPicking } = useHomeFeed();
  const all = useCatalogProducts({ limit: MOST });
  const fresh = useCatalogProducts({ maxAgeDays: NEW_FOR_DAYS, limit: MOST, enabled: tab === "new" });
  const { data: deals, isLoading: isPricing } = useDealsHub();

  const products = useMemo(() => {
    if (tab === "new") return once(fresh.products);
    if (tab === "sale") {
      const reduced = all.products.filter((product) => (product.oldPrice ?? 0) > (product.price ?? 0));
      return once([...(deals?.dealProducts ?? []), ...reduced]);
    }
    return once([...sections.filter((section) => section.key !== "recently_viewed").flatMap((section) => section.products), ...all.products]);
  }, [all.products, deals, fresh.products, sections, tab]);

  const isLoading = !products.length && (tab === "new" ? fresh.isLoading : tab === "sale" ? isPricing : isPicking || all.isLoading);
  return { products, isLoading };
}
