import type { PackageSize, VendorProduct, VendorProductChanges, VendorProductInput } from "@/types/store";
import { parseCedis } from "@/utils/priceInput";

export const PRODUCT_PHOTOS_MAX = 10;
export const PRODUCT_NAME_MAX = 255;
export const PRODUCT_DESCRIPTION_MAX = 1000;
const OPTIONS_MAX = 255;
const SPECS_MAX = 3000;

/**
 * One photo. Order is the order shoppers see, and the first is the cover. `stored` is
 * the address exactly as ODOS holds it: sent back changed in any way, it would be
 * taken for a different photo and the original deleted.
 */
export type ProductPhoto = { uri: string; stored?: string };

export const PACKAGE_SIZES: { value: PackageSize; label: string; detail?: string }[] = [
  { value: "small", label: "Fits in a backpack" },
  { value: "medium", label: "Fits a delivery box" },
  { value: "large", label: "Needs a car or van", detail: "Adds GH₵10 to the shopper’s delivery" },
];

/** Amounts stay as text until the save, so what was typed is what is sent. */
export type ProductDraft = {
  photos: ProductPhoto[];
  name: string;
  description: string;
  category: string;
  categorySlug: string;
  subcategory: string;
  price: string;
  compareAt: string;
  stock: string;
  colors: string[];
  sizes: string[];
  specifications: string;
  isReturnable: boolean;
  packageSize: PackageSize;
  isNegotiable: boolean;
  floor: string;
  maxQuantity: string;
  note: string;
};

export type ProductErrors = Partial<Record<keyof ProductDraft, string>>;

export const EMPTY_PRODUCT: ProductDraft = {
  photos: [],
  name: "",
  description: "",
  category: "",
  categorySlug: "",
  subcategory: "",
  price: "",
  compareAt: "",
  stock: "",
  colors: [],
  sizes: [],
  specifications: "",
  isReturnable: true,
  packageSize: "small",
  isNegotiable: false,
  floor: "",
  maxQuantity: "",
  note: "",
};

const amountText = (value?: number | null) => (value == null ? "" : String(value));

export function productDraft(product: VendorProduct): ProductDraft {
  return {
    photos: product.photos,
    name: product.name,
    description: product.description,
    category: product.category,
    categorySlug: product.categorySlug ?? "",
    subcategory: product.subcategory ?? "",
    price: amountText(product.price),
    // At or under the price it is no discount, which is how one is taken off.
    compareAt: product.oldPrice && product.oldPrice > product.price ? amountText(product.oldPrice) : "",
    stock: amountText(product.stock),
    colors: product.colorOptions ?? [],
    sizes: product.sizeOptions ?? [],
    specifications: (product.specifications ?? []).join("\n"),
    isReturnable: product.isReturnable ?? true,
    packageSize: product.packageSize ?? "small",
    isNegotiable: Boolean(product.isNegotiable),
    floor: amountText(product.minAcceptablePrice),
    maxQuantity: amountText(product.negotiationMaxQuantity),
    note: product.negotiationNote ?? "",
  };
}

/** Adds one or more options from a text box. A comma separates them, here and in the API. */
export function addOptions(current: string[], text: string): string[] {
  const next = [...current];
  for (const option of text.split(",").map((part) => part.trim()).filter(Boolean)) {
    if (!next.some((kept) => kept.toLowerCase() === option.toLowerCase())) next.push(option);
  }
  return next;
}

const lines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const same = (left: readonly string[], right: readonly string[]) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

/** What is wrong with the draft, field by field, and the product it describes. */
export function readProductDraft(
  draft: ProductDraft,
  saved?: VendorProduct | null,
): { errors: ProductErrors; input: VendorProductInput } {
  const errors: ProductErrors = {};
  const price = parseCedis(draft.price);
  const compareAt = parseCedis(draft.compareAt);
  const floor = parseCedis(draft.floor);
  const specifications = lines(draft.specifications);

  // An older product may have none, and its price must still be easy to correct.
  const hadPhotos = saved ? productDraft(saved).photos.length > 0 : true;
  if (hadPhotos && draft.photos.length === 0) errors.photos = "Add at least one photo.";
  if (!draft.name.trim()) errors.name = "Give the product a name.";
  // A new product goes out under its name until the seller writes more.
  if (saved && !draft.description.trim()) errors.description = "Add a description. Shoppers read it before they buy.";
  if (!draft.category.trim()) errors.category = "Choose a category so shoppers can find it.";

  if (price.problem) errors.price = price.problem;
  else if (!price.amount) errors.price = "Set a price.";
  if (compareAt.problem) errors.compareAt = compareAt.problem;
  else if (compareAt.amount != null && price.amount && compareAt.amount <= price.amount) {
    errors.compareAt = "This has to be higher than the price for a discount to show.";
  }
  if (!/^\d+$/.test(draft.stock.trim())) errors.stock = "Enter how many you have. Use 0 if there are none.";

  if (draft.colors.join(", ").length > OPTIONS_MAX) errors.colors = "That is too many colours. Remove a few.";
  if (draft.sizes.join(", ").length > OPTIONS_MAX) errors.sizes = "That is too many sizes. Remove a few.";
  if (specifications.join("\n").length > SPECS_MAX) errors.specifications = "Shorten the details to 3,000 characters.";

  // The API keeps the old list when it is sent an empty one, so an emptied list
  // would come back. Say so here rather than let the save look as if it worked.
  if (saved?.colorOptions?.length && draft.colors.length === 0) errors.colors = "Keep at least one colour. ODOS can’t remove the last one yet.";
  if (saved?.sizeOptions?.length && draft.sizes.length === 0) errors.sizes = "Keep at least one size. ODOS can’t remove the last one yet.";
  if (saved?.specifications?.length && specifications.length === 0) {
    errors.specifications = "Keep at least one line. ODOS can’t remove the last one yet.";
  }

  if (draft.isNegotiable) {
    if (floor.problem) errors.floor = floor.problem;
    else if (floor.amount != null && price.amount && floor.amount >= price.amount) {
      errors.floor = "This is at or above your price, so no offer could reach it.";
    }
    const most = draft.maxQuantity.trim();
    if (most && !(Number(most) >= 1 && Number(most) <= 99)) errors.maxQuantity = "Enter a number from 1 to 99, or leave it blank.";
    if (saved?.isNegotiable && saved.negotiationNote && !draft.note.trim()) {
      errors.note = "ODOS can’t remove a saved note yet. Change it instead.";
    }
  }

  return {
    errors,
    input: {
      name: draft.name.trim(),
      description: draft.description.trim() || draft.name.trim(),
      category: draft.category.trim(),
      categorySlug: draft.categorySlug.trim() || undefined,
      subcategory: draft.subcategory.trim() || undefined,
      price: price.amount ?? 0,
      oldPrice: compareAt.amount ?? undefined,
      stock: Number(draft.stock) || 0,
      imageUris: draft.photos.map((photo) => photo.uri),
      colorOptions: draft.colors,
      sizeOptions: draft.sizes,
      specifications,
      isReturnable: draft.isReturnable,
      packageSize: draft.packageSize,
      isNegotiable: draft.isNegotiable,
      minAcceptablePrice: draft.isNegotiable ? (floor.amount ?? undefined) : undefined,
      negotiationMaxQuantity: draft.isNegotiable && draft.maxQuantity.trim() ? Number(draft.maxQuantity) : undefined,
      negotiationNote: draft.isNegotiable ? draft.note.trim() || undefined : undefined,
    },
  };
}

/**
 * Only what the seller changed.
 *
 * Sending the whole record would write back the stock this phone read earlier,
 * undoing any sale made since. It would also be compared field by field for review,
 * and a product goes off the shop while it is reviewed.
 */
export function productChanges(saved: VendorProduct, draft: ProductDraft, input: VendorProductInput): VendorProductChanges {
  const before = productDraft(saved);
  const changes: VendorProductChanges = {};
  if (input.name !== saved.name.trim()) changes.name = input.name;
  if (input.description !== saved.description.trim()) changes.description = input.description;
  if (draft.category !== before.category || draft.categorySlug !== before.categorySlug || draft.subcategory !== before.subcategory) {
    changes.category = input.category;
    changes.categorySlug = input.categorySlug;
    changes.subcategory = input.subcategory ?? "";
  }
  if (input.price !== saved.price || (parseCedis(before.compareAt).amount ?? undefined) !== input.oldPrice) {
    changes.price = input.price;
    changes.oldPrice = input.oldPrice ?? null;
  }
  if (draft.stock.trim() !== before.stock) changes.stock = input.stock;
  if (!same(draft.colors, before.colors)) changes.colorOptions = draft.colors;
  if (!same(draft.sizes, before.sizes)) changes.sizeOptions = draft.sizes;
  if (!same(input.specifications ?? [], saved.specifications ?? [])) changes.specifications = input.specifications;
  if (draft.isReturnable !== before.isReturnable) changes.isReturnable = draft.isReturnable;
  if (draft.packageSize !== before.packageSize) changes.packageSize = draft.packageSize;
  if (
    draft.isNegotiable !== before.isNegotiable ||
    (draft.isNegotiable &&
      (input.minAcceptablePrice !== saved.minAcceptablePrice ||
        input.negotiationMaxQuantity !== saved.negotiationMaxQuantity ||
        draft.note.trim() !== before.note.trim()))
  ) {
    changes.negotiation = {
      on: draft.isNegotiable,
      floor: input.minAcceptablePrice,
      maxQuantity: input.negotiationMaxQuantity,
      note: input.negotiationNote,
      // A floor or a cap can only be taken away by turning offers off and on again.
      reset:
        draft.isNegotiable &&
        Boolean(saved.isNegotiable) &&
        ((saved.minAcceptablePrice != null && input.minAcceptablePrice == null) ||
          (saved.negotiationMaxQuantity != null && input.negotiationMaxQuantity == null)),
    };
  }
  if (!same(draft.photos.map((photo) => photo.uri), before.photos.map((photo) => photo.uri))) {
    changes.photos = draft.photos;
  }
  return changes;
}

/** Whether a save sends the product back to ODOS for review, taking it off the shop until then. */
export function needsReviewAgain(changes: VendorProductChanges) {
  return Boolean(
    changes.name !== undefined || changes.description !== undefined || changes.category !== undefined || changes.photos,
  );
}

/** A copy to edit. Stock starts empty: the copy is a different thing on the shelf. */
export function copyOfProduct(product: VendorProduct): ProductDraft {
  const draft = productDraft(product);
  return { ...draft, photos: draft.photos.map(({ uri }) => ({ uri })), name: `${product.name} (copy)`.slice(0, PRODUCT_NAME_MAX), stock: "" };
}
