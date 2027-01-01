import { Badge, formatMoney, haptic, Icon, Media, Press, Rule, Txt } from "@/components/ui";
import { Pop } from "@/components/brand/Reveal";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { VendorOrder, VendorOrderLine } from "@/types/vendorOrder";
import { roundMoney } from "@/utils/cartLines";
import { resolveApiMediaUrl } from "@/utils/media";
import { deliveryOnPayout, odosRiderEarnsIt, shopReceives } from "@/utils/shopPayout";
import { isCollect, lineOptions } from "@/utils/vendorOrderFulfillment";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Line, Panel } from "./Panel";

/** What is in the box so far, kept while the app is open so answering a call doesn't lose it. */
const packed = new Map<string, Set<string>>();

/** What goes in the bag. While packing, each line is ticked off as it goes in. */
export function OrderItems({ order }: { order: VendorOrder }) {
  const packing = order.status === "confirmed" || order.status === "processing";
  const [ticked, setTicked] = useState(() => packed.get(order.id) ?? new Set<string>());

  const toggle = (id: string) => {
    haptic.tap();
    const next = new Set(ticked);
    if (!next.delete(id)) next.add(id);
    packed.set(order.id, next);
    setTicked(next);
  };

  const done = order.items.filter((line) => ticked.has(line.id)).length;
  const title = packing ? "Packing list" : `${order.productCount} ${order.productCount === 1 ? "item" : "items"}`;
  return (
    <Panel title={title} side={packing ? (done === order.items.length ? "All in" : `${done} of ${order.items.length} in`) : undefined}>
      {order.items.map((line) => (
        <Item key={line.id} line={line} ticked={packing ? ticked.has(line.id) : undefined} onToggle={() => toggle(line.id)} />
      ))}
    </Panel>
  );
}

function Item({ line, ticked, onToggle }: { line: VendorOrderLine; ticked?: boolean; onToggle: () => void }) {
  const { colors } = useTheme();
  const options = lineOptions(line);
  const body = (
    <>
      <Media source={resolveApiMediaUrl(line.imageUrl)} name={line.title} width={60} style={[styles.photo, ticked ? styles.dim : null]} />
      <View style={[styles.words, ticked ? styles.dim : null]}>
        {/* Never cut short: this is the packing list. */}
        <Txt variant="label">
          <Txt variant="label" weight="bold" color={line.quantity > 1 ? "accentInk" : "foreground"} tabular>
            {line.quantity} ×{" "}
          </Txt>
          {line.title}
        </Txt>
        {options ? <Badge label={options} /> : null}
        <Txt variant="small" color="muted" tabular>
          {formatMoney(line.unitPrice * line.quantity)}
        </Txt>
      </View>
    </>
  );
  if (ticked === undefined) return <View style={styles.item}>{body}</View>;
  return (
    <Press
      sink={0.985}
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: ticked }}
      accessibilityLabel={`${line.quantity} ${line.title}${options ? `, ${options}` : ""}`}
      style={styles.item}
    >
      {body}
      <View style={[styles.tick, ticked ? { backgroundColor: colors.accent } : { borderWidth: 1.5, borderColor: colors.muted }]}>
        {ticked ? (
          <Pop>
            <Icon name="check" size={16} strokeWidth={3} color={colors.accentForeground} />
          </Pop>
        ) : null}
      </View>
    </Press>
  );
}

/** What the shop is paid, and how that was worked out. */
export function OrderMoney({ order }: { order: VendorOrder }) {
  const { colors } = useTheme();
  const subtotal = order.items.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const discount = order.grossAmount === null ? 0 : roundMoney(subtotal - order.grossAmount);
  const cancelled = order.status === "cancelled";
  const receives = cancelled ? 0 : shopReceives(order);
  const byOdos = odosRiderEarnsIt(order) || order.odosCollects;
  const share = odosRiderEarnsIt(order) ? -deliveryOnPayout(order) : 0;
  const when = cancelled
    ? "Refunded to the customer"
    : order.isSettled
      ? "In your earnings"
      : order.status === "delivered"
        ? "Not in your earnings yet"
        : "Yours after delivery";

  return (
    <Panel title="Your money" side={when}>
      <View style={[styles.sums, { borderColor: colors.line }]}>
        <Line label="Items" value={formatMoney(subtotal)} />
        {discount > 0 ? <Line label="Discount" value={formatMoney(-discount)} /> : null}
        {isCollect(order) ? null : (
          <Line label={byOdos ? "Delivery fee, goes to the ODOS rider" : "Delivery fee, yours to keep"} value={formatMoney(order.deliveryFee)} tone={byOdos ? "muted" : "foreground"} />
        )}
        {order.commissionAmount !== null ? <Line label="ODOS commission" value={formatMoney(order.commissionAmount ? -order.commissionAmount : 0)} /> : null}
        {share > 0 ? <Line label="Delivery you offered, paid to the ODOS rider" value={formatMoney(-share)} /> : null}
        <Line label="The customer paid with" value={order.paymentLabel ?? "Not recorded"} />
        <Rule />
        <Line strong label="You receive" value={formatMoney(receives ?? order.totalAmount)} />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: "row", gap: 12, alignItems: "center" },
  photo: { width: 60, height: 60, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 4 },
  dim: { opacity: 0.45 },
  tick: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  sums: { gap: 10, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 14 },
});
