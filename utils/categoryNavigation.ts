import type { CatalogCategoryItem } from "@/hooks/useCatalog";
import { router } from "expo-router";

/** The name without its "&", which would otherwise be one of the two initials. */
export const initialsFrom = (title: string) => title.replace(/&\s*/g, "");

/** The page of one category. What is already known goes along, so it opens with its name and picture. */
export function openCategory(category: Pick<CatalogCategoryItem, "slug" | "title" | "imageUrl">) {
  router.push({
    pathname: "/(root)/screens/categories/[slug]",
    params: { slug: category.slug, title: category.title, ...(category.imageUrl ? { image: category.imageUrl } : {}) },
  });
}
