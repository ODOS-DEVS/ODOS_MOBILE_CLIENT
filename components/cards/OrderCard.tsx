import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/components/ui/formatMoney";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Order } from "@/hooks/useOrders";
import { resolveOrderItemImageSource } from "@/utils/orderImages";
import { orderStateCopy, type OrderTone } from "@/utils/orderState";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const STATE: Record<OrderTone, [tone: BadgeTone, icon: IconName]> = {
  pending: ["neutral", "clock"],
  active: ["accent", "truck"],
  good: ["success", "circle-check"],
  warning: ["warning", "triangle-alert"],
  dead: ["neutral", "circle-x"],
};

function placedOn(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** The state of an order in one badge, from the same words as its own page. */
export function OrderStateBadge({ order }: { order: Order }) {
  const { label, tone } = orderStateCopy(order);
  const [look, icon] = STATE[tone];
  return <Badge label={label} tone={look} icon={icon} />;
}

/** One order in a list. */
export default function OrderCard({ order, onPress, onTrack }: { order: Order; onPress?: () => void; onTrack?: () => void }) {
  const { colors } = useTheme();
  const shown = order.items.slice(0, 4);
  const rest = order.items.length - shown.length;
  const placed = placedOn(order.placed_at);
  const ring = { borderColor: colors.surface };
  const open = () =>
    router.push({ pathname: "/(root)/screens/profileScreens/orders/[orderId]" as any, params: { orderId: order.id } });

  return (
    <View style={[styles.card, { borderColor: colors.line, backgroundColor: colors.surface }]}>
      <Press
        sink={0.99}
        onPress={onPress ?? open}
        style={styles.open}
        accessibilityLabel={`Order ${order.order_number}, ${orderStateCopy(order).label}, ${formatMoney(order.total_amount)}`}
        accessibilityHint="Opens the order"
      >
        <View style={styles.top}>
          <View style={styles.names}>
            <Txt weight="semibold">Order {order.order_number}</Txt>
            {placed ? (
              <Txt variant="small" color="muted">
                Placed {placed}
              </Txt>
            ) : null}
          </View>
          <OrderStateBadge order={order} />
        </View>
        <View style={styles.bottom}>
          <View style={styles.photos}>
            {shown.map((item, index) => (
              <Media
                key={item.id ?? index}
                source={resolveOrderItemImageSource(item)}
                name={item.title}
                width={42}
                style={[styles.photo, ring, index ? styles.overlap : null]}
              />
            ))}
            {rest > 0 ? (
              <View style={[styles.photo, styles.overlap, styles.rest, ring, { backgroundColor: colors.surfaceMuted }]}>
                <Txt variant="caption" weight="medium" tabular>
                  +{rest}
                </Txt>
              </View>
            ) : null}
          </View>
          <View style={styles.total}>
            <Txt weight="semibold" tabular>
              {formatMoney(order.total_amount)}
            </Txt>
            <Icon name="chevron-right" size={16} color={colors.muted} />
          </View>
        </View>
      </Press>
      {onTrack ? (
        <View style={[styles.track, { borderTopColor: colors.line }]}>
          <Txt variant="label" style={styles.names}>
            Your rider is on the way
          </Txt>
          <Button label="Track" icon="map-pin" size="sm" accessibilityLabel={`Track order ${order.order_number}`} onPress={onTrack} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg },
  open: { padding: 16, gap: 16 },
  top: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  names: { flexGrow: 1, flexShrink: 1 },
  bottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  photos: { flexDirection: "row", flexShrink: 1 },
  photo: { width: 42, height: 42, borderRadius: 21, borderWidth: 2 },
  overlap: { marginLeft: -10 },
  rest: { alignItems: "center", justifyContent: "center" },
  total: { flexDirection: "row", alignItems: "center", gap: 6 },
  track: { flexDirection: "row", alignItems: "center", gap: 12, borderTopWidth: 1, paddingHorizontal: 16, paddingVertical: 12 },
});
