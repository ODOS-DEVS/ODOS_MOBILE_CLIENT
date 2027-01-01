import type { IconName } from "@/components/ui/Icon";
import type { ServiceCategory, ServiceSummary } from "@/types/service";

const MARKS: Record<string, IconName> = {
  "home-repairs": "wrench",
  "events-food": "utensils-crossed",
  "fashion-beauty-services": "scissors",
  learning: "graduation-cap",
  "auto-services": "car",
  "tech-business": "laptop",
  "health-wellness": "heart-pulse",
  "cleaning-home-help": "sparkles",
};
export const tradeIcon = (slug: string): IconName => MARKS[slug] ?? "briefcase";

export type TradeGroup = { group: ServiceCategory; trades: ServiceCategory[] };

/** The trades under the group each belongs to, in the order ODOS set. */
export function groupTrades(categories: ServiceCategory[]): TradeGroup[] {
  return categories
    .filter((category) => !category.parentId)
    .map((group) => ({ group, trades: categories.filter((category) => category.parentId === group.id) }))
    .filter((group) => group.trades.length > 0);
}

/** Listings behind each category. A group's count includes its trades'. */
export function countByCategory(categories: ServiceCategory[], services: Pick<ServiceSummary, "categoryId">[]) {
  const parentOf = new Map(categories.map((category) => [category.id, category.parentId]));
  const counts = new Map<string, number>();
  const add = (id: string) => counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const { categoryId } of services) {
    if (!categoryId) continue;
    add(categoryId);
    const parent = parentOf.get(categoryId);
    if (parent) add(parent);
  }
  return counts;
}
