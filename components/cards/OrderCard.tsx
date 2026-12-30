import { OrderPath } from "@/components/orders/OrderPath";
import { formatMoney } from "@/components/ui/formatMoney";
import { Icon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Order } from "@/hooks/useOrders";
import { stageOf } from "@/utils/orderArrival";
import { onDay } from "@/utils/orderDates";
import { resolveOrderItemImageSource } from "@/utils/orderImages";
import { isOrderDelivered, isOrderLive, orderStateCopy } from "@/utils/orderState";
import { isCollect, orderView } from "@/utils/orderView";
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

/** One order in a list: a field of colour while it is on its way, a quiet line once it is over. */
export default function OrderCard({ order }: { order: Order }) {
  return isOrderLive(order) ? <LiveOrder order={order} /> : <PastOrder order={order} />;
}

function LiveOrder({ order }: { order: Order }) {
  const { packages } = orderView(order);
  const stage = stageOf(order, packages);
  const { fill, ink } = cloth[stage.cloth];
  const color = { color: ink };
  const arrived = packages.filter((pkg) => pkg.status === "delivered").length;
  const under = stage.when ?? (arrived ? `${arrived} of ${packages.length} parts have arrived` : stage.detail);
  const shown = order.items.slice(0, 3);
  const rest = order.items.length - shown.length;

  return (
    <Press
      sink={0.98}
      onPress={() => openOrder(order)}
      accessibilityLabel={`${stage.headline}. ${under ?? ""} ${contents(order)}, ${formatMoney(order.total_amount)}`}
      accessibilityHint="Opens the order"
      style={[styles.live, { backgroundColor: fill }]}
    >
      <View style={styles.inset}>
        <View style={styles.photos}>
          {shown.map((item, index) => (
            <Media
              key={item.id ?? index}
              source={resolveOrderItemImageSource(item)}
              name={item.title}
              width={60}
              style={[styles.photo, { borderColor: fill }, index ? styles.overlap : null]}
            />
          ))}
          {rest > 0 ? (
            <Txt variant="label" weight="bold" style={[color, styles.rest]}>
              +{rest}
            </Txt>
          ) : null}
          <View style={styles.grow} />
          <View style={[styles.go, { backgroundColor: ink }]}>
            <Icon name="arrow-right" size={20} color={fill} strokeWidth={2.6} />
          </View>
        </View>
        <View style={styles.words}>
          <Txt variant="title" accessibilityRole="text" maxFontSizeMultiplier={1.4} style={color}>
            {stage.headline}
          </Txt>
          {under ? (
            <Txt weight="semibold" style={color}>
              {under}
            </Txt>
          ) : null}
        </View>
      </View>
      {stage.step === null ? null : <OrderPath step={stage.step} on={stage.cloth} collecting={isCollect(order)} still swing={9} />}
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
  live: { borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden", paddingTop: 18, paddingBottom: 18, gap: 14 },
  inset: { paddingHorizontal: 20, gap: 14 },
  photos: { flexDirection: "row", alignItems: "center" },
  photo: { width: 60, height: 60, borderRadius: 20, borderWidth: 3 },
  overlap: { marginLeft: -16 },
  rest: { marginLeft: 8 },
  grow: { flex: 1 },
  go: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  words: { gap: 3 },
  past: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 84, paddingVertical: 8 },
  thumb: { width: 68, height: 68, borderRadius: radius.md },
  // A second photo's edge, for an order with more than one thing in it.
  pile: { position: "absolute", left: 6, top: -5, width: 56, height: 40, borderRadius: radius.md },
  faded: { opacity: 0.55 },
  names: { flex: 1, minWidth: 0, gap: 3 },
  name: { lineHeight: 20, letterSpacing: -0.2 },
});
