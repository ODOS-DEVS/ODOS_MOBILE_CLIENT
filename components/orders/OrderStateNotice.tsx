import { Badge, formatMoney, Icon, Txt, type BadgeTone, type IconName } from "@/components/ui";
import { radius, type ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Order, OrderRefund } from "@/types/order";
import { onDayAt } from "@/utils/orderDates";
import { cancellationReasonLabel, orderStateCopy, refundStateLabel, type OrderTone } from "@/utils/orderState";
import React from "react";
import { StyleSheet, View } from "react-native";

const LOOK: Record<OrderTone, [fill: keyof ThemeTokens, ink: keyof ThemeTokens, icon: IconName]> = {
  pending: ["surfaceMuted", "muted", "clock"],
  active: ["accentSoft", "accent", "package"],
  good: ["successSoft", "success", "circle-check"],
  warning: ["warningSoft", "warning", "triangle-alert"],
  dead: ["surfaceMuted", "muted", "circle-x"],
};

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Txt variant="small" color="muted">
      {label}: <Txt variant="small">{value}</Txt>
    </Txt>
  );
}

const REFUND_TONE: Record<string, BadgeTone> = { approved: "accent", processing: "warning", failed: "danger" };

function Refund({ refund }: { refund: OrderRefund }) {
  const { colors } = useTheme();
  const status = refund.status.toLowerCase();
  // Only a confirmation from the payment provider makes it "paid back".
  const settled = status === "successful" && Boolean(refund.confirmed_at);
  return (
    <View style={[styles.refund, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <View style={styles.refundTop}>
        <Txt weight="semibold" tabular>
          {formatMoney(refund.amount)}
        </Txt>
        <Badge label={refundStateLabel(refund)} tone={settled ? "success" : (REFUND_TONE[status] ?? "neutral")} />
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
    </View>
  );
}

/** Where the order stands in one honest sentence, and the way the money is going back if it is. */
export function OrderStateNotice({ order }: { order: Order }) {
  const { colors } = useTheme();
  const { label, detail, tone } = orderStateCopy(order);
  const [fill, ink, icon] = LOOK[tone];
  const refunds = order.refunds ?? [];
  const reason = cancellationReasonLabel(order.cancellation_reason_code);

  return (
    <View style={[styles.box, { backgroundColor: colors[fill] }]}>
      <View style={styles.top}>
        <Icon name={icon} size={22} color={colors[ink]} style={styles.icon} />
        <View style={styles.words} accessibilityLiveRegion="polite">
          <Txt variant="heading">{label}</Txt>
          <Txt variant="label" weight="regular">
            {detail}
          </Txt>
          {order.cancellation_requested_at ? (
            <View style={styles.facts}>
              <Fact label="Requested" value={onDayAt(order.cancellation_requested_at)} />
              {reason ? <Fact label="Reason" value={reason} /> : null}
              {order.cancellation_decision_note ? <Fact label="Note" value={order.cancellation_decision_note} /> : null}
            </View>
          ) : null}
        </View>
      </View>
      {refunds.length ? (
        <View style={styles.refunds}>
          <Txt variant="label" weight="semibold">
            {refunds.length === 1 ? "Your refund" : "Your refunds"}
          </Txt>
          {refunds.map((refund) => (
            <Refund key={refund.id} refund={refund} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.lg, padding: 16, gap: 16 },
  top: { flexDirection: "row", gap: 12 },
  icon: { marginTop: 3 },
  words: { flex: 1, gap: 4 },
  facts: { marginTop: 6, gap: 2 },
  refunds: { gap: 8 },
  refund: { borderWidth: 1, borderRadius: radius.md, padding: 12, gap: 4 },
  refundTop: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
});
