import type { CatalogCategoryItem, ProductApiItem } from "@/hooks/useCatalog";
import { useCatalogCategories } from "@/hooks/useCatalog";
import { readDevice, writeDevice } from "@/utils/deviceStorage";
import { buildCatalogProductsUrl, fetchJsonCached } from "@/utils/fetchCache";
import { useEffect, useMemo } from "react";
import { create } from "zustand";

type Found = { at: number; photos: Record<string, string | null> };

const KEY = "odos-stocked-categories";
const FRESH_MS = 6 * 60 * 60 * 1000;
const AT_ONCE = 4;

function saved(): Found {
  try {
    const value = JSON.parse(readDevice(KEY) ?? "null") as Found | null;
    if (value?.photos && typeof value.at === "number") return value;
  } catch {
    // Looked up again below.
  }
  return { at: 0, photos: {} };
}

const useFound = create<Found>(saved);
let looking = false;

/** A few, because the first may have no photo. */
const ASKED = 4;

/** Asks each category for a few products. The API does not say how many each holds. */
async function look(categories: CatalogCategoryItem[]) {
  if (looking) return;
  looking = true;
  const photos: Found["photos"] = {};
  let failed = 0;
  const queue = [...categories];
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        try {
          const products = await fetchJsonCached<ProductApiItem[]>(buildCatalogProductsUrl({ category: next.slug, limit: ASKED }));
          if (products.length) photos[next.slug] = products.find((product) => product.image_url)?.image_url ?? null;
        } catch {
          // Better to show an empty category than to hide a full one.
          photos[next.slug] = null;
          failed += 1;
        }
      }
    }),
  );
  looking = false;
  const found = { at: failed ? 0 : Date.now(), photos };
  useFound.setState(found);
  if (!failed) writeDevice(KEY, JSON.stringify(found));
}

export type StockedCategory = CatalogCategoryItem & {
  /** From one of its products, for a category with no picture of its own. */
  productPhoto?: string;
};

/** Categories with something in them. The answer is kept on the phone, so only the first launch waits for it. */
export function useStockedCategories() {
  const { categories, isLoading, problem, refresh } = useCatalogCategories();
  const { at, photos } = useFound();

  useEffect(() => {
    if (categories.length && Date.now() - at > FRESH_MS) void look(categories);
  }, [at, categories]);

  const known = Object.keys(photos).length > 0;
  const stocked = useMemo<StockedCategory[]>(
    () =>
      categories
        .filter((category) => category.slug in photos)
        .map((category) => ({ ...category, productPhoto: photos[category.slug] ?? undefined })),
    [categories, photos],
  );
  return { categories: stocked, isLoading: isLoading || (categories.length > 0 && !known), problem, refresh };
}

/** The wall of categories: the stocked ones in their order, and those still waiting for a first product. */
export function useAisles() {
  const { categories, problem, refresh } = useCatalogCategories();
  const { categories: aisles, isLoading } = useStockedCategories();
  const empty = useMemo(() => {
    const has = new Set(aisles.map(({ slug }) => slug));
    return categories.filter(({ slug }) => !has.has(slug));
  }, [aisles, categories]);
  return { aisles, empty, isLoading, problem, refresh };
}
