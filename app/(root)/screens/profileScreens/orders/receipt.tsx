import { Figures } from "@/components/orders/Figures";
import { SignInState } from "@/components/orders/SignInState";
import { Badge, BottomBar, Button, Card, EmptyState, ErrorState, formatMoney, Rule, ScreenHeader, Skeleton, Txt } from "@/components/ui";
import { SUPPORT_EMAIL } from "@/constants/legal";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useOrder } from "@/hooks/useOrders";
import { useResponsive } from "@/styles/responsive";
import type { Order } from "@/types/order";
import { goBackOr } from "@/utils/navigation";
import { onDayAt } from "@/utils/orderDates";
import { orderIsPaid } from "@/utils/orderState";
import { orderView, packageTotal, STATUS_LABEL } from "@/utils/orderView";
import { receiptText } from "@/utils/receiptText";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React from "react";
import { ScrollView, Share, StyleSheet, View } from "react-native";

export default function OrderReceiptScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const { order, isLoadingOrder, isRefreshing, orderErrorKind, refreshOrder } = useOrder(orderId);
  const back = () =>
    goBackOr(router, {
      fallback: { pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId } } as Href,
    });

  let body: React.ReactNode;
  if (order && !orderIsPaid(order) && !order.paid_at) {
    body = (
      <EmptyState
        icon="receipt-text"
        title="No receipt for this order yet"
        message={
          order.payment_status === "failed"
            ? "This order's payment didn't go through, so nothing was charged."
            : "You get a receipt once your payment is confirmed. It will be here as soon as it is."
        }
        action={{ label: "Back to order", onPress: back }}
      />
    );
  } else if (order) {
    body = (
      <>
        <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }]}>
          <Receipt order={order} />
        </ScrollView>
        <BottomBar>
          <Button
            icon="share"
            label="Share receipt"
            style={styles.share}
            onPress={() => void Share.share({ title: `ODOS receipt ${order.order_number}`, message: receiptText(order) }).catch(() => undefined)}
          />
        </BottomBar>
      </>
    );
  } else if (!user && !isHydrating) {
    body = <SignInState icon="receipt-text" title="Log in to see this receipt" message="Your receipts are kept with your orders." />;
  } else if (orderErrorKind && !isLoadingOrder) {
    body =
      orderErrorKind === "not_found" ? (
        <EmptyState icon="receipt-text" title="We couldn't find that order" message="Go back to your orders and open it from there." action={{ label: "Your orders", onPress: () => router.replace("/(root)/screens/profileScreens/orders") }} />
      ) : (
        <ErrorState title="We couldn't load this receipt" message="Check your connection and try again." onRetry={() => void refreshOrder()} retrying={isRefreshing} />
      );
  } else {
    body = (
      <View style={[styles.content, { paddingHorizontal: horizontalPadding }]} accessible accessibilityLabel="Loading your receipt">
        <Skeleton height={420} />
      </View>
    );
  }

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Receipt" onBack={back} />
      {body}
    </View>
  );
}

function Pair({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.pair}>
      <Txt variant="small" color="muted" style={styles.pairLabel}>
        {label}
      </Txt>
      <Txt variant="small" weight="medium" tabular selectable style={styles.pairValue}>
        {value}
      </Txt>
    </View>
  );
}

function Receipt({ order }: { order: Order }) {
  const { packages, status } = orderView(order);
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={styles.grow}>
          <Txt variant="heading" weight="bold">
            odos<Txt variant="heading" weight="bold" color="accentInk">.</Txt>
          </Txt>
          <Txt variant="small" color="muted">
            ODOS receipt
          </Txt>
        </View>
        <Badge label="Paid in full" tone="success" icon="check" />
      </View>
      <View style={styles.pairs}>
        <Pair label="Receipt for" value={order.order_number} />
        <Pair label="Placed" value={onDayAt(order.placed_at)} />
        {order.paid_at ? <Pair label="Paid" value={onDayAt(order.paid_at)} /> : null}
        <Pair label="Method" value={order.payment_label} />
        <Pair label="Order status" value={STATUS_LABEL[status]} />
      </View>
      <Rule />
      <View style={styles.pairs}>
        <Txt variant="small" color="muted">
          Delivered to
        </Txt>
        <Txt variant="label" weight="regular" selectable>
          {[order.address_full_name, order.address_street, [order.address_city, order.address_region].filter(Boolean).join(", "), order.address_phone]
            .filter(Boolean)
            .join("\n")}
        </Txt>
      </View>
      <Rule />
      <View style={styles.items}>
        {order.items.map((item) => {
          const variant = [item.selected_color, item.selected_size && `size ${item.selected_size}`].filter(Boolean).join(", ");
          return (
            <View key={item.id} style={styles.pair}>
              <View style={styles.grow}>
                <Txt variant="label">{item.title}</Txt>
                <Txt variant="small" color="muted" tabular>
                  {item.quantity} × {formatMoney(item.unit_price)}
                  {variant ? `, ${variant}` : ""}
                </Txt>
              </View>
              <Txt variant="label" tabular>
                {formatMoney(item.line_total)}
              </Txt>
            </View>
          );
        })}
      </View>
      <Rule />
      <Figures
        rows={[
          { label: "Subtotal", value: formatMoney(order.subtotal_amount) },
          order.discount_amount > 0 && { label: "Discount", value: `−${formatMoney(order.discount_amount)}`, tone: "success" },
          { label: "Delivery", value: order.shipping_amount ? formatMoney(order.shipping_amount) : "Free" },
          { label: "Total paid", value: formatMoney(order.total_amount), total: true },
        ]}
      />
      {packages.length > 1 ? (
        <>
          <Rule />
          <View style={styles.pairs}>
            <Txt variant="small" color="muted">
              Paid to each vendor
            </Txt>
            <Figures rows={packages.map((pkg, index) => ({ label: `${pkg.storeName}, package ${index + 1}`, value: formatMoney(packageTotal(pkg)) }))} />
          </View>
        </>
      ) : null}
      <Rule />
      <Txt variant="small" color="muted">
        Questions about this order? Message the shop from the order page, or write to {SUPPORT_EMAIL}.
      </Txt>
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 24 },
  card: { gap: 16 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  grow: { flex: 1, minWidth: 0 },
  pairs: { gap: 6 },
  pair: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  pairLabel: { flexShrink: 0 },
  pairValue: { flexShrink: 1, textAlign: "right" },
  items: { gap: 12 },
  share: { flex: 1 },
});
