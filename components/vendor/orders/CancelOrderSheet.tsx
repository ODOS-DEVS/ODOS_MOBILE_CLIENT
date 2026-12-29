import { Button, formatMoney, Sheet, TextField, Txt } from "@/components/ui";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import type { VendorCancelReason, VendorOrder } from "@/types/vendorOrder";
import { SHOP_CANCEL_REASONS } from "@/utils/vendorOrderFulfillment";
import React, { useState } from "react";
import { Choice, ChoiceGroup } from "./Choice";

/** Takes the shop's own items out of an order. The shopper is told the reason. */
export function CancelOrderSheet({ order, open, onClose }: { order: VendorOrder; open: boolean; onClose: () => void }) {
  const actions = useVendorOrderActions();
  const [reason, setReason] = useState<VendorCancelReason | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const cancel = async () => {
    if (!reason) return;
    setSaving(true);
    const done = await actions.cancel(order, reason, note);
    setSaving(false);
    if (done) onClose();
  };

  const what = [
    order.packageCount > 1
      ? `Only your ${order.productCount} ${order.productCount === 1 ? "item comes" : "items come"} out of this order. The other shops on it are unaffected.`
      : null,
    !order.paidAt
      ? "The stock goes back on your shelf."
      : order.delivery?.status === "returned"
        ? "The stock goes back on your shelf, and we refund the customer. The delivery fee is kept if they weren’t there to take it."
        : `The stock goes back on your shelf, and we refund the customer ${formatMoney(order.totalAmount)} for the items.`,
  ];

  return (
    <Sheet
      open={open}
      onClose={() => (saving ? undefined : onClose())}
      title={`Cancel your items on order ${order.orderNumber}?`}
      footer={
        <>
          <Button full label="Cancel my items" variant="danger" loading={saving} disabled={!reason} onPress={() => void cancel()} />
          <Button full label="Keep the order" variant="outline" disabled={saving} onPress={onClose} />
        </>
      }
    >
      <Txt>{what.filter(Boolean).join(" ")}</Txt>
      <ChoiceGroup title="Why?" hint="The customer sees this.">
        {SHOP_CANCEL_REASONS.map((option, index) => (
          <Choice
            key={option.value}
            first={index === 0}
            label={option.label}
            picked={reason === option.value}
            onPick={() => setReason(option.value)}
          />
        ))}
      </ChoiceGroup>
      <TextField
        label="Anything to add?"
        hint="Optional"
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={500}
        placeholder="Back in stock on Friday, if you’d rather wait"
      />
    </Sheet>
  );
}
