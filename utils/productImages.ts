import { resolveCatalogImage } from "@/constants/catalogImages";
import { resolveApiMediaUrl } from "@/utils/media";
import type { ImageSourcePropType } from "react-native";

const MOST = 8;
/** Stands in for a missing photo. The gallery has something better to show then. */
const STOCK_PHOTO = resolveCatalogImage(null);

/** Every photo of a product once, the main one first. */
export function productImages(product: { image?: unknown; imageUrl?: string; imageUrls?: string[] }): ImageSourcePropType[] {
  const urls = [product.imageUrl, ...(product.imageUrls ?? [])].map((url) => resolveApiMediaUrl(url)).filter((url): url is string => Boolean(url));
  const unique = [...new Set(urls)].slice(0, MOST).map((uri) => ({ uri }));
  return unique.length > 0 || !product.image || product.image === STOCK_PHOTO ? unique : [product.image as ImageSourcePropType];
}
