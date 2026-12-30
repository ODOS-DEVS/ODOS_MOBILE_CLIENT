import { API_BASE_URL } from "@/constants/auth";
import { resolveCatalogImage } from "@/constants/catalogImages";
import { ApiError } from "@/services/apiClient";
import {
  VENDOR_MAX_PAGE,
  buildHeaders,
  buildVendorListQuery,
  parseErrorMessage,
  parseResponse,
  requireAccessToken,
  type VendorListPage,
} from "@/services/sellerRequest";
import type { VendorProduct, VendorProductChanges, VendorProductInput } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { appendImageToFormData, resolveApiMediaUrl } from "@/utils/media";
import { cedisWire } from "@/utils/priceInput";

type VendorProductApi = {
  id: string;
  store_id?: string;
  vendor_id?: string;
  name?: string;
  description?: string;
  category?: string;
  category_slug?: string | null;
  subcategory?: string | null;
  price?: number;
  old_price?: number | null;
  discount?: string | null;
  stock?: number;
  reserved_stock?: number;
  available_stock?: number;
  image_key?: string | null;
  image_url?: string | null;
  image_urls?: string[] | null;
  placement_tags?: string[] | null;
  color_options?: string[] | null;
  size_options?: string[] | null;
  specifications?: string[] | null;
  is_returnable?: boolean | null;
  package_size?: VendorProduct["packageSize"] | null;
  is_negotiable?: boolean | null;
  min_acceptable_price?: number | null;
  negotiation_max_quantity?: number | null;
  negotiation_note?: string | null;
  status?: string;
  created_at?: string;
  updated_at?: string;
};

function mapProduct(payload: VendorProductApi): VendorProduct {
  const imageUrls =
    payload.image_urls?.map((value) => resolveApiMediaUrl(value) ?? value) ?? undefined;
  const primaryImageUrl = resolveApiMediaUrl(payload.image_url) ?? imageUrls?.[0];
  return {
    id: payload.id,
    storeId: payload.store_id ?? "",
    vendorId: payload.vendor_id ?? "",
    name: payload.name ?? "",
    description: payload.description ?? "",
    category: payload.category ?? "",
    categorySlug: payload.category_slug ?? undefined,
    subcategory: payload.subcategory ?? undefined,
    price: payload.price ?? 0,
    oldPrice: payload.old_price ?? undefined,
    discount: payload.discount ?? undefined,
    stock: payload.stock ?? 0,
    reservedStock: payload.reserved_stock ?? 0,
    availableStock:
      payload.available_stock ??
      Math.max(0, (payload.stock ?? 0) - (payload.reserved_stock ?? 0)),
    imageKey: payload.image_key ?? undefined,
    imageUrl: primaryImageUrl,
    imageUrls,
    photos: (payload.image_urls?.length ? payload.image_urls : payload.image_url ? [payload.image_url] : []).map((stored) => ({
      uri: resolveApiMediaUrl(stored) ?? stored,
      stored,
    })),
    placementTags: payload.placement_tags ?? undefined,
    colorOptions: payload.color_options ?? undefined,
    sizeOptions: payload.size_options ?? undefined,
    specifications: payload.specifications ?? undefined,
    isReturnable: payload.is_returnable ?? true,
    packageSize: payload.package_size ?? "small",
    isNegotiable: Boolean(payload.is_negotiable),
    minAcceptablePrice: payload.min_acceptable_price ?? undefined,
    negotiationMaxQuantity: payload.negotiation_max_quantity ?? undefined,
    negotiationNote: payload.negotiation_note ?? undefined,
    image: primaryImageUrl
      ? { uri: primaryImageUrl }
      : resolveCatalogImage(payload.image_key),
    status: (payload.status as VendorProduct["status"]) ?? "draft",
    createdAt: payload.created_at ?? new Date().toISOString(),
    updatedAt: payload.updated_at ?? new Date().toISOString(),
  };
}

export async function fetchVendorProducts(
  session: VendorSessionContext,
  page: VendorListPage = {},
) {
  const accessToken = requireAccessToken(session);
  const response = await fetch(
    `${API_BASE_URL}/vendor/products${buildVendorListQuery(page)}`,
    { headers: buildHeaders(accessToken) },
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await parseResponse<VendorProductApi[]>(response);
  return payload?.map(mapProduct) ?? [];
}

/** The floor and cap only mean something while offers are on; the API retires them when it is off. */
function appendNegotiation(formData: FormData, input: VendorProductInput) {
  if (typeof input.isNegotiable !== "boolean") return;
  formData.append("is_negotiable", String(input.isNegotiable));
  if (!input.isNegotiable) return;
  if (input.minAcceptablePrice != null) {
    formData.append("min_acceptable_price", cedisWire(input.minAcceptablePrice));
  }
  if (input.negotiationMaxQuantity != null) {
    formData.append("negotiation_max_quantity", String(input.negotiationMaxQuantity));
  }
  formData.append("negotiation_note", input.negotiationNote?.trim() ?? "");
}

/**
 * One product, wherever it sits in the catalogue.
 *
 * The API has no address for a single seller product, so this reads the list a
 * page at a time until it turns up. Null means the seller has no such product.
 */
export async function findVendorProduct(session: VendorSessionContext, productId: string) {
  for (let offset = 0; ; offset += VENDOR_MAX_PAGE) {
    const page = await fetchVendorProducts(session, { limit: VENDOR_MAX_PAGE, offset });
    const found = page.find((product) => product.id === productId);
    if (found) return found;
    if (page.length < VENDOR_MAX_PAGE) return null;
  }
}

/**
 * Only the price. Saving the whole record for this would also write back the stock
 * the phone loaded earlier, undoing any sale made since.
 */
export async function patchVendorProductPrice(
  session: VendorSessionContext,
  productId: string,
  input: { price: number; oldPrice?: number },
) {
  const accessToken = requireAccessToken(session);
  const formData = new FormData();
  formData.append("price", cedisWire(input.price));
  // The API reads a missing or blank compare-at as "leave alone", so taking a
  // discount off is sent as the price itself, which it shows as no discount.
  formData.append("old_price", cedisWire(input.oldPrice ?? input.price));
  const response = await fetch(`${API_BASE_URL}/vendor/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  });
  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }
  const payload = await parseResponse<VendorProductApi>(response);
  if (!payload) {
    throw new Error("The price didn't save. Try again.");
  }
  return mapProduct(payload);
}

export async function createVendorProduct(
  session: VendorSessionContext,
  input: VendorProductInput,
  /** Repeat it when retrying: the API then returns the first product instead of adding a copy. */
  idempotencyKey?: string,
) {
  const accessToken = requireAccessToken(session);
  const formData = new FormData();
  formData.append("name", input.name);
  formData.append("description", input.description);
  formData.append("category", input.category);
  if (input.categorySlug?.trim()) {
    formData.append("category_slug", input.categorySlug.trim());
  }
  formData.append("price", cedisWire(input.price));
  if (typeof input.oldPrice === "number" && Number.isFinite(input.oldPrice)) {
    formData.append("old_price", cedisWire(input.oldPrice));
  }
  formData.append("stock", String(input.stock));
  if (input.subcategory?.trim()) {
    formData.append("subcategory", input.subcategory.trim());
  }
  if (input.imageKey?.trim()) {
    formData.append("image_key", input.imageKey.trim());
  }
  if (input.imageUrl?.trim()) {
    formData.append("image_url", input.imageUrl.trim());
  }
  if (input.placementTags?.length) {
    formData.append("placement_tags", input.placementTags.join(", "));
  }
  if (input.colorOptions?.length) {
    formData.append("color_options", input.colorOptions.join(", "));
  }
  if (input.sizeOptions?.length) {
    formData.append("size_options", input.sizeOptions.join(", "));
  }
  if (input.specifications?.length) {
    formData.append("specifications", input.specifications.join("\n"));
  }
  formData.append("is_returnable", String(input.isReturnable ?? true));
  if (input.packageSize) formData.append("package_size", input.packageSize);
  appendNegotiation(formData, input);
  for (const [index, uri] of (input.imageUris ?? []).entries()) {
    await appendImageToFormData(formData, "images", uri, `product-image-${index + 1}`);
  }
  const response = await fetch(`${API_BASE_URL}/vendor/products`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await parseResponse<VendorProductApi>(response);
  if (!payload) {
    throw new Error("The product didn’t save. Try again.");
  }
  return mapProduct(payload);
}

async function sendProductPatch(accessToken: string, productId: string, formData: FormData) {
  const response = await fetch(`${API_BASE_URL}/vendor/products/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  });
  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }
  const payload = await parseResponse<VendorProductApi>(response);
  if (!payload) {
    throw new Error("The product didn't save. Try again.");
  }
  return payload;
}

/** Saves only what changed; everything left out of `changes` stays as it is on the server. */
export async function updateVendorProduct(
  session: VendorSessionContext,
  productId: string,
  changes: VendorProductChanges,
) {
  const accessToken = requireAccessToken(session);
  const { negotiation, photos } = changes;

  // A blank is read as "leave alone", so anything emptied is named in this list instead.
  const cleared: string[] = [];
  const formData = new FormData();
  if (changes.name !== undefined) formData.append("name", changes.name);
  if (changes.description !== undefined) formData.append("description", changes.description);
  if (changes.category !== undefined) {
    formData.append("category", changes.category);
    if (changes.categorySlug) formData.append("category_slug", changes.categorySlug);
    if (changes.subcategory) formData.append("subcategory", changes.subcategory);
    else cleared.push("subcategory");
  }
  if (changes.price !== undefined) {
    formData.append("price", cedisWire(changes.price));
    // No discount is sent as the price itself.
    formData.append("old_price", cedisWire(changes.oldPrice ?? changes.price));
  }
  if (changes.stock !== undefined) {
    formData.append("stock", String(changes.stock));
    if (changes.stockWas !== undefined) formData.append("stock_was", String(changes.stockWas));
  }
  const lists = [
    ["color_options", changes.colorOptions, ", "],
    ["size_options", changes.sizeOptions, ", "],
    ["specifications", changes.specifications, "\n"],
  ] as const;
  for (const [field, list, separator] of lists) {
    if (list?.length) formData.append(field, list.join(separator));
    else if (list) cleared.push(field);
  }
  if (changes.isReturnable !== undefined) formData.append("is_returnable", String(changes.isReturnable));
  if (changes.packageSize) formData.append("package_size", changes.packageSize);
  if (negotiation) {
    formData.append("is_negotiable", String(negotiation.on));
    if (negotiation.on) {
      if (negotiation.floor != null) formData.append("min_acceptable_price", cedisWire(negotiation.floor));
      else cleared.push("min_acceptable_price");
      if (negotiation.maxQuantity != null) formData.append("negotiation_max_quantity", String(negotiation.maxQuantity));
      else cleared.push("negotiation_max_quantity");
      if (negotiation.note) formData.append("negotiation_note", negotiation.note);
      else cleared.push("negotiation_note");
    }
  }
  if (cleared.length) formData.append("clear", cleared.join(","));

  const kept = photos?.flatMap((photo) => (photo.stored ? [photo.stored] : [])) ?? [];
  if (photos) {
    formData.append("image_urls", kept.join("\n"));
    for (const [index, photo] of photos.entries()) {
      if (!photo.stored) await appendImageToFormData(formData, "images", photo.uri, `product-image-${index + 1}`);
    }
  }
  const payload = await sendProductPatch(accessToken, productId, formData);

  // The API puts new photos after the kept ones. When one belongs earlier, such as a
  // new cover, a second save puts them in the order the seller chose.
  const saved = payload.image_urls ?? [];
  if (photos && saved.length === photos.length) {
    const added = saved.slice(kept.length);
    const wanted = photos.map((photo) => photo.stored ?? added.shift()!);
    if (wanted.some((url, index) => url !== saved[index])) {
      const order = new FormData();
      order.append("image_urls", wanted.join("\n"));
      return mapProduct(await sendProductPatch(accessToken, productId, order));
    }
  }
  return mapProduct(payload);
}

export async function deleteVendorProduct(session: VendorSessionContext, productId: string) {
  const accessToken = requireAccessToken(session);
  const response = await fetch(
    `${API_BASE_URL}/vendor/products/${encodeURIComponent(productId)}`,
    {
      method: "DELETE",
      headers: buildHeaders(accessToken),
    },
  );

  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }
}

export async function updateVendorProductStatus(
  session: VendorSessionContext,
  productId: string,
  status: "active" | "hidden",
) {
  const accessToken = requireAccessToken(session);
  const response = await fetch(
    `${API_BASE_URL}/vendor/products/${encodeURIComponent(productId)}/status`,
    {
      method: "PATCH",
      headers: buildHeaders(accessToken),
      body: JSON.stringify({ status }),
    },
  );

  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }

  const payload = await parseResponse<VendorProductApi>(response);
  if (!payload) {
    throw new Error("The product status response was empty.");
  }
  return mapProduct(payload);
}

export async function patchVendorProductStock(
  session: VendorSessionContext,
  productId: string,
  stock: number,
  /** The count they were looking at, so a sale made since is not undone. */
  stockWas: number,
) {
  const accessToken = requireAccessToken(session);
  const response = await fetch(
    `${API_BASE_URL}/vendor/products/${encodeURIComponent(productId)}/stock`,
    {
      method: "PATCH",
      headers: buildHeaders(accessToken),
      body: JSON.stringify({ stock, stock_was: stockWas }),
    },
  );

  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }

  const payload = await parseResponse<VendorProductApi>(response);
  if (!payload) {
    throw new Error("The stock update response was empty.");
  }
  return mapProduct(payload);
}

export async function bulkUpdateVendorProducts(
  session: VendorSessionContext,
  input: {
    productIds: string[];
    stock?: number;
    status?: "active" | "hidden";
  },
) {
  const accessToken = requireAccessToken(session);
  const response = await fetch(`${API_BASE_URL}/vendor/products/bulk`, {
    method: "PATCH",
    headers: buildHeaders(accessToken),
    body: JSON.stringify({
      product_ids: input.productIds,
      stock: input.stock,
      status: input.status,
    }),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await parseResponse<VendorProductApi[]>(response);
  return payload?.map(mapProduct) ?? [];
}
