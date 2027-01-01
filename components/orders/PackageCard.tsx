import { Button, Card, formatMoney, IconButton, Media, Notice, Press, Txt } from "@/components/ui";
import type { OrderItem } from "@/types/order";
import { packageIsGoingBack, packageTotal, STATUS_LABEL, type PackageView } from "@/utils/orderView";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Figures } from "./Figures";
import { OrderLine, type AfterSale } from "./OrderLine";

/** One shop's part of an order: who it is from, what is in it, and how to reach them. */
export function PackageCard({
  pkg,
  several,
  collecting,
  feeOnOrder,
  confirm,
  afterSaleFor,
  onOpenItem,
  onOpenStore,
  onMessage,
}: {
  pkg: PackageView;
  /** The order has other packages, so this one says its own state and total. */
  several: boolean;
  collecting: boolean;
  /** Delivery was charged once for the whole order, so the package has no fee of its own to show. */
  feeOnOrder: boolean;
  /** Confirms this package alone, when it can be. */
  confirm: { busy: boolean; onPress: () => void } | null;
  afterSaleFor: (item: OrderItem) => AfterSale;
  onOpenItem: (item: OrderItem) => void;
  onOpenStore?: () => void;
  onMessage?: () => void;
}) {
  const state = packageIsGoingBack(pkg)
    ? "Going back to the shop"
    : collecting && pkg.status === "delivered"
      ? "Collected"
      : STATUS_LABEL[pkg.status];
  const store = (
    <>
      <Media name={pkg.storeName} width={28} style={styles.logo} />
      <View style={styles.names}>
        <Txt variant="label" weight="bold" numberOfLines={2}>
          {pkg.storeName}
        </Txt>
        {several ? (
          <Txt variant="small" color={pkg.status === "delivered" ? "success" : pkg.status === "delayed" ? "danger" : "muted"}>
            {state}
          </Txt>
        ) : null}
      </View>
    </>
  );

  return (
    <Card outline style={styles.card}>
      <View style={styles.top}>
        {onOpenStore ? (
          <Press onPress={onOpenStore} accessibilityRole="link" accessibilityLabel={`Open ${pkg.storeName}${several ? `, ${state}` : ""}`} style={styles.store}>
            {store}
          </Press>
        ) : (
          <View style={styles.store}>{store}</View>
        )}
        {onMessage ? <IconButton icon="message-circle" variant="soft" size={38} iconSize={18} label={`Message ${pkg.storeName}`} onPress={onMessage} /> : null}
      </View>

      {several && pkg.status === "delayed" ? (
        <Notice tone="danger" message={`${pkg.problem ? `${pkg.problem.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()).replace(/\.$/, "")}. ` : ""}The rest of your order isn't affected.`} />
      ) : null}

      {pkg.items.map((item) => (
        <OrderLine key={item.id} item={item} onOpen={() => onOpenItem(item)} afterSale={pkg.status === "delivered" ? afterSaleFor(item) : null} />
      ))}

      {confirm ? <Button full variant="outline" icon="package-check" label="I've received this one" loading={confirm.busy} onPress={confirm.onPress} /> : null}

      {several ? (
        <Figures
          rows={[
            pkg.discountShare > 0 && { label: "Discount", value: `−${formatMoney(pkg.discountShare)}`, tone: "success" },
            !feeOnOrder && { label: "Delivery", value: pkg.deliveryFee ? formatMoney(pkg.deliveryFee) : pkg.deliveryFeeWaived ? "Free (waived)" : "Free" },
            { label: "From this shop", value: formatMoney(packageTotal(pkg)), total: true },
          ]}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14, paddingTop: 8 },
  top: { flexDirection: "row", alignItems: "center", gap: 12 },
  store: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  logo: { width: 28, height: 28, borderRadius: 14 },
  names: { flexShrink: 1 },
});
