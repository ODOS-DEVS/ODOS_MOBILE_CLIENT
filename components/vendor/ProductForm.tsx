import { BottomBar, Button, Icon, Notice, Press, TextField, ToggleRow, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { OptionsEditor } from "@/components/vendor/OptionsEditor";
import { ProductPhotos } from "@/components/vendor/ProductPhotos";
import { SelectField } from "@/components/vendor/SelectField";
import { SaveButton, SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useCatalogCategories } from "@/hooks/useCatalog";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { useStoreStore } from "@/stores/storeStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorProduct } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { findCatalogCategoryForProduct } from "@/utils/catalogTaxonomy";
import {
  copyOfProduct,
  EMPTY_PRODUCT,
  needsReviewAgain,
  PRODUCT_DESCRIPTION_MAX,
  PRODUCT_NAME_MAX,
  productChanges,
  productDraft,
  readProductDraft,
  type ProductDraft,
  type ProductErrors,
} from "@/utils/productForm";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

const COLORS = ["Black", "White", "Brown", "Blue", "Red", "Green", "Navy", "Pink", "Gold"] as const;
const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "39", "40", "41", "42", "43", "44"] as const;

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/**
 * Add, copy or edit a product. What a shopper decides on comes first, in the order a
 * seller holding the item can answer it; the rest waits behind "More details".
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
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { showSuccessToast, showErrorToast } = useToast();
  const { categories, isLoading: loadingCategories } = useCatalogCategories();
  const createProduct = useStoreStore((state) => state.createProduct);
  const updateProduct = useStoreStore((state) => state.updateProduct);
  const saving = useStoreStore((state) => state.isSavingProduct);

  const [start] = useState(() => (product ? productDraft(product) : copyFrom ? copyOfProduct(copyFrom) : EMPTY_PRODUCT));
  const [draft, setDraft] = useState<ProductDraft>(start);
  const [errors, setErrors] = useState<ProductErrors>({});
  const [done, setDone] = useState(false);
  const [showMore, setShowMore] = useState(
    Boolean(start.compareAt || start.colors.length || start.sizes.length || start.specifications || start.isNegotiable || !start.isReturnable),
  );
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
      if (problems.compareAt || problems.colors || problems.sizes || problems.specifications || problems.floor || problems.maxQuantity || problems.note) {
        setShowMore(true);
      }
      showErrorToast(first);
      return;
    }
    try {
      if (product) {
        await updateProduct(session, product.id, productChanges(product, draft, input));
        showSuccessToast(backToReview ? "Saved. ODOS will review it before it shows again." : "Product saved");
      } else {
        await createProduct(session, input, createKey);
        showSuccessToast("Product added. ODOS will review it before it goes live.");
      }
      setDone(true);
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t save this product. Try again.");
    }
  };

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
            onChange={(slug) => {
              const next = categories.find((entry) => entry.slug === slug);
              if (next && slug !== category?.slug) change({ category: next.title, categorySlug: next.slug, subcategory: "" });
            }}
          />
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
          <TextField
            label="Description"
            hint={`${draft.description.length} of ${PRODUCT_DESCRIPTION_MAX}`}
            value={draft.description}
            onChangeText={(description) => change({ description })}
            errorMessage={errors.description}
            placeholder="What it is, what it’s made of, and who it suits"
            maxLength={PRODUCT_DESCRIPTION_MAX}
            multiline
            numberOfLines={4}
          />
        </View>

        <View>
          <Press
            onPress={() => setShowMore(!showMore)}
            sink={0.99}
            accessibilityState={{ expanded: showMore }}
            style={[styles.more, { borderColor: colors.line }]}
          >
            <View style={styles.price}>
              <Txt variant="subheading">More details</Txt>
              <Txt variant="small" color="muted">
                Discount, colours, sizes, returns and offers
              </Txt>
            </View>
            <Icon name={showMore ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
          </Press>
          {showMore ? (
            <View style={styles.extra}>
              <CedisField
                label="Compare-at price"
                hint="Optional"
                value={draft.compareAt}
                onChangeText={(compareAt) => change({ compareAt })}
                errorMessage={errors.compareAt}
                helperText="Shown struck through beside your price."
              />
              <OptionsEditor label="Colours" placeholder="Type a colour" values={draft.colors} suggestions={COLORS} onChange={(next) => change({ colors: next })} errorMessage={errors.colors} />
              <OptionsEditor label="Sizes" placeholder="Type a size" values={draft.sizes} suggestions={SIZES} onChange={(sizes) => change({ sizes })} errorMessage={errors.sizes} />
              <TextField
                label="Specifications"
                hint="One per line"
                value={draft.specifications}
                onChangeText={(specifications) => change({ specifications })}
                errorMessage={errors.specifications}
                placeholder={"100% raffia\n38 cm wide"}
                multiline
                numberOfLines={4}
              />
              <ToggleRow
                title="Customers can return this"
                value={draft.isReturnable}
                onChange={(isReturnable) => change({ isReturnable })}
                style={styles.flush}
                divider
              />
              <ToggleRow
                title="Shoppers can make an offer"
                description="You decide on every offer."
                value={draft.isNegotiable}
                onChange={(isNegotiable) => change({ isNegotiable })}
                style={styles.flush}
              />
              {draft.isNegotiable ? (
                <SellerSection title="Offers" gap={12} style={styles.offers}>
                  <View>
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
                </SellerSection>
              ) : null}
            </View>
          ) : null}
        </View>

        {product?.status === "suspended" ? (
          <Button
            label="Contact support"
            variant="outline"
            onPress={() => router.push({ pathname: "/screens/support/chat", params: { subject: `Suspended product: ${product.name}` } } as never)}
          />
        ) : null}
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: "row", gap: 12 },
  price: { flex: 1 },
  stock: { width: 112 },
  more: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 10 },
  extra: { paddingTop: 20 },
  flush: { paddingHorizontal: 0 },
  offers: { paddingTop: 12 },
});
