import { API_BASE_URL } from "@/constants/auth";
import { resolveApiMediaUrl, resolveImageSource } from "@/utils/media";
import type { ImageSourcePropType } from "react-native";

type ProductImageSnapshot = {
  image_url: string | null;
  image_key: string | null;
};

const productImageCache = new Map<string, ProductImageSnapshot>();

export function buildOrderItemImagePayload(item: {
  image?: { uri?: string } | number | null;
  imageKey?: string | null;
  imageUrl?: string | null;
}) {
  const image_url =
    resolveApiMediaUrl(item.imageUrl) ??
    (item.image &&
    typeof item.image === "object" &&
    "uri" in item.image &&
    typeof item.image.uri === "string"
      ? resolveApiMediaUrl(item.image.uri) ?? item.image.uri
      : null);

  return {
    image_url,
    image_key: item.imageKey?.trim() || null,
  };
}

export function resolveOrderItemImageSource(item: {
  image_url?: string | null;
  image_key?: string | null;
}): ImageSourcePropType {
  const resolvedUrl = resolveApiMediaUrl(item.image_url);
  if (resolvedUrl) {
    return { uri: resolvedUrl };
  }

  const imageKey = item.image_key?.trim();
  if (imageKey) {
    return resolveImageSource(null, imageKey);
  }

  return resolveImageSource(null, "bag");
}

export async function getProductImageSnapshot(
  productId: string,
): Promise<ProductImageSnapshot | null> {
  const cached = productImageCache.get(productId);
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/catalog/products/${encodeURIComponent(productId)}`,
    );
    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      image_url?: string | null;
      image_key?: string | null;
    };
    const snapshot: ProductImageSnapshot = {
      image_url: payload.image_url ?? null,
      image_key: payload.image_key ?? null,
    };
    productImageCache.set(productId, snapshot);
    return snapshot;
  } catch {
    return null;
  }
}
