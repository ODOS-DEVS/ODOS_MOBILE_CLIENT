import { AppReviewPrompt } from "@/components/app-review/AppReviewPrompt";
import { GuideHintLink } from "@/components/help/GuideUi";
import CancelOrderSheet from "@/components/orders/CancelOrderSheet";
import { DeliveryActions } from "@/components/orders/DeliveryActions";
import DeliveryCelebration from "@/components/orders/DeliveryCelebration";
import { OrderReference } from "@/components/orders/OrderReference";
import { OrderStateNotice } from "@/components/orders/OrderStateNotice";
import { PackageCard } from "@/components/orders/PackageCard";
import { PackageDelivery } from "@/components/orders/PackageDelivery";
import ReturnRequestSheet, { type ReturnTarget } from "@/components/orders/ReturnRequestSheet";
import { SignInState } from "@/components/orders/SignInState";
import { Button, confirm, EmptyState, ErrorState, haptic, IconButton, Notice, ScreenHeader, Skeleton, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useAppReview } from "@/hooks/useAppReview";
import { useOrderTracking } from "@/hooks/useDeliveryTracking";
import { useOrder } from "@/hooks/useOrders";
import { useReviews } from "@/hooks/useReviews";
import { useResponsive } from "@/styles/responsive";
import type { Order, OrderItem } from "@/types/order";
import { riderCanBeFollowed } from "@/utils/liveTracking";
import { onDay } from "@/utils/orderDates";
import { cancellability, isOrderClosed, isOrderDelivered, orderIsPaid } from "@/utils/orderState";
import { orderView, STATUS_LABEL, type PackageView } from "@/utils/orderView";
import { problemText } from "@/utils/problemText";
import { goBackOr } from "@/utils/navigation";
import { openProductDetail } from "@/utils/productNavigation";
import { latestReturnFor, returnBlockedBecause } from "@/utils/returns";
import { buildReviewComposerRoute } from "@/utils/reviewNavigation";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ORDERS = "/(root)/screens/profileScreens/orders" as Href;
const back = () => goBackOr(router, { fallback: ORDERS });

export default function OrderDetailScreen() {
  const params = useLocalSearchParams<{ orderId: string }>();
  const { colors } = useTheme();
  const { user, isHydrating } = useAuth();
  const { horizontalPadding } = useResponsive();
  const controls = useOrder(params.orderId);
  const { order, isLoadingOrder, isRefreshing, orderErrorKind, refreshOrder } = controls;
  const page = [styles.page, { backgroundColor: colors.background }];

  if (order) return <OrderPage key={order.id} {...controls} order={order} />;

  return (
    <View style={page}>
      <ScreenHeader title="Order" onBack={back} />
      {!user && !isHydrating ? (
        <SignInState icon="package" title="Log in to see this order" message="Your orders and their deliveries are in your account." />
      ) : orderErrorKind === "not_found" ? (
        <EmptyState
          icon="receipt-text"
          title="We couldn't find that order"
          message="It may have been removed, or it belongs to another account."
          action={{ label: "Your orders", onPress: () => router.replace(ORDERS) }}
        />
      ) : orderErrorKind && !isLoadingOrder ? (
        <ErrorState title="We couldn't load this order" message="Check your connection and try again." onRetry={() => void refreshOrder()} retrying={isRefreshing} />
      ) : (
        <View style={[styles.loading, { paddingHorizontal: horizontalPadding }]} accessibilityLabel="Loading your order" accessible>
          <Skeleton height={96} />
          <Skeleton height={320} />
          <Skeleton height={140} />
        </View>
      )}
    </View>
  );
}

type PageProps = Omit<ReturnType<typeof useOrder>, "order"> & { order: Order };

function OrderPage({ order, orderErrorKind, isRefreshing, refreshOrder, cancelOrder, removeOrder, confirmDelivery, createReturn, ...controls }: PageProps) {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { addItemsToCart } = useCart();
  const { reviews } = useReviews();
  const { showSuccessToast, showErrorToast } = useToast();
  const appReview = useAppReview();
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [returning, setReturning] = useState<ReturnTarget | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const { packages, history, status } = orderView(order);
  const riding = packages.filter((p) => p.status !== "cancelled" && riderCanBeFollowed(p.delivery?.status, "shopper"));
  const tracking = useOrderTracking(order.id, { enabled: riding.length > 0, onStep: () => void refreshOrder() });

  const delivered = isOrderDelivered(order);
  const closed = isOrderClosed(order);
  const ability = cancellability(order);
  const mixed = new Set(packages.map((p) => p.status)).size > 1;
  const behind = packages.filter((p) => p.status === status).length;
  const buyable = order.items.filter((item) => item.product_available !== false);

  // Only an arrival seen from this page is celebrated, not every old order that is opened.
  const wasDelivered = useRef(delivered);
  const askForReview = appReview.maybePromptAfterDelivery;
  useEffect(() => {
    if (!delivered || wasDelivered.current) return;
    wasDelivered.current = true;
    setReturning(null);
    setCancelling(false);
    setCelebrating(true);
  }, [delivered]);

  // The app's own rating waits until this delivery has been rated, so it never covers that question.
  const wasRated = useRef(Boolean(order.delivery_rating));
  useEffect(() => {
    if (!order.delivery_rating || wasRated.current) return;
    wasRated.current = true;
    void askForReview(order.id);
  }, [askForReview, order.delivery_rating, order.id]);

  const attempt = async (what: string, action: () => Promise<unknown>, failed: string) => {
    setBusy(what);
    try {
      await action();
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, failed));
    } finally {
      setBusy(null);
    }
  };

  const submitCancel = (reasonCode: string, note: string | null) =>
    attempt(
      "cancel",
      async () => {
        try {
          const answer = await cancelOrder(reasonCode, note);
          showSuccessToast(
            answer.cancellation_status === "requested"
              ? "We've asked the seller to confirm. We'll let you know their answer."
              : answer.refund_status && answer.refund_status !== "not_applicable"
                ? "Order cancelled. Your refund has been started."
                : "Order cancelled",
          );
        } finally {
          setCancelling(false);
        }
      },
      "We couldn't cancel this order. Check your connection and try again.",
    );

  const confirmPackage = async (pkg: PackageView) => {
    const sure = await confirm({
      title: `Have you received the package from ${pkg.storeName}?`,
      message: "Only confirm once it's in your hands. The shop is paid after this.",
      confirmLabel: "I've received it",
      cancelLabel: "Not yet",
    });
    if (!sure) return;
    await attempt(
      pkg.id,
      async () => {
        await confirmDelivery(pkg.id);
        showSuccessToast(`Marked ${pkg.storeName}'s package as received`);
      },
      "We couldn't confirm that package. Check your connection and try again.",
    );
  };

  const buyAgain = () =>
    attempt(
      "again",
      async () => {
        await addItemsToCart(
          buyable.map((item) => ({
            id: item.product_id,
            title: item.title,
            category: item.category ?? undefined,
            price: item.unit_price,
            imageKey: item.image_key ?? undefined,
            imageUrl: item.image_url ?? undefined,
            quantity: item.quantity,
            selectedColor: item.selected_color ?? undefined,
            selectedSize: item.selected_size ?? undefined,
          })),
        );
        showSuccessToast(buyable.length < order.items.length ? "Added what's still available to your cart" : "Added to cart");
        router.push("/(root)/(tabs)/cart");
      },
      "We couldn't add these to your cart. Try again.",
    );

  const remove = async () => {
    const sure = await confirm({
      title: "Remove this order?",
      message: "It leaves your list of orders. You can't bring it back.",
      confirmLabel: "Remove",
      cancelLabel: "Keep it",
      destructive: true,
    });
    if (!sure) return;
    await attempt(
      "remove",
      async () => {
        await removeOrder();
        back();
      },
      "We couldn't remove this order. Check your connection and try again.",
    );
  };

  const review = (item: OrderItem) => router.push(buildReviewComposerRoute({ orderId: order.id, productId: item.product_id }) as Href);

  const afterSaleFor = (item: OrderItem) => {
    const reviewed = reviews.some((r) => r.orderId === order.id && r.productId === item.product_id);
    return {
      request: latestReturnFor(order, item.id),
      // The API takes returns once the whole order has arrived.
      blocked: returnBlockedBecause(order, item) ?? (delivered ? null : "You can return this once the rest of your order has arrived"),
      reviewed,
      onReturn: () => setReturning({ order, item }),
      onReview: () => review(item),
    };
  };

  const notice = <OrderStateNotice order={order} />;
  const cancelNote = !ability.can && ability.reason && !delivered ? <Notice message={ability.reason} /> : null;

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={`Order ${order.order_number}`}
        subtitle={`Placed ${onDay(order.placed_at)}`}
        onBack={back}
        actions={
          // Nothing was received for an unpaid order, so there is nothing to give a receipt for.
          orderIsPaid(order) || order.paid_at ? (
            <IconButton
              icon="receipt-text"
              label="Receipt"
              onPress={() =>
                router.push({ pathname: "/(root)/screens/profileScreens/orders/receipt", params: { orderId: order.id } })
              }
            />
          ) : null
        }
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refreshOrder()} tintColor={colors.muted} />}
      >
        {orderErrorKind ? (
          <Notice
            tone="warning"
            message={
              orderErrorKind === "not_found"
                ? "This order is no longer in your account."
                : "You're offline or ODOS can't be reached. This is the last we heard about your order."
            }
            style={{ marginHorizontal: horizontalPadding, marginBottom: 12 }}
          />
        ) : null}

        {riding.map((pkg) => (
          <View key={pkg.id}>
            {packages.length > 1 ? (
              <Txt variant="label" style={{ paddingHorizontal: horizontalPadding, paddingVertical: 10 }}>
                Package from {pkg.storeName}
              </Txt>
            ) : null}
            <PackageDelivery pkg={pkg} tracking={tracking.trackFor(pkg.id)} />
          </View>
        ))}

        <View style={[styles.sections, { paddingHorizontal: horizontalPadding }]}>
          {riding.length ? null : notice}

          {mixed ? (
            <Notice
              title="Each vendor delivers separately"
              message={`Your order follows its least advanced package: ${behind} of ${packages.length} ${behind === 1 ? "is" : "are"} ${STATUS_LABEL[status].toLowerCase()}.`}
            />
          ) : null}

          <DeliveryActions order={order} confirmDelivery={confirmDelivery} {...controls} />

          {packages.map((pkg, index) => {
            const { storeId } = pkg;
            return (
              <PackageCard
                key={pkg.id}
                pkg={pkg}
                number={index + 1}
                count={packages.length}
                history={history}
                feeOnOrder={order.shipping_amount > 0 && packages.every((p) => !p.deliveryFee && !p.deliveryFeeWaived)}
                mayCancel={ability.can}
                confirming={busy === pkg.id}
                afterSaleFor={afterSaleFor}
                onConfirm={() => void confirmPackage(pkg)}
                onOpenItem={(item) =>
                  openProductDetail(
                    { id: item.product_id, title: item.title, imageUrl: item.image_url ?? undefined, imageKey: item.image_key ?? undefined },
                    { sourceScreen: "order_detail", storeId },
                  )
                }
                onOpenStore={storeId ? () => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: storeId } }) : undefined}
                onMessage={
                  storeId
                    ? () =>
                        router.push({
                          pathname: "/(root)/screens/productDetails/chat/[vendorId]",
                          params: { vendorId: storeId, vendorName: pkg.storeName },
                        })
                    : undefined
                }
              />
            );
          })}

          {riding.length ? notice : null}
          {cancelNote}

          {ability.can || ((delivered || closed) && buyable.length) || order.status === "cancelled" ? (
            <View style={styles.actions}>
              {(delivered || closed) && buyable.length ? (
                <Button full icon="rotate-cw" label="Buy again" loading={busy === "again"} onPress={() => void buyAgain()} />
              ) : null}
              {ability.can ? (
                <Button
                  full
                  variant="outline"
                  label={ability.requiresReview ? "Request cancellation" : "Cancel order"}
                  onPress={() => setCancelling(true)}
                />
              ) : null}
              {order.status === "cancelled" ? (
                <Button full variant="ghost" icon="trash-2" label="Remove from your orders" loading={busy === "remove"} onPress={() => void remove()} />
              ) : null}
            </View>
          ) : null}

          <OrderReference order={order} />
          <GuideHintLink slug="tracking-delivery" label="What each delivery stage means" />
        </View>
      </ScrollView>

      <CancelOrderSheet open={cancelling} order={order} busy={busy === "cancel"} onClose={() => setCancelling(false)} onSubmit={submitCancel} />
      <ReturnRequestSheet
        target={returning}
        onClose={() => setReturning(null)}
        onSubmit={async (payload) => {
          await createReturn(payload);
          setReturning(null);
          showSuccessToast("Return request submitted");
        }}
      />
      <DeliveryCelebration
        visible={celebrating}
        onDone={() => setCelebrating(false)}
      />
      <AppReviewPrompt visible={appReview.visible} onRate={appReview.handleRate} onDismiss={appReview.handleDismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  loading: { gap: 16, paddingTop: 12 },
  sections: { gap: 20, paddingTop: 8 },
  actions: { gap: 8 },
});
