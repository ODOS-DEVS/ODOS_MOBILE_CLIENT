import { BottomBar, Button, confirm, IconButton, ListRow, Media, Notice, RowGroup, ScreenHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorOrder } from "@/types/vendorOrder";
import { phoneHref } from "@/utils/contactLinks";
import { deliveryIsActive } from "@/utils/deliveryStatus";
import { pickCroppedImage } from "@/utils/imagePicker";
import { riderCanBeFollowed } from "@/utils/liveTracking";
import { resolveApiMediaUrl } from "@/utils/media";
import { shortDayTime } from "@/utils/shortDate";
import {
  canCancelVendorOrder,
  canNotifyDeparture,
  deliveryText,
  isCollect,
  isOnTheShelf,
  isWaitingToGoAgain,
  nextStep,
  queueOf,
  shopSendsIt,
  vendorOrderAddress,
  vendorOrderIsOpen,
} from "@/utils/vendorOrderFulfillment";
import React, { useState } from "react";
import { Linking, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CancellationRequests } from "./CancellationRequests";
import { CancelOrderSheet } from "./CancelOrderSheet";
import { LiveRider, RiderPanel } from "./OrderDelivery";
import { HandOverSheet } from "./HandOverSheet";
import { OrderHistorySheet } from "./OrderHistorySheet";
import { OrderItems, OrderMoney } from "./OrderItems";
import { OrderStage } from "./OrderStage";
import { PackingSlipSheet } from "./PackingSlipSheet";
import { Panel } from "./Panel";
import { useNextStep } from "./ReadyInSheet";
import { ChooseRiderSheet } from "./RiderSheets";

type Job = "advance" | "photo" | "notify" | "request" | null;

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
  const [sheet, setSheet] = useState<"slip" | "cancel" | "rider" | "code" | "history" | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const open = vendorOrderIsOpen(order.status);
  const live = riderCanBeFollowed(order.delivery?.status, "seller");
  const again = isWaitingToGoAgain(order);
  const asked = order.cancellationStatus === "requested" && open;
  const next = asked ? null : nextStep(order);
  const { go, sheet: readyIn } = useNextStep();
  // The customer comes for it, or an ODOS rider does: then there is nothing to send.
  const sends = shopSendsIt(order);
  const collecting = isCollect(order);
  const canChooseRider = sends && ridersOn && !live && !asked && isOnTheShelf(order);
  const canRequestRider =
    sends && ridersOn && open && order.status !== "out_for_delivery" && !live && !asked && !canChooseRider && !deliveryIsActive(order.delivery?.status);
  // The shop took it out itself, which ended the search for a rider.
  const sentWithoutRider = order.delivery?.status === "cancelled" && (order.status === "out_for_delivery" || order.status === "delivered");
  const address = vendorOrderAddress(order);
  const phone = order.customerPhone;
  const askCode = order.needsCustomerCode && open && !live && !asked && !again && !next;
  const sendAgain = order.status === "out_for_delivery" && isOnTheShelf(order) && sends && !live && !asked;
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

  const acts = Boolean(next || canChooseRider || sendAgain || askCode);
  const frame = { width: "100%" as const, maxWidth: contentMaxWidth, alignSelf: "center" as const };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={`Order ${order.orderNumber}`}
        actions={<IconButton icon="receipt-text" label="Packing slip" onPress={() => setSheet("slip")} />}
      />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={{ paddingBottom: acts ? 24 : insets.bottom + 32 }}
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
              {live ? null : (
                <OrderStage order={order} />
              )}
              {order.rescheduleNote ? <Notice tone="warning" title="The customer asked for another time" message={order.rescheduleNote} /> : null}
              {order.deliveryProblem ? (
                <Notice
                  tone="danger"
                  title="Delivery problem"
                  message={phone && open && sends ? `${order.deliveryProblem.replace(/\.$/, "")}. Call the customer to agree what happens next.` : order.deliveryProblem}
                />
              ) : null}
            </View>

            {order.delivery && !live && !sentWithoutRider ? <RiderPanel order={order} delivery={order.delivery} /> : null}

            <OrderItems order={order} />

            <Panel title={collecting ? "Who collects it" : "Who it’s for"}>
              <View style={styles.person}>
                <View style={styles.who}>
                  <Txt variant="subheading">{order.receiverName ?? order.customerName ?? "Customer"}</Txt>
                  {order.receiverName && order.customerName ? (
                    <Txt variant="label" weight="regular" color="muted">
                      {collecting ? "Ordered by" : "Takes it in for"} {order.customerName}
                    </Txt>
                  ) : null}
                  {collecting ? null : (
                    <Txt variant="label" weight="regular">
                      {address || "No address on file"}
                    </Txt>
                  )}
                  <Txt variant="small" color="muted">
                    {deliveryText(order)}
                  </Txt>
                </View>
                {phone ? (
                  <IconButton
                    icon="phone"
                    variant="soft"
                    label={`Call ${order.customerName ?? "the customer"} on ${phone}`}
                    onPress={() => openLink(phoneHref(phone), `This phone can’t make calls. The number is ${phone}.`)}
                  />
                ) : null}
                {address && open && !live && sends ? (
                  <IconButton
                    icon="navigation"
                    variant="soft"
                    label="Directions to the customer"
                    onPress={() =>
                      openLink(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, "We couldn’t open a map on this phone.")
                    }
                  />
                ) : null}
              </View>
              {order.deliveryInstructions ? <Notice title="Delivery note" message={order.deliveryInstructions} /> : null}
            </Panel>

            {open && sends && !live && !asked && order.status !== "pending" ? (
              <Panel title="Getting it there">
                <RowGroup>
                  {canRequestRider ? (
                    <ListRow
                      icon="bike"
                      title={job === "request" ? "Asking riders" : "Give it to an ODOS rider"}
                      description="They collect it from you, and the delivery fee pays them"
                      disabled={busy}
                      divider
                      onPress={() => void requestRider()}
                    />
                  ) : null}
                  {canNotifyDeparture(order) ? (
                    <ListRow
                      icon="bell-ring"
                      title={order.departureNotifiedAt ? "The customer knows you’re coming" : "Tell the customer you’re coming"}
                      description={order.departureNotifiedAt ? `Told on ${shortDayTime(order.departureNotifiedAt)}` : "Sends them a message now"}
                      disabled={busy}
                      divider
                      onPress={order.departureNotifiedAt ? undefined : () => void run("notify", () => actions.notifyDeparture(order))}
                    />
                  ) : null}
                  <ListRow
                    icon="camera"
                    title={job === "photo" ? "Adding the photo" : photo ? "Change the photo of the package" : "Add a photo of the package"}
                    description="The customer sees how it was packed"
                    disabled={busy}
                    onPress={() => void addPhoto()}
                  />
                </RowGroup>
              </Panel>
            ) : null}

            {photo ? (
              <Panel title="How it was packed">
                <Media source={photo} name="Package photo" alt={`Photo of the package for order ${order.orderNumber}`} style={styles.photo} />
              </Panel>
            ) : null}

            <OrderMoney order={order} />

            <RowGroup style={styles.last}>
              <ListRow icon="history" title="Order history" divider={canCancelVendorOrder(order) && !asked} onPress={() => setSheet("history")} />
              {canCancelVendorOrder(order) && !asked ? (
                <ListRow destructive icon="package-x" title="Cancel order" disabled={busy} onPress={() => setSheet("cancel")} />
              ) : null}
            </RowGroup>
          </View>
        </View>
      </ScrollView>

      {acts ? (
        <BottomBar>
          {canChooseRider ? (
            <Button
              size="lg"
              variant={sendAgain ? "outline" : "accent"}
              label="Choose a rider"
              disabled={busy}
              onPress={() => setSheet("rider")}
              style={styles.main}
            />
          ) : null}
          {askCode ? (
            <Button size="lg" variant="accent" icon="lock-keyhole" label="Enter the customer’s code" disabled={busy} onPress={() => setSheet("code")} style={styles.main} />
          ) : null}
          {sendAgain ? (
            <Button size="lg" variant="accent" label="Send it out myself" loading={job === "advance"} disabled={busy} onPress={() => void goAgain()} style={styles.main} />
          ) : next ? (
            <Button
              size="lg"
              variant={canChooseRider ? "outline" : "accent"}
              label={next.label}
              loading={busy}
              onPress={() => void go([order])}
              style={styles.main}
            />
          ) : null}
        </BottomBar>
      ) : null}

      {readyIn}
      <HandOverSheet order={order} open={sheet === "code"} onClose={() => setSheet(null)} />
      <OrderHistorySheet order={order} open={sheet === "history"} onClose={() => setSheet(null)} />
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
  head: { gap: 12, paddingTop: 8 },
  person: { flexDirection: "row", alignItems: "center", gap: 10 },
  who: { flex: 1, minWidth: 0, gap: 2 },
  last: { marginTop: 26 },
  photo: { width: "100%", aspectRatio: 4 / 3, borderRadius: radius.lg },
  main: { flex: 1, paddingHorizontal: 12 },
});
