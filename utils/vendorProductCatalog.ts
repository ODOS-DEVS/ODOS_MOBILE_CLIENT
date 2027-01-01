import type { VendorProduct } from "@/types/store";

/** Matches backend inventory_service.LOW_STOCK_THRESHOLD */
export const LOW_STOCK_THRESHOLD = 2;

export function isLowStockProduct(product: VendorProduct) {
  return (
    (product.status === "active" || product.status === "out_of_stock") &&
    product.stock > 0 &&
    product.stock <= LOW_STOCK_THRESHOLD
  );
}

export function isOutOfStockProduct(product: VendorProduct) {
  return product.status === "out_of_stock" || product.stock <= 0;
}

export function canHideVendorProduct(product: VendorProduct) {
  return product.status === "active" || product.status === "out_of_stock";
}

export function canUnhideVendorProduct(product: VendorProduct) {
  if (product.status === "hidden") {
    return true;
  }
  return product.status === "out_of_stock" && product.stock > 0;
}

export function canDeleteVendorProduct(product: VendorProduct) {
  return product.status !== "suspended";
}

