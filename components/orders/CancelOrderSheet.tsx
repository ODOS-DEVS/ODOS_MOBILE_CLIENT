import { Button, formatMoney, Sheet, TextField, Txt } from "@/components/ui";
import type { Order } from "@/types/order";
import { cancellability, isBackAtShop, orderIsPaid, SHOPPER_CANCEL_REASONS } from "@/utils/orderState";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChoiceList } from "./ChoiceList";

/**
 * Why the shopper is cancelling, and what will happen when they do: a paid order names the refund,
 * an unpaid one says nothing was charged, and one the seller has accepted asks rather than promises.
 */
export default function CancelOrderSheet({
  open,
  order,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  order: Order;
  busy: boolean;
  onClose: () => void;
  onSubmit: (reasonCode: string, note: string | null) => void;
}) {
  const [reasonCode, setReasonCode] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const [note, setNote] = useState("");
  const { requiresReview, reason } = cancellability(order);

  const outcome = requiresReview
    ? `${reason} We'll let you know as soon as they respond.`
    : isBackAtShop(order)
      ? "Your package is back at the shop, so cancelling starts your refund. The delivery fee is kept when the rider came and couldn't hand it over to you."
      : orderIsPaid(order)
        ? `You paid ${formatMoney(order.total_amount)} for this order. Cancelling starts a refund, and we'll confirm here once the money has been sent back.`
        : (reason ?? "You haven't been charged for this order, so there is nothing to refund.");

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={requiresReview ? "Ask to cancel this order?" : "Cancel this order?"}
      description={`Order ${order.order_number}`}
      footer={
        <View style={styles.footer}>
          <Button
            full
            variant="danger"
            label={requiresReview ? "Request cancellation" : "Cancel order"}
            loading={busy}
            onPress={() => {
              setAsked(true);
              if (reasonCode) onSubmit(reasonCode, note.trim() || null);
            }}
          />
          <Button full variant="ghost" label="Keep my order" disabled={busy} onPress={onClose} />
        </View>
      }
    >
      <View style={styles.body}>
        <Txt color="muted">{outcome}</Txt>
        <ChoiceList label="Why are you cancelling?" options={SHOPPER_CANCEL_REASONS} value={reasonCode} onChange={setReasonCode} errorMessage={asked && !reasonCode ? "Choose why, so the shop knows." : undefined} />
        <TextField
          label="Anything else?"
          hint="Optional"
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={500}
          placeholder="A little more detail helps the seller"
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 20 },
  footer: { gap: 4 },
});
