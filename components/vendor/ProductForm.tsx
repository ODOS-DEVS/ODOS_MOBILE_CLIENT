import { BottomBar, Button, Chip, formatPrice, ListRow, Notice, RowGroup, Sheet, TextField, ToggleRow, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { Choice, ChoiceGroup } from "@/components/vendor/orders/Choice";
import { OptionsEditor } from "@/components/vendor/OptionsEditor";
import { ProductPhotos } from "@/components/vendor/ProductPhotos";
import { SelectField } from "@/components/vendor/SelectField";
import { SaveButton, SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { useToast } from "@/context/ToastContext";
import { useCatalogCategories } from "@/hooks/useCatalog";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { ApiError } from "@/services/apiClient";
import { useStoreStore } from "@/stores/storeStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorProduct } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { findCatalogCategoryForProduct } from "@/utils/catalogTaxonomy";
import {
  copyOfProduct,
  EMPTY_PRODUCT,
  needsReviewAgain,
  PACKAGE_SIZES,
  PRODUCT_DESCRIPTION_MAX,
  PRODUCT_NAME_MAX,
  productChanges,
  productDraft,
  readProductDraft,
  type ProductDraft,
  type ProductErrors,
} from "@/utils/productForm";
import { parseCedis } from "@/utils/priceInput";
import { plural } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

const COLORS = ["Black", "White", "Brown", "Blue", "Red", "Green", "Navy", "Pink", "Gold"] as const;
const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "39", "40", "41", "42", "43", "44"] as const;

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

type Part = "words" | "discount" | "options" | "package" | "details" | "rules";

/** Where each problem is put right, for the parts that open on their own. */
const PART_OF: Partial<Record<keyof ProductDraft, Part>> = {
  description: "words",
  compareAt: "discount",
  colors: "options",
  sizes: "options",
  specifications: "details",
  floor: "rules",
  maxQuantity: "rules",
  note: "rules",
};

const PART_TITLE: Record<Part, string> = {
  words: "Description",
  discount: "Discount",
  options: "Colours and sizes",
  package: "Package size",
  details: "Specifications",
  rules: "Returns and offers",
};

const some = (count: number, one: string) => (count ? plural(count, one) : null);

/**
 * Add, copy or edit a product. A photo, a name, a price, a count and a category put it on
 * sale; everything else says what it is now and opens on its own.
 */
export function ProductForm({
  session,
  product,
  copyFrom,
}: {
  session: VendorSessionContext;
  product?: VendorProduct;
  copyFrom?: VendorProduct;
}) {
  const { horizontalPadding } = useResponsive();
  const { showSuccessToast, showErrorToast } = useToast();
  const { categories, isLoading: loadingCategories } = useCatalogCategories();
  const createProduct = useStoreStore((state) => state.createProduct);
  const updateProduct = useStoreStore((state) => state.updateProduct);
  const saving = useStoreStore((state) => state.isSavingProduct);
  const products = useStoreStore((state) => state.products);

  const [start] = useState(() => (product ? productDraft(product) : copyFrom ? copyOfProduct(copyFrom) : EMPTY_PRODUCT));
  const [draft, setDraft] = useState<ProductDraft>(start);
  const [errors, setErrors] = useState<ProductErrors>({});
  const [done, setDone] = useState(false);
  /** The count an edit replaces. */
  const [counted, setCounted] = useState(product?.stock);
  const [part, setPart] = useState<Part>("words");
  const [partOpen, setPartOpen] = useState(false);
  const openPart = (next: Part) => {
    setPart(next);
    setPartOpen(true);
  };
  // Kept across retries, so a product the server did save comes back instead of a copy.
  const [createKey] = useState(newKey);

  useUnsavedGuard(draft !== start && !done, product ? "Your changes to this product will be lost." : "This product hasn’t been added yet.");

  // Leaves once the guard above has let go.
  const leaving = useRef(false);
  useEffect(() => {
    if (!done || leaving.current) return;
    leaving.current = true;
    if (router.canGoBack()) router.back();
    else router.replace("/vendor/products" as never);
  }, [done]);

  const change = (patch: Partial<ProductDraft>) => {
    setDraft((now) => ({ ...now, ...patch }));
    setErrors((now) => {
      const next = { ...now };
      for (const key of Object.keys(patch)) delete next[key as keyof ProductDraft];
      return next;
    });
  };

  const category = findCatalogCategoryForProduct(categories, draft);
  const categoryOptions = useMemo(() => categories.map((entry) => ({ value: entry.slug, label: entry.title })), [categories]);
  // Most shops sell in two or three categories, so theirs are one tap.
  const usual = useMemo(() => {
    const used = new Map<string, number>();
    for (const { categorySlug } of products) if (categorySlug) used.set(categorySlug, (used.get(categorySlug) ?? 0) + 1);
    return [...used].sort((a, b) => b[1] - a[1]).flatMap(([slug]) => categories.find((entry) => entry.slug === slug) ?? []).slice(0, 3);
  }, [categories, products]);
  const chooseCategory = (slug: string) => {
    const next = categories.find((entry) => entry.slug === slug);
    if (next && slug !== category?.slug) change({ category: next.title, categorySlug: next.slug, subcategory: "" });
  };
  const subcategoryOptions = [
    { value: "", label: "None" },
    ...(category?.subcategories ?? []).map((name) => ({ value: name, label: name })),
  ];

  const changes = product ? productChanges(product, draft, readProductDraft(draft, product).input) : null;
  const backToReview = Boolean(changes && product?.status !== "pending" && needsReviewAgain(changes));

  const save = async () => {
    const { errors: problems, input } = readProductDraft(draft, product);
    setErrors(problems);
    const first = Object.values(problems)[0];
    if (first) {
      // Something on the page itself is seen without opening anything.
      const wrong = Object.keys(problems) as (keyof ProductDraft)[];
      const hidden = wrong.every((key) => PART_OF[key]) ? PART_OF[wrong[0]] : undefined;
      if (hidden) openPart(hidden);
      showErrorToast(first);
      return;
    }
    try {
      if (product) {
        await updateProduct(session, product.id, { ...productChanges(product, draft, input), stockWas: counted });
        showSuccessToast(backToReview ? "Saved. ODOS will review it before it shows again." : "Product saved");
      } else {
        await createProduct(session, input, createKey);
        showSuccessToast("Product added. ODOS will review it before it goes live.");
      }
      setDone(true);
    } catch (error) {
      if (product && error instanceof ApiError && error.status === 409) {
        const fresh = useStoreStore.getState().products.find((entry) => entry.id === product.id);
        if (fresh) {
          setCounted(fresh.stock);
          change({ stock: String(fresh.stock) });
        }
      }
      // Deleted on another phone: there is nothing left to edit.
      if (product && error instanceof ApiError && error.status === 404) setDone(true);
      showErrorToast(error instanceof Error ? error.message : "We couldn’t save this product. Try again.");
    }
  };

  // What each part says now, so nothing has to be opened to be checked.
  const rows: { part: Part; now: string }[] = [
    { part: "words", now: draft.description.trim().split("\n")[0] || "Not written yet" },
    { part: "package", now: PACKAGE_SIZES.find((size) => size.value === draft.packageSize)!.label },
    { part: "options", now: [some(draft.colors.length, "colour"), some(draft.sizes.length, "size")].filter(Boolean).join(", ") || "None" },
    { part: "discount", now: draft.compareAt ? `Was ${formatPrice(parseCedis(draft.compareAt).amount ?? 0)}` : "None" },
    { part: "details", now: some(draft.specifications.split("\n").filter((line) => line.trim()).length, "fact") ?? "None" },
    { part: "rules", now: `${draft.isReturnable ? "Can be returned" : "No returns"}, ${draft.isNegotiable ? "takes offers" : "no offers"}` },
  ];

  return (
    <SellerScreen
      title={product ? "Edit product" : "Add product"}
      requires="products"
      footer={
        <BottomBar>
          <SaveButton label={product ? "Save changes" : "Add product"} saving={saving} disabled={Boolean(product) && draft === start} onPress={() => void save()} />
        </BottomBar>
      }
    >
      <SellerScroll>
        {backToReview ? (
          <Notice tone="warning" message="Changing the photos, name, description or category sends this product back to ODOS for review. It stays off your shop until it’s approved." />
        ) : product?.status === "suspended" ? (
          <Notice tone="danger" title="Suspended by ODOS" message="Shoppers can’t see this product. Contact support to sort it out." />
        ) : null}

        <ProductPhotos photos={draft.photos} onChange={(photos) => change({ photos })} errorMessage={errors.photos} inset={horizontalPadding} />

        <View>
          <TextField
            label="Product name"
            value={draft.name}
            onChangeText={(name) => change({ name })}
            errorMessage={errors.name}
            placeholder="Handwoven raffia tote"
            maxLength={PRODUCT_NAME_MAX}
          />
          <View style={styles.pair}>
            <CedisField label="Price" value={draft.price} onChangeText={(price) => change({ price })} errorMessage={errors.price} containerStyle={styles.price} />
            <TextField
              label="Stock"
              value={draft.stock}
              onChangeText={(stock) => change({ stock: stock.replace(/\D/g, "") })}
              errorMessage={errors.stock}
              keyboardType="number-pad"
              maxLength={6}
              containerStyle={styles.stock}
            />
          </View>
          <SelectField
            label="Category"
            value={category?.slug ?? draft.category}
            placeholder="Choose a category"
            options={categoryOptions}
            loading={loadingCategories}
            errorMessage={errors.category}
            onChange={chooseCategory}
          />
          {!product && !category && usual.length ? (
            <View style={styles.usual}>
              {usual.map((entry) => (
                <Chip key={entry.slug} label={entry.title} onPress={() => chooseCategory(entry.slug)} />
              ))}
            </View>
          ) : null}
          {category?.subcategories?.length ? (
            <SelectField
              label="Subcategory"
              hint="Optional"
              value={draft.subcategory}
              placeholder="None"
              options={subcategoryOptions}
              onChange={(subcategory) => change({ subcategory })}
            />
          ) : null}
        </View>

        <View style={styles.rest}>
          <Txt variant="heading">{product ? "More about it" : "Add more if you like"}</Txt>
          <RowGroup>
            {rows.map((row, index) => (
              <ListRow
                key={row.part}
                divider={index < rows.length - 1}
                title={PART_TITLE[row.part]}
                description={row.now}
                badge={Object.keys(errors).some((key) => PART_OF[key as keyof ProductDraft] === row.part) ? { label: "Fix this", tone: "danger" } : undefined}
                onPress={() => openPart(row.part)}
              />
            ))}
          </RowGroup>
        </View>

        {product?.status === "suspended" ? (
          <Button
            label="Contact support"
            variant="outline"
            onPress={() => router.push({ pathname: "/screens/support/chat", params: { subject: `Suspended product: ${product.name}` } } as never)}
          />
        ) : null}
      </SellerScroll>

      <Sheet open={partOpen} onClose={() => setPartOpen(false)} title={PART_TITLE[part]} footer={<Button full size="lg" label="Done" onPress={() => setPartOpen(false)} />}>
        {part === "words" ? (
          <TextField
            label="What should shoppers know?"
            hint={`${draft.description.length} of ${PRODUCT_DESCRIPTION_MAX}`}
            value={draft.description}
            onChangeText={(description) => change({ description })}
            errorMessage={errors.description}
            helperText={product ? undefined : "Left empty, shoppers see the product name here."}
            placeholder="What it is, what it’s made of, and who it suits"
            maxLength={PRODUCT_DESCRIPTION_MAX}
            multiline
            numberOfLines={6}
          />
        ) : part === "discount" ? (
          <CedisField
            label="Price before the discount"
            value={draft.compareAt}
            onChangeText={(compareAt) => change({ compareAt })}
            errorMessage={errors.compareAt}
            helperText="Shown crossed out beside your price."
          />
        ) : part === "options" ? (
          <View>
            <OptionsEditor label="Colours" placeholder="Type a colour" values={draft.colors} suggestions={COLORS} onChange={(next) => change({ colors: next })} errorMessage={errors.colors} />
            <OptionsEditor label="Sizes" placeholder="Type a size" values={draft.sizes} suggestions={SIZES} onChange={(sizes) => change({ sizes })} errorMessage={errors.sizes} />
          </View>
        ) : part === "package" ? (
          <ChoiceGroup title="How big is it once packed?" hint="We send a rider who can carry it.">
            {PACKAGE_SIZES.map((size) => (
              <Choice key={size.value} label={size.label} detail={size.detail} picked={draft.packageSize === size.value} onPick={() => change({ packageSize: size.value })} />
            ))}
          </ChoiceGroup>
        ) : part === "details" ? (
          <TextField
            label="The facts"
            hint="One per line"
            value={draft.specifications}
            onChangeText={(specifications) => change({ specifications })}
            errorMessage={errors.specifications}
            placeholder={"100% raffia\n38 cm wide"}
            multiline
            numberOfLines={6}
          />
        ) : (
          <View>
            <ToggleRow title="Customers can return this" value={draft.isReturnable} onChange={(isReturnable) => change({ isReturnable })} style={styles.flush} />
            <ToggleRow
              title="Shoppers can make an offer"
              description="You decide on every offer."
              value={draft.isNegotiable}
              onChange={(isNegotiable) => change({ isNegotiable })}
              style={styles.flush}
            />
            {draft.isNegotiable ? (
              <View style={styles.offers}>
                <CedisField
                  label="Lowest price you would accept"
                  hint="Optional"
                  value={draft.floor}
                  onChangeText={(floor) => change({ floor })}
                  errorMessage={errors.floor}
                  helperText="Private. Shoppers never see it."
                />
                <TextField
                  label="Most units per agreement"
                  hint="Optional"
                  value={draft.maxQuantity}
                  onChangeText={(text) => change({ maxQuantity: text.replace(/\D/g, "") })}
                  errorMessage={errors.maxQuantity}
                  helperText="Left blank, your stock decides."
                  keyboardType="number-pad"
                  maxLength={2}
                />
                <TextField
                  label="Note to shoppers"
                  hint="Optional"
                  value={draft.note}
                  onChangeText={(note) => change({ note })}
                  errorMessage={errors.note}
                  placeholder="Bulk orders welcome"
                  helperText="Shown beside the offer button."
                  maxLength={255}
                />
              </View>
            ) : null}
          </View>
        )}
      </Sheet>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: "row", gap: 12 },
  price: { flex: 1 },
  stock: { width: 112 },
  usual: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: -4, marginBottom: 16 },
  rest: { gap: 12 },
  flush: { paddingHorizontal: 0 },
  offers: { paddingTop: 12 },
});
