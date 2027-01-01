import type { BadgeTone } from "@/components/ui";
import type { VendorProductPerformance } from "@/services/sellerStockService";
import type { VendorProduct, VendorProductStatus } from "@/types/store";
import { isLowStockProduct, isOutOfStockProduct } from "@/utils/vendorProductCatalog";

export const PRODUCT_STATUS: Record<VendorProductStatus, { label: string; tone: BadgeTone }> = {
  active: { label: "Live", tone: "success" },
  hidden: { label: "Hidden", tone: "neutral" },
  pending: { label: "Under review", tone: "warning" },
  out_of_stock: { label: "Out of stock", tone: "danger" },
  suspended: { label: "Suspended", tone: "danger" },
};

export type ProductFilter = "all" | "active" | "pending" | "hidden" | "low" | "out" | "suspended";
export const PRODUCT_FILTERS: { value: ProductFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Live" },
  { value: "pending", label: "Under review" },
  { value: "hidden", label: "Hidden" },
  { value: "low", label: "Running low" },
  { value: "out", label: "Out of stock" },
  { value: "suspended", label: "Suspended" },
];

export type ProductSort = "recent" | "best" | "unsold" | "stock" | "price" | "name";
export const PRODUCT_SORTS: { value: ProductSort; label: string }[] = [
  { value: "recent", label: "Recently updated" },
  { value: "best", label: "Best selling" },
  { value: "unsold", label: "Not selling" },
  { value: "stock", label: "Lowest stock" },
  { value: "price", label: "Highest price" },
  { value: "name", label: "Name" },
];

function inFilter(product: VendorProduct, filter: ProductFilter) {
  if (filter === "all") return true;
  if (filter === "low") return isLowStockProduct(product);
  if (filter === "out") return isOutOfStockProduct(product);
  return product.status === filter;
}

export function countByFilter(products: VendorProduct[]) {
  const counts = Object.fromEntries(PRODUCT_FILTERS.map(({ value }) => [value, 0])) as Record<ProductFilter, number>;
  for (const product of products) for (const { value } of PRODUCT_FILTERS) if (inFilter(product, value)) counts[value] += 1;
  return counts;
}

export function pickProducts(
  products: VendorProduct[],
  { filter, sort, query, performance }: { filter: ProductFilter; sort: ProductSort; query: string; performance: Record<string, VendorProductPerformance> },
) {
  const words = query.trim().toLowerCase();
  const sold = (product: VendorProduct) => performance[product.id]?.unitsSold ?? 0;
  const found = products.filter(
    (product) =>
      inFilter(product, filter) &&
      (!words || product.name.toLowerCase().includes(words) || product.category.toLowerCase().includes(words)) &&
      (sort !== "unsold" || (product.status === "active" && sold(product) === 0)),
  );
  const by: Record<ProductSort, (a: VendorProduct, b: VendorProduct) => number> = {
    recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
    best: (a, b) => sold(b) - sold(a),
    unsold: (a, b) => a.createdAt.localeCompare(b.createdAt),
    stock: (a, b) => a.stock - b.stock,
    price: (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return found.sort(by[sort]);
}
