import { AppReviewPrompt } from "@/components/app-review/AppReviewPrompt";
import { PinSheet } from "@/components/checkout/PinSheet";
import { openGuide } from "@/components/help/guides/GuideRow";
import CancelOrderSheet from "@/components/orders/CancelOrderSheet";
import DeliveryCelebration from "@/components/orders/DeliveryCelebration";
import DeliveryProblemSheet from "@/components/orders/DeliveryProblemSheet";
import { DeliveryRating } from "@/components/orders/DeliveryRating";
import { OrderHistorySheet, OrderReference } from "@/components/orders/OrderReference";
import { OrderRefunds } from "@/components/orders/OrderRefunds";
import { OrderStage } from "@/components/orders/OrderStage";
import { PackageCard } from "@/components/orders/PackageCard";
import { ReceiverSheet } from "@/components/orders/ReceiverSheet";
import RescheduleRequestSheet from "@/components/orders/RescheduleRequestSheet";
import ReturnRequestSheet, { type ReturnTarget } from "@/components/orders/ReturnRequestSheet";
import { SignInState } from "@/components/orders/SignInState";
import { useOrderActions } from "@/components/orders/useOrderActions";
import { VisitCodePanel } from "@/components/orders/VisitCodePanel";
import { LiveHeadline, LiveMap, RiderRow, useLiveDelivery } from "@/components/tracking";
import {
  BottomBar,
  Button,
  Card,
  Chip,
  ChipRow,
  EmptyState,
  ErrorState,
  IconButton,
  ListRow,
  Notice,
  ScreenHeader,
  Skeleton,
  Txt,
  type ListRowProps,
} from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useAppReview } from "@/hooks/useAppReview";
import { useOrderTracking } from "@/hooks/useDeliveryTracking";
import { useOrder } from "@/hooks/useOrders";
import { useReviews } from "@/hooks/useReviews";
import { useResponsive } from "@/styles/responsive";
import type { Order, OrderItem } from "@/types/order";
import { deliveryIsActive } from "@/utils/deliveryStatus";
import { buildMapsSearchUrl } from "@/utils/location";
import { goBackOr } from "@/utils/navigation";
import { orderVisits, shopNames, stageOf, visitCode, visitIsFollowed, visitLead, visitToShow } from "@/utils/orderArrival";
import { onDay } from "@/utils/orderDates";
import { cancellability, isOrderClosed, isOrderDelivered, isOrderLive, orderIsPaid } from "@/utils/orderState";
import {
  isCollect,
  orderView,
  packageIsBack,
  packageIsGoingBack,
  packageMayArrive,
  packageMayBeRescheduled,
  stepEvidence,
  type PackageView,
} from "@/utils/orderView";
import { openProductDetail } from "@/utils/productNavigation";
import { latestReturnFor, returnBlockedBecause } from "@/utils/returns";
import { buildReviewComposerRoute } from "@/utils/reviewNavigation";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Linking, RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ORDERS = "/(root)/screens/profileScreens/orders" as Href;
const back = () => goBackOr(router, { fallback: ORDERS });
/** How far the details come up over the panel. */
const LIP = radius.sheet;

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
          <Skeleton height={340} />
          <Skeleton height={140} />
          <Skeleton height={96} />
        </View>
      )}
    </View>
  );
}

type PageProps = Omit<ReturnType<typeof useOrder>, "order"> & { order: Order };
type SheetName = "cancel" | "problem" | "reschedule" | "receiver" | "location" | "history";

function OrderPage({ order, ...controls }: PageProps) {
  const { orderErrorKind, isRefreshing, refreshOrder } = controls;
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { reviews } = useReviews();
  const { showSuccessToast, showErrorToast } = useToast();
  const appReview = useAppReview();
  const act = useOrderActions(order, controls, { onGone: back });
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [returning, setReturning] = useState<ReturnTarget | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const shut = () => setSheet(null);
  const closeIf = (done: boolean) => {
    if (done) shut();
  };

  const { packages, history } = orderView(order);
  const collecting = isCollect(order);
  const delivered = isOrderDelivered(order);
  const closed = isOrderClosed(order);
  const running = isOrderLive(order) && orderIsPaid(order);
  const ability = cancellability(order);

  // One visit leads the page: the one the shopper picked, or else the one that needs them first.
  const visits = orderVisits(packages);
  const picked = visits.findIndex((visit) => visit.some((pkg) => pkg.id === chosen));
  const at = picked >= 0 ? picked : visitToShow(visits);
  const visit = visits[at] ?? [];
  const lead = visitLead(visit);
  const followed = running && visitIsFollowed(visit);
  const tracking = useOrderTracking(order.id, { enabled: running && visits.some(visitIsFollowed), onStep: () => void refreshOrder() });
  const live = useLiveDelivery({
    audience: "shopper",
    status: (followed && lead?.delivery?.status) || "",
    etaMinutes: lead?.delivery?.etaMinutes,
    tracking: tracking.trackFor(lead?.id ?? ""),
    rider: {
      name: lead?.delivery?.riderFirstName ?? null,
      phone: lead?.delivery?.riderPhone ?? null,
      vehicleType: lead?.delivery?.vehicleType ?? null,
    },
    storeName: shopNames(visit),
  });
  const map = followed ? live.map : null;
  const stage = stageOf(order, visit);
  const code = running ? visitCode(visit) : null;
  // Tracking hears of the handover first, and the code is spent from then on.
  const spent = followed && live.status === "delivered";

  const coming = packages.filter((pkg) => pkg.status !== "delivered" && pkg.status !== "cancelled");
  const mayArrive = packages.filter(packageMayArrive);
  // A rider's code completes the delivery by itself, so saying so by hand steps back while one is coming.
  const byHand = mayArrive.filter((pkg) => !deliveryIsActive(pkg.delivery?.status));
  const ridden = mayArrive.find((pkg) => !byHand.includes(pkg));
  const everything = coming.length > 0 && byHand.length === coming.length;
  const onTheRoad = packages.some((pkg) => pkg.status === "out_for_delivery" && !packageIsBack(pkg));
  const mayReport = running && (onTheRoad || packages.some((pkg) => pkg.status === "delayed"));
  const movable = running ? packages.filter(packageMayBeRescheduled) : [];
  const asked = packages.find((pkg) => pkg.rescheduleRequestedAt && !pkg.deliveredAt && pkg.status !== "cancelled");
  const mayPin = running && !collecting && !coming.some((pkg) => packageIsGoingBack(pkg));
  // The rider already has it, so moving it now would send them somewhere they never agreed to.
  const mayMovePin = mayPin && !(order.has_map_pin && coming.some((pkg) => deliveryIsActive(pkg.delivery?.status)));

  // Only an arrival seen from this page is celebrated, not every old order that is opened.
  const wasDelivered = useRef(delivered);
  const askForReview = appReview.maybePromptAfterDelivery;
  useEffect(() => {
    if (!delivered || wasDelivered.current) return;
    wasDelivered.current = true;
    setReturning(null);
    setSheet(null);
    setCelebrating(true);
  }, [delivered]);

  // The app's own rating waits until this delivery has been rated, so it never covers that question.
  const wasRated = useRef(Boolean(order.delivery_rating));
  useEffect(() => {
    if (!order.delivery_rating || wasRated.current) return;
    wasRated.current = true;
    void askForReview(order.id);
  }, [askForReview, order.delivery_rating, order.id]);

  const afterSaleFor = (item: OrderItem) => ({
    request: latestReturnFor(order, item.id),
    // The API takes returns once the whole order has arrived.
    blocked: returnBlockedBecause(order, item) ?? (delivered ? null : "You can return this once the rest of your order has arrived"),
    reviewed: reviews.some((r) => r.orderId === order.id && r.productId === item.product_id),
    onReturn: () => setReturning({ order, item }),
    onReview: () => router.push(buildReviewComposerRoute({ orderId: order.id, productId: item.product_id }) as Href),
  });

  // On an order to collect, the address is the shop's own.
  const shopPlace = [order.address_street, order.address_city, order.address_region].filter(Boolean).join(", ");
  const shopMap = buildMapsSearchUrl(shopPlace);
  const directions = () => {
    if (shopMap) void Linking.openURL(shopMap).catch(() => showErrorToast("We couldn't open a map on this phone."));
  };

  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.value = event.contentOffset.y;
  });
  const top = insets.top + 60;
  const stageHeight = Math.round(Math.min(460, height * (map ? 0.5 : 0.46)));
  // The panel moves at half the speed of the details, so they slide up over it.
  const sinking = useAnimatedStyle(() => ({ transform: [{ translateY: Math.max(0, scrolled.value) * 0.5 }] }));
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(scrolled.value, [stageHeight * 0.45, stageHeight * 0.7], [0, 1], "clamp") }));

  const rows: (ListRowProps & { key: string })[] = [];
  const row = (when: boolean, next: ListRowProps) => when && rows.push({ key: next.title, ...next });
  row(running && ridden !== undefined, { icon: "package-check", title: "I already have it", onPress: () => void act.receive(mayArrive.length === coming.length ? undefined : ridden) });
  row(mayReport, { icon: "triangle-alert", title: "Report a problem", onPress: () => setSheet("problem") });
  row(movable.length > 0, { icon: "calendar-clock", title: "Ask for another time", onPress: () => setSheet("reschedule") });
  row(running && !collecting, {
    icon: "user-round",
    title: order.receiver_name ? "Receiver" : "Someone else will receive it",
    value: order.receiver_name ?? undefined,
    onPress: () => setSheet("receiver"),
  });
  row(mayMovePin && Boolean(order.has_map_pin), { icon: "map-pin", title: "Move the map pin", onPress: () => setSheet("location") });
  row(history.length > 0, { icon: "history", title: "What happened when", onPress: () => setSheet("history") });
  // Nothing was received for an unpaid order, so there is nothing to give a receipt for.
  row(orderIsPaid(order) || Boolean(order.paid_at), {
    icon: "receipt-text",
    title: "Receipt",
    onPress: () => router.push({ pathname: "/(root)/screens/profileScreens/orders/receipt", params: { orderId: order.id } }),
  });
  row(true, { icon: "circle-question-mark", title: "How delivery works", onPress: () => openGuide("tracking-delivery") });
  row(ability.can, { icon: "circle-x", title: ability.requiresReview ? "Ask to cancel" : "Cancel this order", destructive: true, onPress: () => setSheet("cancel") });
  row(order.status === "cancelled", { icon: "trash-2", title: "Remove from your orders", destructive: true, onPress: () => void act.remove() });

  const main =
    running && everything
      ? { icon: "package-check" as const, label: coming.length > 1 ? "I have everything" : "I have my order", busy: act.busy === "receive", go: () => void act.receive() }
      : running && shopMap && stage.headline === "Ready to collect"
        ? { icon: "navigation" as const, label: "Get directions", busy: false, go: directions }
        : (delivered || closed) && act.canBuyAgain
          ? { icon: "rotate-cw" as const, label: "Buy again", busy: act.busy === "again", go: () => void act.buyAgain() }
          : null;

  const renderPackage = (pkg: PackageView) => {
    const { storeId } = pkg;
    return (
      <PackageCard
        key={pkg.id}
        pkg={pkg}
        several={packages.length > 1}
        collecting={collecting}
        feeOnOrder={collecting || (order.shipping_amount > 0 && packages.every((p) => !p.deliveryFee && !p.deliveryFeeWaived))}
        confirm={running && !everything && byHand.includes(pkg) ? { busy: act.busy === pkg.id, onPress: () => void act.receive(pkg) } : null}
        afterSaleFor={afterSaleFor}
        onOpenItem={(item) =>
          openProductDetail(
            { id: item.product_id, title: item.title, imageUrl: item.image_url ?? undefined, imageKey: item.image_key ?? undefined },
            { sourceScreen: "order_detail", storeId },
          )
        }
        onOpenStore={storeId ? () => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: storeId } }) : undefined}
        onMessage={
          storeId
            ? () => router.push({ pathname: "/(root)/screens/productDetails/chat/[vendorId]", params: { vendorId: storeId, vendorName: pkg.storeName } })
            : undefined
        }
      />
    );
  };

  const headline = <LiveHeadline view={live.view} />;
  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      {/* Shows when the page is pulled down past its top. */}
      <View style={[styles.behind, { height: stageHeight, backgroundColor: map ? colors.surfaceMuted : cloth[stage.cloth].fill }]} />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void refreshOrder()} progressViewOffset={top} tintColor={map ? colors.muted : cloth[stage.cloth].ink} />}
      >
        <Animated.View style={sinking}>
          {map ? (
            <LiveMap height={stageHeight} {...map} coverTop={top} coverBottom={LIP} caption={headline} />
          ) : (
            <OrderStage
              stage={stage}
              when={(followed && live.view.detail) || (stage.cloth === "dot" ? null : stage.when)}
              detail={followed ? live.view.note : stage.detail}
              stops={followed ? live.view.stops : null}
              collecting={collecting}
              evidence={lead || visit[0] ? stepEvidence(lead ?? visit[0], history, { packageCount: packages.length, collecting }) : []}
              top={top}
              bottom={LIP}
              height={stageHeight}
            />
          )}
        </Animated.View>

        <View style={[styles.sheet, { backgroundColor: colors.background, paddingHorizontal: horizontalPadding, paddingBottom: (main ? 0 : insets.bottom) + 32 }]}>
          <View style={[styles.grabber, { backgroundColor: colors.line }]} />

          {visits.length > 1 ? (
            <ChipRow inset={horizontalPadding} style={[styles.visits, { marginHorizontal: -horizontalPadding }]}>
              {visits.map((v, index) => (
                <Chip key={v[0].id} label={v.length > 1 ? `${v[0].storeName} and ${v.length - 1} more` : v[0].storeName} selected={index === at} onPress={() => setChosen(v[0].id)} />
              ))}
            </ChipRow>
          ) : null}

          {orderErrorKind ? (
            <Notice
              tone="warning"
              message={orderErrorKind === "not_found" ? "This order is no longer in your account." : "We can't reach ODOS right now. This is the last we heard about your order."}
            />
          ) : null}

          {map ? headline : null}

          {code && !spent ? (
            <VisitCodePanel
              state={code}
              collecting={collecting}
              several={visit.length > 1}
              now={stage.cloth === "dot"}
              renewing={act.busy === "code"}
              onRenew={(packageId) => void act.renewCode(packageId)}
            />
          ) : null}

          {followed && (live.person.name || live.person.phone) ? <RiderRow {...live.person} /> : null}
          {map && live.view.note ? (
            <Txt variant="label" weight="regular">
              {live.view.note}
            </Txt>
          ) : null}

          {collecting && running ? (
            <Card style={styles.place}>
              <View style={styles.grow}>
                <Txt variant="subheading">{shopNames(visit)}</Txt>
                <Txt variant="label" weight="regular" color="muted" selectable>
                  {shopPlace}
                </Txt>
              </View>
              {!shopMap || main?.go === directions ? null : <IconButton icon="navigation" variant="overlay" label="Get directions to the shop" onPress={directions} />}
            </Card>
          ) : null}

          {mayPin && order.has_map_pin === false ? (
            <Card style={styles.pin}>
              <Txt variant="subheading">Help your rider find you</Txt>
              <Txt variant="label" weight="regular" color="muted">
                Put your address on the map and the rider gets directions to your door.
              </Txt>
              <Button size="sm" icon="map-pin" label="Add your location" loading={act.busy === "place"} onPress={() => setSheet("location")} style={styles.start} />
            </Card>
          ) : null}

          {asked ? (
            <Notice title="You asked for another time" message={`${asked.rescheduleNote ? `${asked.rescheduleNote.replace(/\.$/, "")}. ` : ""}The shop will be in touch.`} />
          ) : null}

          {/* The API takes a rating once the whole order has arrived, not a package at a time. */}
          {delivered ? <DeliveryRating rating={order.delivery_rating} busy={act.busy === "rate"} onRate={(rating) => void act.rate(rating)} /> : null}

          <OrderRefunds order={order} />

          <View style={styles.visit}>
            {visits.length > 1 || visit.length > 1 ? (
              <Txt variant="heading">
                {visit.length === 1
                  ? `Visit ${at + 1} of ${visits.length}`
                  : visit.every((pkg) => pkg.status === "delivered")
                    ? "Arrived together"
                    : "Arriving together"}
              </Txt>
            ) : null}
            {visit.length > 1 && running ? (
              <Txt variant="label" weight="regular" color="muted">
                One rider collects from {shopNames(visit)}, then comes to you.
              </Txt>
            ) : null}
            {visit.map(renderPackage)}
          </View>

          <Card style={styles.rows}>
            {rows.map(({ key, ...rest }, index) => (
              <ListRow key={key} {...rest} divider={index < rows.length - 1} />
            ))}
          </Card>
          {!ability.can && ability.reason ? (
            <Txt variant="small" color="muted">
              {ability.reason}
            </Txt>
          ) : null}

          <OrderReference order={order} />
          <Txt variant="small" color="muted" selectable>
            Order {order.order_number}, placed {onDay(order.placed_at)}
          </Txt>
        </View>
      </Animated.ScrollView>

      <Animated.View pointerEvents="none" style={[styles.bar, { height: top, paddingTop: insets.top, backgroundColor: colors.background }, bar]}>
        <Txt variant="subheading" numberOfLines={1} align="center">
          {map ? live.view.headline : stage.headline}
        </Txt>
      </Animated.View>
      <IconButton icon="arrow-left" label="Back" variant="overlay" onPress={back} style={[styles.back, { top: insets.top + 8 }]} />

      {main ? (
        <BottomBar>
          <Button size="lg" variant="accent" icon={main.icon} label={main.label} loading={main.busy} onPress={main.go} style={styles.grow} />
        </BottomBar>
      ) : null}

      <CancelOrderSheet
        open={sheet === "cancel"}
        order={order}
        busy={act.busy === "cancel"}
        onClose={shut}
        onSubmit={(reasonCode, note) => void act.cancel(reasonCode, note).then(closeIf)}
      />
      <DeliveryProblemSheet open={sheet === "problem"} packages={coming} busy={act.busy === "problem"} onClose={shut} onSubmit={(report) => void act.report(report).then(closeIf)} />
      <RescheduleRequestSheet
        open={sheet === "reschedule"}
        packages={movable}
        busy={act.busy === "reschedule"}
        onClose={shut}
        onSubmit={(request) => void act.reschedule(request).then(closeIf)}
      />
      <ReceiverSheet open={sheet === "receiver"} order={order} busy={act.busy === "receiver"} onClose={shut} onSave={(name) => void act.receiver(name).then(closeIf)} />
      <PinSheet
        open={sheet === "location"}
        onClose={shut}
        pin={null}
        to={{
          fullName: order.address_full_name,
          phone: order.address_phone,
          street: order.address_street,
          city: order.address_city,
          region: order.address_region,
        }}
        onPin={(place) => void act.moveTo(place)}
      />
      <OrderHistorySheet open={sheet === "history"} order={order} rider={followed ? (live.track?.timeline ?? []) : []} onClose={shut} />
      <ReturnRequestSheet
        target={returning}
        onClose={() => setReturning(null)}
        onSubmit={async (payload) => {
          await controls.createReturn(payload);
          setReturning(null);
          showSuccessToast("Return request sent");
        }}
      />
      <DeliveryCelebration visible={celebrating} collected={collecting} onDone={() => setCelebrating(false)} />
      <AppReviewPrompt visible={appReview.visible} onRate={appReview.handleRate} onDismiss={appReview.handleDismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  loading: { gap: 16, paddingTop: 12 },
  behind: { position: "absolute", left: 0, right: 0, top: 0 },
  scroll: { flexGrow: 1 },
  sheet: { flexGrow: 1, marginTop: -LIP, borderTopLeftRadius: LIP, borderTopRightRadius: LIP, borderCurve: "continuous", paddingTop: 10, gap: 24 },
  grabber: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, marginBottom: -4 },
  visits: { flexGrow: 0 },
  visit: { gap: 18 },
  place: { flexDirection: "row", alignItems: "center", gap: 12 },
  pin: { gap: 6 },
  start: { alignSelf: "flex-start", marginTop: 6 },
  rows: { padding: 0, overflow: "hidden" },
  bar: { position: "absolute", left: 0, right: 0, top: 0, justifyContent: "center", paddingHorizontal: 72 },
  back: { position: "absolute", left: 16 },
  grow: { flex: 1 },
});
