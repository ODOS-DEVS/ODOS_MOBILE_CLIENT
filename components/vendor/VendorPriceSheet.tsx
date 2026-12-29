import { Button, Sheet, Txt, discountPercent, formatPrice } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import type { VendorProduct } from "@/types/store";
import { parseCedis } from "@/utils/priceInput";
import React, { useState } from "react";
import { View } from "react-native";

type PriceSheetProps = {
  /** The product being repriced. Null closes the sheet. */
  product: VendorProduct | null;
  isSaving: boolean;
  onSave: (input: { price: number; oldPrice?: number }) => void;
  onClose: () => void;
};

/** Changes one price without opening the whole product. */
export default function VendorPriceSheet(props: PriceSheetProps) {
  // A fresh form per product, so one product's typing never shows on another.
  return <PriceForm key={props.product?.id ?? "none"} {...props} />;
}

function PriceForm({ product, isSaving, onSave, onClose }: PriceSheetProps) {
  const [price, setPrice] = useState(product && product.price > 0 ? String(product.price) : "");
  const [compareAt, setCompareAt] = useState(
    product?.oldPrice && product.oldPrice > product.price ? String(product.oldPrice) : "",
  );
  const now = parseCedis(price);
  const was = parseCedis(compareAt);
  const tooLow = was.amount != null && now.amount != null && was.amount <= now.amount;
  const off = now.amount && was.amount && !tooLow ? discountPercent(now.amount, was.amount) : null;

  return (
    <Sheet
      open={product !== null}
      onClose={onClose}
      title="Change price"
      description={product?.name}
      footer={
        <Button
          label="Save price"
          variant="accent"
          size="lg"
          loading={isSaving}
          disabled={!now.amount || Boolean(was.problem) || tooLow}
          onPress={() => now.amount && onSave({ price: now.amount, oldPrice: was.amount ?? undefined })}
        />
      }
    >
      <View>
        <CedisField label="Price" value={price} onChangeText={setPrice} autoFocus selectTextOnFocus />
        <CedisField
          label="Compare-at price"
          hint="Optional"
          value={compareAt}
          onChangeText={setCompareAt}
          errorMessage={tooLow ? "This has to be higher than the price for a discount to show." : undefined}
          helperText="Shown struck through beside your price."
        />
        {off && now.amount && was.amount ? (
          <Txt variant="label" color="success" accessibilityLiveRegion="polite">
            {`Shoppers see ${off}% off: ${formatPrice(now.amount)}, down from ${formatPrice(was.amount)}.`}
          </Txt>
        ) : null}
      </View>
    </Sheet>
  );
}
