import { formatMoney, Media, Rule, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import type { VendorOrder } from "@/types/vendorOrder";
import { resolveApiMediaUrl } from "@/utils/media";
import { deliveryOnPayout, odosRiderEarnsIt, shopReceives } from "@/utils/shopPayout";
import { lineOptions } from "@/utils/vendorOrderFulfillment";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Line, Panel } from "./Panel";

/** What goes in the bag, and what the shop is paid for it. */
export function OrderItems({ order }: { order: VendorOrder }) {
  const subtotal = order.items.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const receives = shopReceives(order);
  const byOdos = odosRiderEarnsIt(order);
  const toPack = ["pending", "confirmed", "processing"].includes(order.status);
  const share = byOdos ? -deliveryOnPayout(order) : 0;

  return (
    <Panel title={`${order.productCount} ${order.productCount === 1 ? "item" : "items"}${toPack ? " to pack" : ""}`}>
      {order.items.map((line) => {
        const options = lineOptions(line);
        return (
          <View key={line.id} style={styles.item}>
            <Media source={resolveApiMediaUrl(line.imageUrl)} name={line.title} width={64} style={styles.photo} />
            <View style={styles.words}>
              {/* Never cut short: this is the packing list. */}
              <Txt weight="medium">{line.title}</Txt>
              {options ? <Txt variant="label">{options}</Txt> : null}
              <View style={styles.price}>
                <Txt variant="small" color="muted" tabular style={styles.each}>
                  {line.quantity} × {formatMoney(line.unitPrice)}
                </Txt>
                <Txt variant="label" weight="semibold" tabular>
                  {formatMoney(line.unitPrice * line.quantity)}
                </Txt>
              </View>
            </View>
          </View>
        );
      })}
      <Rule />
      <View style={styles.sums}>
        <Line label="Items" value={formatMoney(subtotal)} />
        <Line
          label={byOdos ? "Delivery fee (goes to the ODOS rider)" : "Delivery fee (yours to keep)"}
          value={formatMoney(order.deliveryFee)}
          tone={byOdos ? "muted" : "foreground"}
        />
        {order.commissionAmount !== null ? (
          <Line label="ODOS commission" value={formatMoney(order.commissionAmount ? -order.commissionAmount : 0)} />
        ) : null}
        {share > 0 ? <Line label="Delivery you offered, paid to the ODOS rider" value={formatMoney(-share)} /> : null}
        {order.status === "cancelled" ? (
          <Line strong label="You receive" tone="muted" value={`${formatMoney(0)}, cancelled`} />
        ) : receives !== null ? (
          <Line strong label="You receive" tone="success" value={formatMoney(receives)} />
        ) : null}
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  photo: { width: 64, height: 64, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 1 },
  price: { flexDirection: "row", alignItems: "baseline", gap: 12 },
  each: { flex: 1 },
  sums: { gap: 10 },
});
