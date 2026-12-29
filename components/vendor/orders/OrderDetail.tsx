import { Badge, BottomBar, Button, confirm, Icon, IconButton, Media, Notice, Press, ScreenHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorOrder } from "@/types/vendorOrder";
import { deliveryIsActive, phoneHref } from "@/utils/deliveryStatus";
import { pickCroppedImage } from "@/utils/imagePicker";
import { riderCanBeFollowed } from "@/utils/liveTracking";
import { resolveApiMediaUrl } from "@/utils/media";
import { shortDay, shortDayTime } from "@/utils/shortDate";
import {
  canCancelVendorOrder,
  canNotifyDeparture,
  deliveryMethodLabel,
  isVendorOrderOverdue,
  isWaitingToGoAgain,
  nextStep,
  queueOf,
  vendorOrderAddress,
  vendorOrderIsOpen,
  vendorOrderStatusLabel,
  vendorOrderStatusTone,
  waitLabel,
} from "@/utils/vendorOrderFulfillment";
import React, { useState } from "react";
import { Linking, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CancellationRequests } from "./CancellationRequests";
import { CancelOrderSheet } from "./CancelOrderSheet";
import { LiveRider, RiderPanel } from "./OrderDelivery";
import { OrderItems } from "./OrderItems";
import { OrderProgress } from "./OrderProgress";
import { PackingSlipSheet } from "./PackingSlipSheet";
import { Line, Panel } from "./Panel";
import { ChooseRiderSheet } from "./RiderSheets";

type Job = "advance" | "photo" | "notify" | "request" | null;

/** Why there is no next button, when it isn't obvious. */
function waitingFor(order: VendorOrder) {
  if (isWaitingToGoAgain(order)) return "This package is waiting to go out again. Agree a new time with the customer.";
  if (order.status === "out_for_delivery") {
    return "The customer confirms delivery in their own app. A shop can’t mark an order delivered.";
  }
  return null;
}

/** One order, from packing it to being paid for it. The next step stays under the thumb. */
export function OrderDetail({
  order,
  ridersOn,
  onRefresh,
}: {
  order: VendorOrder;
  /** Whether ODOS riders are switched on. */
  ridersOn: boolean;
  onRefresh: () => Promise<void>;
}) {
  const { colors } = useTheme();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const actions = useVendorOrderActions();
  const busy = useVendorOrdersStore((state) => state.busyIds.includes(order.id));
  const [job, setJob] = useState<Job>(null);
  const [sheet, setSheet] = useState<"slip" | "cancel" | "rider" | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const open = vendorOrderIsOpen(order.status);
  const live = riderCanBeFollowed(order.delivery?.status, "seller");
  const again = isWaitingToGoAgain(order);
  const asked = order.cancellationStatus === "requested" && open;
  const next = asked ? null : nextStep(order);
  // Packed, on the shelf and nobody has it. A rider collects from one shop only.
  const canChooseRider = ridersOn && !live && !asked && order.packageCount === 1 && (order.status === "ready" || again);
  const canRequestRider =
    ridersOn && open && order.status !== "out_for_delivery" && !live && !asked && !canChooseRider && order.packageCount === 1 && !deliveryIsActive(order.delivery?.status);
  // The shop took it out itself, which ended the search for a rider.
  const sentWithoutRider = order.delivery?.status === "cancelled" && (order.status === "out_for_delivery" || order.status === "delivered");
  const address = vendorOrderAddress(order);
  const phone = order.customerPhone;
  const why = waitingFor(order);
  const photo = resolveApiMediaUrl(order.dispatchPhotoUrl);

  const run = async (name: Exclude<Job, null>, work: () => Promise<unknown>) => {
    setJob(name);
    await work();
    setJob(null);
  };

  const openLink = (link: string, failed: string) => Linking.openURL(link).catch(() => showToast(failed, "error"));

  const addPhoto = async () => {
    const picked = await pickCroppedImage();
    if (!picked.granted) showToast("Allow ODOS to see your photos in your phone’s settings, then try again.", "warning");
    else if (picked.tooLarge) showToast("That photo is too large. Choose one under 18 MB.", "error");
    else if (picked.uri) await run("photo", () => actions.addPhoto(order, picked.uri));
  };

  const requestRider = async () => {
    const agreed = await confirm({
      title: "Hand this delivery to an ODOS rider?",
      message:
        "ODOS sends one of its own riders to collect and deliver this order, and the delivery fee pays them. Orders you don’t ask about stay with your own rider.",
      confirmLabel: "Request rider",
    });
    if (agreed) await run("request", () => actions.requestRider(order));
  };

  const goAgain = () => run("advance", () => actions.sendAgain(order));
  const advance = () => run("advance", () => actions.advance(order));

  const frame = { width: "100%" as const, maxWidth: contentMaxWidth, alignSelf: "center" as const };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={`Order ${order.orderNumber}`}
        actions={
          <>
            <IconButton icon="receipt-text" label="Packing slip" onPress={() => setSheet("slip")} />
            {phone ? (
              <IconButton
                icon="phone"
                label={`Call ${order.customerName ?? "the customer"}`}
                onPress={() => openLink(phoneHref(phone), `This phone can’t make calls. The number is ${phone}.`)}
              />
            ) : null}
          </>
        }
      />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={{ paddingBottom: next || canChooseRider || again ? 8 : insets.bottom + 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.muted}
            onRefresh={() => {
              setRefreshing(true);
              void onRefresh().finally(() => setRefreshing(false));
            }}
          />
        }
      >
        <View style={frame}>
          {live && order.delivery ? <LiveRider order={order} delivery={order.delivery} onStep={() => void onRefresh()} /> : null}

          <View style={{ paddingHorizontal: horizontalPadding }}>
            <View style={styles.head}>
              {asked ? <CancellationRequests orders={[order]} /> : null}
              <View style={styles.badges}>
                <Badge label={vendorOrderStatusLabel(order)} tone={vendorOrderStatusTone(order)} />
                {isVendorOrderOverdue(order) ? <Badge label={waitLabel(order)} tone="danger" icon="clock" /> : null}
              </View>
              <Txt variant="label" weight="regular" color="muted">
                Placed {shortDayTime(order.placedAt)}
                {order.packageCount > 1 ? `, bag ${order.packageNumber} of ${order.packageCount}` : ""}
              </Txt>
              {order.packageCount > 1 ? (
                <Notice
                  message={`This order has items from ${order.packageCount} shops. Everything here is your bag only. The customer may ask about items another shop is sending.`}
                />
              ) : null}
              {why && !live ? <Notice message={why} /> : null}
              {order.rescheduleNote ? <Notice tone="warning" title="The customer asked for another time" message={order.rescheduleNote} /> : null}
              {order.deliveryProblem ? <Notice tone="danger" title="Delivery problem" message={order.deliveryProblem} /> : null}
            </View>

            {order.delivery && !live && !sentWithoutRider ? <RiderPanel order={order} delivery={order.delivery} /> : null}

            <OrderItems order={order} />

            <Panel title="Deliver to">
              <View style={styles.block}>
                <Txt weight="semibold">{order.customerName ?? "Customer"}</Txt>
                <Txt>{address || "No address on file"}</Txt>
                <Txt variant="label" weight="regular" color="muted">
                  {deliveryMethodLabel(order.deliveryMethod)}
                </Txt>
              </View>
              {order.deliveryInstructions ? <Notice title="Delivery note" message={order.deliveryInstructions} /> : null}
              <View style={styles.pair}>
                {phone ? (
                  <Button
                    label="Call"
                    icon="phone"
                    variant="outline"
                    accessibilityLabel={`Call ${order.customerName ?? "the customer"} on ${phone}`}
                    onPress={() => openLink(phoneHref(phone), `This phone can’t make calls. The number is ${phone}.`)}
                    style={styles.half}
                  />
                ) : null}
                {address && open && !live ? (
                  <Button
                    label="Directions"
                    icon="map-pin"
                    variant="outline"
                    onPress={() =>
                      openLink(
                        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
                        "We couldn’t open a map on this phone.",
                      )
                    }
                    style={styles.half}
                  />
                ) : null}
              </View>
            </Panel>

            {open && !live && !asked ? (
              <Panel title="Sending it out">
                {canRequestRider ? (
                  <Button full variant="outline" icon="bike" label="Request an ODOS rider" loading={job === "request"} disabled={busy} onPress={() => void requestRider()} />
                ) : null}
                {canNotifyDeparture(order) ? (
                  <Button
                    full
                    variant="outline"
                    icon="bell-ring"
                    label={order.departureNotifiedAt ? "Notify again" : "Notify departure"}
                    accessibilityHint="Tells the customer you’re on the way"
                    loading={job === "notify"}
                    disabled={busy}
                    onPress={() => void run("notify", () => actions.notifyDeparture(order))}
                  />
                ) : null}
                {order.departureNotifiedAt ? (
                  <Txt variant="small" color="muted">
                    The customer was told on {shortDayTime(order.departureNotifiedAt)}.
                  </Txt>
                ) : null}
                <Button
                  full
                  variant="outline"
                  icon="camera"
                  label={photo ? "Replace dispatch photo" : "Add dispatch photo"}
                  loading={job === "photo"}
                  disabled={busy}
                  onPress={() => void addPhoto()}
                />
                {photo ? null : (
                  <Txt variant="small" color="muted">
                    A photo of the packed order, shown to the customer.
                  </Txt>
                )}
              </Panel>
            ) : null}

            {photo ? (
              <Panel title="Dispatch photo">
                <Media source={photo} name="Dispatch photo" alt={`Dispatch photo for order ${order.orderNumber}`} style={styles.photo} />
              </Panel>
            ) : null}

            <Panel title="Payment">
              <Line label="Method" value={order.paymentLabel ?? "Not recorded"} />
              <Line
                label="Your money"
                value={
                  order.status === "cancelled"
                    ? "None, refunded to the shopper"
                    : order.isSettled
                      ? "In your earnings"
                      : order.status === "delivered"
                        ? "Not in your earnings yet"
                        : "Comes to you after delivery"
                }
              />
              {order.paidAt ? <Line label="Paid" value={shortDay(order.paidAt) ?? ""} /> : null}
            </Panel>

            <OrderProgress order={order} />

            {canCancelVendorOrder(order) && !asked ? (
              <Press onPress={() => setSheet("cancel")} disabled={busy} style={styles.cancel}>
                <Icon name="package-x" size={18} color={colors.danger} />
                <Txt variant="label" weight="semibold" color="danger">
                  Cancel order
                </Txt>
              </Press>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {next || again || canChooseRider ? (
        <BottomBar>
          {canChooseRider ? (
            <Button
              size="lg"
              variant={again ? "outline" : "accent"}
              label="Choose a rider"
              disabled={busy}
              onPress={() => setSheet("rider")}
              style={styles.main}
            />
          ) : null}
          {again && !asked ? (
            <Button size="lg" variant="accent" label="Send it out myself" loading={job === "advance"} disabled={busy} onPress={() => void goAgain()} style={styles.main} />
          ) : next ? (
            <Button
              size="lg"
              variant={canChooseRider ? "outline" : "accent"}
              label={next.label}
              loading={job === "advance"}
              disabled={busy}
              onPress={() => void advance()}
              style={styles.main}
            />
          ) : null}
        </BottomBar>
      ) : null}

      <PackingSlipSheet order={order} open={sheet === "slip"} onClose={() => setSheet(null)} />
      <ChooseRiderSheet order={order} open={sheet === "rider" && canChooseRider} onClose={() => setSheet(null)} />
      {queueOf(order.status) !== "done" ? (
        <CancelOrderSheet order={order} open={sheet === "cancel"} onClose={() => setSheet(null)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  head: { gap: 10, paddingTop: 8, paddingBottom: 20 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  block: { gap: 2 },
  pair: { flexDirection: "row", gap: 10 },
  half: { flex: 1, paddingHorizontal: 12 },
  photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: radius.lg },
  cancel: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 52 },
  main: { flex: 1, paddingHorizontal: 12 },
});
