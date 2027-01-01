import { ProductTile } from "@/components/cards/ProductTile";
import { productCardGapX, productCardGapY, rS } from "@/styles/responsive";
import { openProductDetail } from "@/utils/productNavigation";
import React from "react";

interface ProductCardProps {
  id: string;
  image: any;
  imageKey?: string;
  imageUrl?: string;
  title: string;
  category?: string;
  storeName?: string;
  price?: number;
  oldPrice?: number;
  discount?: string;
  rating?: number;
  reviews?: any;
  soldOut?: boolean;
  /** Optional width for grid layouts (e.g. search results); otherwise uses scaled default */
  cardWidth?: number;
  /** Optional override for horizontal spacing (margin-right) to tune grid gaps */
  horizontalSpacing?: number;
  sourceScreen?: string;
  storeId?: string;
  stock?: number;
  createdAt?: string;
  placementTags?: string[];
  colorOptions?: string[];
  sizeOptions?: string[];
  searchQuery?: string;
  trackingEvent?: "product_click" | "search_result_click";
}

export type { ProductCardProps };

const ProductCard: React.FC<ProductCardProps> = ({
  cardWidth,
  horizontalSpacing,
  sourceScreen,
  searchQuery,
  trackingEvent,
  ...product
}) => (
  <ProductTile
    product={product}
    width={cardWidth ?? rS(160)}
    style={{ marginRight: horizontalSpacing ?? productCardGapX(), marginBottom: productCardGapY() }}
    onPress={() =>
      openProductDetail(
        product,
        sourceScreen ? { sourceScreen, storeId: product.storeId, searchQuery, eventType: trackingEvent } : undefined,
      )
    }
  />
);

export default ProductCard;
