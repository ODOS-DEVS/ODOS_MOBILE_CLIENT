import type { ProductCardProps } from "@/components/cards/ProductCard";
import { API_BASE_URL } from "@/constants/auth";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import {
  buildCatalogProductsUrl,
  CACHE_STALE,
  CachedFetchError,
  productsStaleTimeMs,
} from "@/utils/fetchCache";
import { resolveApiMediaUrl, resolveImageSource } from "@/utils/media";
import { useMemo } from "react";

export type CatalogCategoryItem = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  image: any;
  imageKey?: string;
  imageUrl?: string;
  subcategories?: string[];
};

export type CatalogProductItem = ProductCardProps & {
  description?: string;
  imageKey?: string;
  imageUrl?: string;
  imageUrls?: string[];
  audienceSlug?: string;
  section?: string;
  placementTags?: string[];
  subcategory?: string;
  categorySlugs?: string[];
  subcategorySlugs?: string[];
  colorOptions?: string[];
  sizeOptions?: string[];
  specifications?: string[];
  storeId?: string;
  stock?: number;
  status?: string;
  flashSaleEndsAt?: string;
  flashSaleEventSlug?: string;
  flashSaleEventTitle?: string;
  flashSaleStockLimit?: number;
  flashSaleUnitsRemaining?: number;
  /** How many one shopper can buy at the flash price. */
  flashSaleMaxPerUser?: number;
  /** The seller accepts offers. Their minimum is never sent to this app. */
  isNegotiable?: boolean;
  negotiationNote?: string;
  createdAt?: string;
  updatedAt?: string;
};

type CategoryApiItem = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  image_key: string;
  image_url?: string | null;
  subcategories?: string[] | null;
};

export type ProductApiItem = {
  id: string;
  is_negotiable?: boolean | null;
  negotiation_note?: string | null;
  audience_slug: string | null;
  section: string | null;
  placement_tags?: string[] | null;
  title: string;
  description?: string | null;
  category: string | null;
  subcategory?: string | null;
  category_slugs?: string[] | null;
  subcategory_slugs?: string[] | null;
  price: number;
  old_price: number | null;
  discount: string | null;
  rating: number | null;
  reviews: string | null;
  image_key: string;
  image_url?: string | null;
  image_urls?: string[] | null;
  color_options?: string[] | null;
  size_options?: string[] | null;
  specifications?: string[] | null;
  store_id?: string | null;
  stock?: number;
  status?: string;
  flash_sale_ends_at?: string | null;
  flash_sale_event_slug?: string | null;
  flash_sale_event_title?: string | null;
  flash_sale_stock_limit?: number | null;
  flash_sale_units_remaining?: number | null;
  flash_sale_max_per_user?: number | null;
  created_at?: string;
  updated_at?: string;
};

function mapCategory(item: CategoryApiItem): CatalogCategoryItem {
  const imageUrl = resolveApiMediaUrl(item.image_url);
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    subtitle: item.subtitle,
    imageKey: item.image_key,
    imageUrl,
    subcategories: item.subcategories ?? undefined,
    image: resolveImageSource(item.image_url, item.image_key),
  };
}

export function mapProduct(item: ProductApiItem): CatalogProductItem {
  const imageUrl = resolveApiMediaUrl(item.image_url);
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? undefined,
    category: item.category ?? undefined,
    price: item.price,
    oldPrice: item.old_price ?? undefined,
    discount: item.discount ?? undefined,
    rating: item.rating ?? undefined,
    reviews: item.reviews ?? undefined,
    imageKey: item.image_key,
    imageUrl,
    imageUrls: item.image_urls?.map((value) => resolveApiMediaUrl(value) ?? value) ?? undefined,
    isNegotiable: Boolean(item.is_negotiable),
    negotiationNote: item.negotiation_note ?? undefined,
    audienceSlug: item.audience_slug ?? undefined,
    section: item.section ?? undefined,
    placementTags: item.placement_tags ?? undefined,
    subcategory: item.subcategory ?? undefined,
    categorySlugs: item.category_slugs ?? undefined,
    subcategorySlugs: item.subcategory_slugs ?? undefined,
    colorOptions: item.color_options ?? undefined,
    sizeOptions: item.size_options ?? undefined,
    specifications: item.specifications ?? undefined,
    storeId: item.store_id ?? undefined,
    stock: item.stock ?? undefined,
    status: item.status ?? undefined,
    flashSaleEndsAt: item.flash_sale_ends_at ?? undefined,
    flashSaleEventSlug: item.flash_sale_event_slug ?? undefined,
    flashSaleEventTitle: item.flash_sale_event_title ?? undefined,
    flashSaleStockLimit: item.flash_sale_stock_limit ?? undefined,
    flashSaleUnitsRemaining: item.flash_sale_units_remaining ?? undefined,
    flashSaleMaxPerUser: item.flash_sale_max_per_user ?? undefined,
    createdAt: item.created_at ?? undefined,
    updatedAt: item.updated_at ?? undefined,
    image: resolveImageSource(item.image_url, item.image_key),
  };
}

function buildFallbackProduct(product: Partial<CatalogProductItem> & { id: string }): CatalogProductItem {
  return {
    id: product.id,
    title: product.title ?? "Product",
    description: product.description ?? undefined,
    category: product.category ?? undefined,
    price: product.price ?? 0,
    oldPrice: product.oldPrice ?? undefined,
    discount: product.discount ?? undefined,
    rating: product.rating ?? undefined,
    reviews: product.reviews ?? undefined,
    imageKey: product.imageKey ?? undefined,
    imageUrl: product.imageUrl ?? undefined,
    imageUrls: product.imageUrls ?? undefined,
    audienceSlug: product.audienceSlug ?? undefined,
    section: product.section ?? undefined,
    placementTags: product.placementTags ?? undefined,
    subcategory: product.subcategory ?? undefined,
    categorySlugs: product.categorySlugs ?? undefined,
    subcategorySlugs: product.subcategorySlugs ?? undefined,
    colorOptions: product.colorOptions ?? undefined,
    sizeOptions: product.sizeOptions ?? undefined,
    specifications: product.specifications ?? undefined,
    storeId: product.storeId ?? undefined,
    stock: product.stock ?? undefined,
    status: product.status ?? undefined,
    createdAt: product.createdAt ?? undefined,
    updatedAt: product.updatedAt ?? undefined,
    image:
      product.image ?? resolveImageSource(product.imageUrl, product.imageKey),
  };
}

const NO_CATEGORIES: CatalogCategoryItem[] = [];
const NO_PRODUCTS: CatalogProductItem[] = [];

export function useCatalogCategories() {
  // Kept on the phone: Home and the search box both open on these.
  const { data, isLoading, problem, errorKind, refresh } = useCachedQuery<CategoryApiItem[]>(
    `${API_BASE_URL}/catalog/categories`,
    { staleTimeMs: CACHE_STALE.categories, saveAs: "odos-categories", event: "catalog.category.changed" },
  );
  const categories = useMemo(() => data?.map(mapCategory) ?? NO_CATEGORIES, [data]);

  return {
    categories,
    isLoading,
    error: problem ? "We couldn't load categories right now." : null,
    problem,
    errorKind,
    refresh,
  };
}

export type CatalogProductsQuery = {
  audience?: string;
  category?: string;
  section?: string;
  placement?: string;
  flashEvent?: string;
  subcategory?: string;
  storeId?: string;
  maxAgeDays?: number;
  /** Ask for only as many as will be drawn. */
  limit?: number;
  /** Turn off to ask for nothing, such as for a section that is switched off. */
  enabled?: boolean;
};

export function useCatalogProducts({ enabled = true, ...query }: CatalogProductsQuery) {
  const { data, isLoading, problem, errorKind, refresh } = useCachedQuery<ProductApiItem[]>(
    enabled ? buildCatalogProductsUrl(query) : null,
    { staleTimeMs: productsStaleTimeMs(query), event: "catalog.product.changed" },
  );
  const products = useMemo(() => data?.map(mapProduct) ?? NO_PRODUCTS, [data]);

  return {
    products,
    isLoading,
    error: problem ? "We couldn't load products right now." : null,
    problem,
    errorKind,
    refresh,
  };
}

/** How many can be bought at the price shown. A flash price covers a set number. */
export const sellable = ({ stock, flashSaleUnitsRemaining }: Pick<CatalogProductItem, "stock" | "flashSaleUnitsRemaining">) =>
  Math.min(stock ?? 0, flashSaleUnitsRemaining ?? Infinity);

export function useCatalogProduct({
  productId,
  fallback,
}: {
  productId?: string;
  /** What the last screen already knew, shown until the answer arrives. */
  fallback: Partial<CatalogProductItem> & { id: string };
}) {
  const { data, isLoading, failure, refresh } = useCachedQuery<ProductApiItem>(
    productId ? `${API_BASE_URL}/catalog/products/${encodeURIComponent(productId)}` : null,
    {
      staleTimeMs: CACHE_STALE.detail,
      event: "catalog.product.changed",
      concerns: (payload) => (payload as { product_id?: string } | undefined)?.product_id === productId,
    },
  );
  const product = useMemo(() => (data ? mapProduct(data) : buildFallbackProduct(fallback)), [data, fallback]);

  return {
    product,
    isLoading,
    failure,
    refresh,
    // Only a real "not found" means gone. A dropped connection must not stop a sale.
    isUnavailable: failure instanceof CachedFetchError && failure.status === 404,
  };
}
