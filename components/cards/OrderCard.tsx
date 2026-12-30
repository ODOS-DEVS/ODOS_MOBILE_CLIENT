import { formatMoney } from "@/components/ui/formatMoney";
import { Icon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Order } from "@/hooks/useOrders";
import { stageOf } from "@/utils/orderArrival";
import { onDay } from "@/utils/orderDates";
import { resolveOrderItemImageSource } from "@/utils/orderImages";
import { isOrderDelivered, isOrderLive, orderStateCopy } from "@/utils/orderState";
import { orderView } from "@/utils/orderView";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const openOrder = (order: Order) =>
  router.push({ pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId: order.id } });

/** "Orange dress and 2 more" */
function contents(order: Order) {
  const [first, ...rest] = order.items;
  if (!first) return `Order ${order.order_number}`;
  return rest.length ? `${first.title} and ${rest.length} more` : first.title;
}

/** How many steps an order goes through before it arrives. */
const STEPS = 4;

/** One order in a list: outlined, with how far it has got, while it is on its way; a quiet line once it is over. */
export default function OrderCard({ order }: { order: Order }) {
  return isOrderLive(order) ? <LiveOrder order={order} /> : <PastOrder order={order} />;
}

function LiveOrder({ order }: { order: Order }) {
  const { colors } = useTheme();
  const { packages } = orderView(order);
  const stage = stageOf(order, packages);
  const arrived = packages.filter((pkg) => pkg.status === "delivered").length;
  const under = stage.when ?? (arrived ? `${arrived} of ${packages.length} parts have arrived` : stage.detail);
  const [first, ...rest] = order.items;
  const step = stage.step;

  return (
    <Press
      sink={0.98}
      onPress={() => openOrder(order)}
      accessibilityLabel={`${stage.headline}. ${under ?? ""} ${contents(order)}, ${formatMoney(order.total_amount)}`}
      accessibilityHint="Opens the order"
      style={[styles.live, { borderColor: colors.line }]}
    >
      <View style={styles.line}>
        <View>
          <Media source={first ? resolveOrderItemImageSource(first) : null} name={first?.title ?? "Order"} width={52} style={styles.photo} />
          {rest.length ? (
            <View style={[styles.rest, { backgroundColor: colors.foreground, borderColor: colors.background }]}>
              <Txt variant="caption" weight="bold" color="background" maxFontSizeMultiplier={1.1}>
                +{rest.length}
              </Txt>
            </View>
          ) : null}
        </View>
        <View style={styles.names}>
          <Txt variant="subheading" numberOfLines={2}>
            {stage.headline}
          </Txt>
          <Txt variant="small" color="muted" numberOfLines={2}>
            {under || contents(order)}
          </Txt>
        </View>
        <Icon name="chevron-right" size={18} color={colors.muted} />
      </View>
      {step === null ? null : (
        <View style={styles.steps}>
          {Array.from({ length: STEPS }, (_, index) => (
            <View key={index} style={[styles.step, { backgroundColor: index <= step ? colors.accent : colors.line }]} />
          ))}
        </View>
      )}
    </Press>
  );
}

function PastOrder({ order }: { order: Order }) {
  const { colors } = useTheme();
  const arrived = isOrderDelivered(order);
  const { label, tone } = orderStateCopy(order);
  const [first, second] = order.items;
  const state = arrived ? `${label} ${onDay(order.delivered_at)}`.trim() : label;
  return (
    <Press
      sink={0.99}
      onPress={() => openOrder(order)}
      accessibilityLabel={`${contents(order)}. ${state}. ${formatMoney(order.total_amount)}`}
      accessibilityHint="Opens the order"
      style={styles.past}
    >
      <View>
        {second ? <View style={[styles.pile, { backgroundColor: colors.line }]} /> : null}
        <Media source={first ? resolveOrderItemImageSource(first) : null} name={first?.title ?? "Order"} width={68} style={[styles.thumb, arrived ? null : styles.faded]} />
      </View>
      <View style={styles.names}>
        <Txt weight="semibold" numberOfLines={2} style={styles.name}>
          {contents(order)}
        </Txt>
        <Txt variant="small" color={tone === "warning" ? "warning" : "muted"}>
          {state}
        </Txt>
      </View>
      <Txt variant="label" weight="bold" tabular color={arrived ? "foreground" : "muted"}>
        {formatMoney(order.total_amount)}
      </Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  live: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12, gap: 12 },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 52, height: 52, borderRadius: radius.md },
  rest: { position: "absolute", right: -6, bottom: -5, borderWidth: 2, borderRadius: 999, paddingHorizontal: 5 },
  steps: { flexDirection: "row", gap: 4 },
  step: { flex: 1, height: 4, borderRadius: 2 },
  past: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 84, paddingVertical: 8 },
  thumb: { width: 68, height: 68, borderRadius: radius.md },
  // A second photo's edge, for an order with more than one thing in it.
  pile: { position: "absolute", left: 6, top: -5, width: 56, height: 40, borderRadius: radius.md },
  faded: { opacity: 0.55 },
  names: { flex: 1, minWidth: 0, gap: 3 },
  name: { lineHeight: 20, letterSpacing: -0.2 },
});
