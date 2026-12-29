import { Badge, Button, Card, Icon, Media, Notice, Press, Rule, Txt, formatMoney, type BadgeTone } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { OrderItem } from "@/types/order";
import { deliveryStep, type OrderDelivery } from "@/utils/deliveryStatus";
import { riderCanBeFollowed, riderIsReturning } from "@/utils/liveTracking";
import {
  packageIsGoingBack,
  packageMayArrive,
  packageTotal,
  packageWasSentAgain,
  STATUS_LABEL,
  stepEvidence,
  type FulfilmentStatus,
  type HistoryEvent,
  type PackageView,
} from "@/utils/orderView";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Figures } from "./Figures";
import { OrderLine, type AfterSale } from "./OrderLine";
import { PackageProgress } from "./PackageProgress";

const TONE: Record<FulfilmentStatus, BadgeTone> = {
  pending: "neutral",
  confirmed: "neutral",
  preparing: "accent",
  out_for_delivery: "accent",
  delivered: "success",
  delayed: "danger",
  rescheduled: "warning",
  cancelled: "neutral",
};

/** A delivery with no rider to follow: still being offered, or on its way back to the shop. */
function RiderStage({ delivery, mayCancel }: { delivery: OrderDelivery; mayCancel: boolean }) {
  const { colors } = useTheme();
  const finding = ["pending_assignment", "offered"].includes(delivery.status);
  const note = finding
    ? "We'll show who's bringing it as soon as a rider takes it."
    : delivery.status === "returned"
      ? mayCancel
        ? "The shop can send it again, or you can cancel the order for a refund."
        : "The shop can send it again."
      : riderIsReturning(delivery.status)
        ? "Once it's back at the shop, the shop can send it again or you can cancel for a refund."
        : null;
  return (
    <View style={[styles.rider, { backgroundColor: colors.surfaceMuted }]}>
      <Txt variant="small" color="muted">
        Delivery by an ODOS rider
      </Txt>
      <Txt weight="semibold" accessibilityLiveRegion="polite">
        {deliveryStep(delivery.status, "shopper", delivery.stepLabel)}
      </Txt>
      {note ? <Txt variant="label" weight="regular">{note}</Txt> : null}
    </View>
  );
}

/** One shop's part of an order: how far it has got, what is in it and what it cost. */
export function PackageCard({
  pkg,
  number,
  count,
  history,
  feeOnOrder,
  mayCancel,
  confirming,
  afterSaleFor,
  onConfirm,
  onOpenItem,
  onOpenStore,
  onMessage,
}: {
  pkg: PackageView;
  number: number;
  count: number;
  history: HistoryEvent[];
  /** Delivery was charged once for the whole order, so the package has no fee of its own to show. */
  feeOnOrder: boolean;
  mayCancel: boolean;
  confirming: boolean;
  afterSaleFor: (item: OrderItem) => AfterSale;
  /** Confirms this package alone. Only offered when the order has others. */
  onConfirm: () => void;
  onOpenItem: (item: OrderItem) => void;
  onOpenStore?: () => void;
  onMessage?: () => void;
}) {
  const { colors } = useTheme();
  const { delivery } = pkg;
  const followed = riderCanBeFollowed(delivery?.status, "shopper");
  const store = (
    <>
      <Media name={pkg.storeName} width={40} style={styles.logo} />
      <View style={styles.names}>
        {count > 1 ? (
          <Txt variant="small" color="muted">
            Package {number}
          </Txt>
        ) : null}
        <Txt weight="semibold" numberOfLines={2}>
          {pkg.storeName}
        </Txt>
      </View>
      {onOpenStore ? <Icon name="chevron-right" size={16} color={colors.muted} /> : null}
    </>
  );

  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        {onOpenStore ? (
          <Press onPress={onOpenStore} accessibilityRole="link" accessibilityLabel={`Open ${pkg.storeName}`} style={styles.store}>
            {store}
          </Press>
        ) : (
          <View style={styles.store}>{store}</View>
        )}
        <Badge label={STATUS_LABEL[pkg.status]} tone={TONE[pkg.status]} />
      </View>
      <Rule />

      {pkg.status === "cancelled" ? null : <PackageProgress status={pkg.status} evidence={stepEvidence(pkg, history, count)} />}

      {/* A rider job that was called off is the shop's business: the shop sends the package another way. */}
      {delivery && delivery.status !== "cancelled" && !followed && pkg.status !== "cancelled" && pkg.status !== "delivered" && !packageWasSentAgain(pkg) ? (
        <RiderStage delivery={delivery} mayCancel={mayCancel} />
      ) : null}

      {pkg.status === "delayed" ? (
        <Notice
          tone="danger"
          message={`${pkg.problem ? `${pkg.problem.replace(/_/g, " ").replace(/\.$/, "")}.` : "This package is delayed."}${
            count > 1 ? " Other packages in your order are not affected." : ""
          }`}
        />
      ) : null}

      {pkg.eta && !followed && !packageIsGoingBack(pkg) && !["delivered", "cancelled"].includes(pkg.status) ? (
        <View style={styles.eta}>
          <Icon name="truck" size={18} color={colors.muted} />
          <Txt variant="label" style={styles.names}>
            {pkg.eta}
          </Txt>
        </View>
      ) : null}

      {count > 1 && packageMayArrive(pkg) ? (
        <Button full variant="outline" icon="package-check" label="I've received this package" loading={confirming} onPress={onConfirm} />
      ) : null}

      <View>
        {pkg.items.map((item, index) => (
          <View key={item.id}>
            {index ? <Rule /> : null}
            <OrderLine item={item} onOpen={() => onOpenItem(item)} afterSale={pkg.status === "delivered" ? afterSaleFor(item) : null} />
          </View>
        ))}
      </View>
      <Rule />
      <Figures
        rows={[
          { label: "Items", value: formatMoney(pkg.itemsSubtotal) },
          pkg.discountShare > 0 && { label: "Discount", value: `−${formatMoney(pkg.discountShare)}`, tone: "success" },
          !feeOnOrder && { label: "Delivery", value: pkg.deliveryFee ? formatMoney(pkg.deliveryFee) : pkg.deliveryFeeWaived ? "Free (waived)" : "Free" },
          count > 1 && (!feeOnOrder || pkg.discountShare > 0) && { label: "Package total", value: formatMoney(packageTotal(pkg)), total: true },
        ]}
      />
      {onMessage ? <Button full variant="outline" icon="message-circle" label="Message the shop" onPress={onMessage} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  top: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
  store: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, flexGrow: 1, flexShrink: 1, flexBasis: 160 },
  logo: { width: 40, height: 40, borderRadius: 20 },
  names: { flexShrink: 1 },
  rider: { borderRadius: radius.lg, padding: 14, gap: 4 },
  eta: { flexDirection: "row", alignItems: "center", gap: 8 },
});
