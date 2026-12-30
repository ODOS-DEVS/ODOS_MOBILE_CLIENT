import { Button, discountPercent, formatPrice, Sheet, Txt } from "@/components/ui";
import { CountStepper } from "@/components/vendor/catalogue/CountStepper";
import { CedisField } from "@/components/vendor/CedisField";
import { useToast } from "@/context/ToastContext";
import { ApiError } from "@/services/apiClient";
import { useStoreStore } from "@/stores/storeStore";
import type { VendorProduct } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { parseCedis } from "@/utils/priceInput";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

export type QuickEdit = { product: VendorProduct; field: "price" | "stock" };

/** The two things that change every week, without opening the whole product. */
export function QuickEditSheet({ edit, open, session, onClose }: { edit: QuickEdit | null; open: boolean; session: VendorSessionContext; onClose: () => void }) {
  if (!edit) return null;
  // A fresh form each time, so one product's typing never shows on another.
  return <EditForm key={`${edit.product.id}-${edit.field}-${edit.product.updatedAt}`} edit={edit} open={open} session={session} onClose={onClose} />;
}

function EditForm({ edit: { product, field }, open, session, onClose }: { edit: QuickEdit; open: boolean; session: VendorSessionContext; onClose: () => void }) {
  const { showSuccessToast, showErrorToast } = useToast();
  const patchPrice = useStoreStore((state) => state.patchProductPrice);
  const patchStock = useStoreStore((state) => state.patchProductStock);
  const discounted = product.oldPrice && product.oldPrice > product.price ? product.oldPrice : null;
  const [price, setPrice] = useState(product.price > 0 ? String(product.price) : "");
  const [compareAt, setCompareAt] = useState(discounted ? String(discounted) : "");
  const [stock, setStock] = useState(String(product.stock));
  /** The count this one replaces. */
  const [counted, setCounted] = useState(product.stock);
  const [saving, setSaving] = useState(false);

  const now = parseCedis(price);
  const was = parseCedis(compareAt);
  const tooLow = was.amount != null && now.amount != null && was.amount <= now.amount;
  const off = now.amount && was.amount && !tooLow ? discountPercent(now.amount, was.amount) : 0;
  const priceChanged = now.amount !== product.price || (was.amount ?? null) !== discounted;
  const stockChanged = stock !== "" && Number(stock) !== counted;
  const valid = Boolean(now.amount) && !was.problem && !tooLow && stock !== "";

  const save = async () => {
    setSaving(true);
    try {
      if (priceChanged && now.amount) await patchPrice(session, product.id, { price: now.amount, oldPrice: was.amount ?? undefined });
      if (stockChanged) await patchStock(session, product.id, Number(stock), counted);
      showSuccessToast("Saved");
      onClose();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 404) onClose();
      const fresh = failure instanceof ApiError && failure.status === 409 ? useStoreStore.getState().products.find((entry) => entry.id === product.id) : undefined;
      if (fresh) {
        setCounted(fresh.stock);
        setStock(String(fresh.stock));
      }
      showErrorToast(failure instanceof Error ? failure.message : "That didn’t save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const count = (
    <View style={styles.stock}>
      <Txt variant="label">In stock</Txt>
      <CountStepper wide name={product.name} text={stock} onStep={(next) => setStock(String(next))} onType={setStock} />
    </View>
  );
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={product.name}
      footer={<Button full label="Save" variant="accent" size="lg" loading={saving} disabled={!valid || !(priceChanged || stockChanged)} onPress={() => void save()} />}
    >
      {/* What was tapped comes first. */}
      {field === "stock" ? count : null}
      <View>
        <CedisField label="Price" value={price} onChangeText={setPrice} autoFocus={field === "price"} selectTextOnFocus />
        <CedisField
          label="Price before the discount"
          hint="Optional"
          value={compareAt}
          onChangeText={setCompareAt}
          errorMessage={tooLow ? "This has to be higher than the price for a discount to show." : undefined}
          helperText={off && now.amount ? `Shoppers see ${off}% off: ${formatPrice(now.amount)}.` : "Shown crossed out beside your price."}
        />
      </View>
      {field === "price" ? count : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({ stock: { gap: 8 } });
