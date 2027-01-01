import { Badge, Card, formatMoney, Txt, type BadgeTone } from "@/components/ui";
import type { Order, OrderRefund } from "@/types/order";
import { onDayAt } from "@/utils/orderDates";
import { cancellationReasonLabel, refundStateLabel } from "@/utils/orderState";
import React from "react";
import { StyleSheet, View } from "react-native";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Txt variant="small" color="muted">
      {label}: <Txt variant="small">{value}</Txt>
    </Txt>
  );
}

const TONE: Record<string, BadgeTone> = { approved: "accent", processing: "warning", failed: "danger" };

function Refund({ refund }: { refund: OrderRefund }) {
  const status = refund.status.toLowerCase();
  // Only a confirmation from the payment provider makes it "paid back".
  const settled = status === "successful" && Boolean(refund.confirmed_at);
  return (
    <Card outline style={styles.refund}>
      <View style={styles.top}>
        <Txt variant="heading" tabular accessibilityRole="text">
          {formatMoney(refund.amount)}
        </Txt>
        <Badge label={refundStateLabel(refund)} tone={settled ? "success" : (TONE[status] ?? "neutral")} />
      </View>
      <Fact label="Reference" value={refund.reference} />
      {refund.delivery_amount > 0 ? <Fact label="Includes delivery" value={formatMoney(refund.delivery_amount)} /> : null}
      {refund.discount_withheld > 0 ? <Fact label="Discount not refunded" value={formatMoney(refund.discount_withheld)} /> : null}
      {settled ? <Fact label="Sent" value={onDayAt(refund.confirmed_at)} /> : null}
      {status === "failed" && refund.failure_reason ? (
        <Txt variant="small" color="danger">
          {refund.failure_reason}
        </Txt>
      ) : null}
    </Card>
  );
}

/** Why an order was cancelled, and the money on its way back. Nothing when neither applies. */
export function OrderRefunds({ order }: { order: Order }) {
  const refunds = order.refunds ?? [];
  const reason = cancellationReasonLabel(order.cancellation_reason_code);
  if (!refunds.length && !order.cancellation_requested_at) return null;
  return (
    <View style={styles.wrap}>
      {refunds.length ? <Txt variant="heading">{refunds.length === 1 ? "Your refund" : "Your refunds"}</Txt> : null}
      {refunds.map((refund) => (
        <Refund key={refund.id} refund={refund} />
      ))}
      {order.cancellation_requested_at ? (
        <View>
          <Fact label="Asked to cancel" value={onDayAt(order.cancellation_requested_at)} />
          {reason ? <Fact label="Reason" value={reason} /> : null}
          {order.cancellation_decision_note ? <Fact label="Answer" value={order.cancellation_decision_note} /> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  refund: { gap: 4 },
  top: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
});
