import { Button, formatMoney, Icon, Sheet, TextField, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import type { VendorOrder } from "@/types/vendorOrder";
import { cancelReasonLabel } from "@/utils/vendorOrderFulfillment";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/**
 * Shoppers who asked to cancel after the shop accepted. It sits above everything else, because
 * the shop may be packing an order that is about to stop.
 */
export function CancellationRequests({ orders, onOpen }: { orders: VendorOrder[]; onOpen?: (order: VendorOrder) => void }) {
  const { colors } = useTheme();
  const [answer, setAnswer] = useState<{ order: VendorOrder; approve: boolean } | null>(null);
  const [open, setOpen] = useState(false);
  if (orders.length === 0 && !answer) return null;

  const start = (order: VendorOrder, approve: boolean) => {
    setAnswer({ order, approve });
    setOpen(true);
  };

  return (
    <>
      {orders.length > 0 ? (
        <View style={[styles.box, { borderColor: colors.line }]}>
          <View style={styles.head}>
            <Icon name="circle-alert" size={20} color={colors.warning} />
            <View style={styles.words}>
              <Txt variant="subheading">
                {orders.length === 1 ? "A customer wants to cancel an order" : `${orders.length} customers want to cancel their orders`}
              </Txt>
              <Txt variant="small" color="muted">
                You’ve already accepted {orders.length === 1 ? "this one" : "these"}, so it’s your call. Hold off on packing until you decide.
              </Txt>
            </View>
          </View>
          {orders.map((order) => {
            const reason = cancelReasonLabel(order.cancellationReasonCode);
            return (
              <View key={order.id} style={[styles.request, { borderColor: colors.line }]}>
                <View style={styles.line}>
                  <Txt variant="label" tabular style={styles.words} onPress={onOpen ? () => onOpen(order) : undefined}>
                    Order {order.orderNumber}
                  </Txt>
                  <Txt variant="label" tabular>
                    {formatMoney(order.totalAmount)}
                  </Txt>
                </View>
                <Txt variant="small">
                  {[order.customerName, reason?.toLowerCase()].filter(Boolean).join(": ")}
                </Txt>
                {order.cancellationReason ? (
                  <Txt variant="small" color="muted">
                    “{order.cancellationReason}”
                  </Txt>
                ) : null}
                <View style={styles.actions}>
                  <Button size="sm" label="Allow it" onPress={() => start(order, true)} style={styles.action} accessibilityLabel={`Allow the cancellation of order ${order.orderNumber}`} />
                  <Button size="sm" label="Decline it" variant="outline" onPress={() => start(order, false)} style={styles.action} accessibilityLabel={`Decline the cancellation of order ${order.orderNumber}`} />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
      {answer ? <AnswerSheet key={`${answer.order.id}-${answer.approve}`} {...answer} open={open} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function AnswerSheet({ order, approve, open, onClose }: { order: VendorOrder; approve: boolean; open: boolean; onClose: () => void }) {
  const actions = useVendorOrderActions();
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [missing, setMissing] = useState(false);

  const send = async () => {
    // The order stays live after a decline, so the customer is owed a reason.
    if (!approve && !note.trim()) {
      setMissing(true);
      return;
    }
    setSaving(true);
    const saved = await actions.decide(order, approve, note);
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={() => (saving ? undefined : onClose())}
      title={approve ? "Allow the cancellation?" : "Decline the cancellation?"}
      footer={
        <>
          <Button
            full
            label={approve ? "Confirm cancellation" : "Decline and keep the order"}
            variant={approve ? "danger" : "primary"}
            loading={saving}
            onPress={() => void send()}
          />
          <Button full label="Back" variant="outline" disabled={saving} onPress={onClose} />
        </>
      }
    >
      <Txt>
        {approve
          ? `This stops order ${order.orderNumber} and starts a refund for ${formatMoney(order.totalAmount)}.`
          : `Order ${order.orderNumber} stays live. Tell the customer why. They’ll see this.`}
      </Txt>
      <TextField
        label={approve ? "Note for the customer" : "Why can’t this be cancelled?"}
        hint={approve ? "Optional" : undefined}
        value={note}
        onChangeText={(text) => {
          setNote(text);
          setMissing(false);
        }}
        multiline
        maxLength={500}
        errorMessage={missing ? "Tell the customer why, in a sentence." : undefined}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 14, gap: 12 },
  head: { flexDirection: "row", gap: 10 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  request: { gap: 3, borderTopWidth: 1, paddingTop: 12 },
  line: { flexDirection: "row", gap: 12, justifyContent: "space-between" },
  actions: { flexDirection: "row", gap: 10, marginTop: 8 },
  action: { flex: 1 },
});
