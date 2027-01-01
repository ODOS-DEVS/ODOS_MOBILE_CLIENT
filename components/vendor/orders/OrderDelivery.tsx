import { Button, confirm, haptic, Notice, Txt } from "@/components/ui";
import { HandoverCode, LiveDelivery, RiderRow } from "@/components/tracking";
import { useVendorOrderTracking } from "@/hooks/useDeliveryTracking";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import type { VendorOrder, VendorOrderDelivery } from "@/types/vendorOrder";
import { attemptsLeftNote, deliveryIsActive, deliveryStep, riderIsComingToShop } from "@/utils/deliveryStatus";
import { riderIsReturning } from "@/utils/liveTracking";
import { shortDayTime } from "@/utils/shortDate";
import React, { useState } from "react";
import { View } from "react-native";
import { Line, Panel } from "./Panel";
import { ChangeRiderSheet } from "./RiderSheets";

type Props = { order: VendorOrder; delivery: VendorOrderDelivery };

/** The rider carrying this package: coming to the shop, taking it to the customer, or bringing it back. */
export function LiveRider({ order, delivery, onStep }: Props & { onStep: () => void }) {
  const tracking = useVendorOrderTracking(order.id, { enabled: true, onStep });
  const [changing, setChanging] = useState(false);
  const status = tracking.track?.status ?? delivery.status;
  const tries = attemptsLeftNote(delivery.pickupAttemptsLeft);

  return (
    <View>
      <LiveDelivery
        audience="seller"
        status={delivery.status}
        tracking={tracking}
        storeName=""
        rider={{ name: delivery.riderName, phone: delivery.riderPhone, vehicleType: delivery.vehicleType }}
        code={(step) => {
          const here = step === "arrived_at_pickup" || step === "pickup_verification";
          if (!riderIsComingToShop(step)) return null;
          // A locked code isn't sent, so there are no digits to put the warning under.
          if (!delivery.pickupCode) return tries ? <Notice tone="warning" title="The pickup code is locked" message={tries} /> : null;
          return (
            <HandoverCode
              label="Pickup code"
              code={delivery.pickupCode}
              instruction="Give this code to the rider when you hand over the package."
              now={here}
            >
              {tries ? (
                <Txt variant="small" weight="medium" color="warning" accessibilityLiveRegion="polite">
                  {tries}
                </Txt>
              ) : null}
            </HandoverCode>
          );
        }}
      >
        {riderIsReturning(status) ? <ConfirmReturn order={order} /> : null}
        {riderIsComingToShop(status) && !order.odosCollects ? (
          <Button full variant="outline" icon="refresh-cw" label="Ask for another rider" onPress={() => setChanging(true)} />
        ) : null}
      </LiveDelivery>
      <ChangeRiderSheet order={order} open={changing} onClose={() => setChanging(false)} />
    </View>
  );
}

/** A delivery with nobody to follow: still being offered, or finished. */
export function RiderPanel({ order, delivery }: Props) {
  const active = deliveryIsActive(delivery.status);
  // On a shared trip the shop can't pick a rider or send its part alone, but it can start the search again.
  const askAgain = delivery.canAskAgain && order.odosCollects && order.status === "ready";
  const pickedUp = shortDayTime(delivery.pickedUpAt);
  const delivered = shortDayTime(delivery.deliveredAt);
  return (
    <Panel title={delivery.fleet === "vendor" ? "Your rider" : "ODOS rider"}>
      <Txt weight="medium" accessibilityLiveRegion="polite">
        {delivery.canAskAgain ? "No rider found" : deliveryStep(delivery.status, "seller")}
      </Txt>
      {delivery.riderName ? (
        <RiderRow name={delivery.riderName} vehicleType={delivery.vehicleType} phone={delivery.riderPhone} />
      ) : active ? (
        <Txt variant="label" weight="regular" color="muted">
          {delivery.canAskAgain
            ? `We asked the riders near your shop and none took it. ${order.odosCollects ? "Ask again" : "Choose a rider to ask again, or send it out yourself"}.`
            : "No rider has taken it yet. We’ll show who’s coming as soon as one does."}
        </Txt>
      ) : null}
      {delivery.status === "cancelled" && order.status === "ready" ? (
        <Txt variant="label" weight="regular" color="muted">
          The order is still yours to deliver. Give it to another rider, or send it out yourself.
        </Txt>
      ) : null}
      {pickedUp ? <Line label="Picked up" value={pickedUp} /> : null}
      {delivered ? <Line label="Delivered" value={delivered} /> : null}
      {delivery.status === "delivery_failed" ? <ConfirmReturn order={order} /> : null}
      {askAgain ? <AskAgain order={order} /> : null}
    </Panel>
  );
}

function AskAgain({ order }: { order: VendorOrder }) {
  const actions = useVendorOrderActions();
  const [asking, setAsking] = useState(false);
  const ask = async () => {
    setAsking(true);
    await actions.requestRider(order);
    setAsking(false);
  };
  return <Button full variant="accent" icon="bike" label="Ask for a rider again" loading={asking} onPress={() => void ask()} />;
}

/** A return ends when the shop says it has the package, never on the rider's word. */
function ConfirmReturn({ order }: { order: VendorOrder }) {
  const actions = useVendorOrderActions();
  const [saving, setSaving] = useState(false);
  const ask = async () => {
    const back = await confirm({
      title: "Do you have the package?",
      message: `Only confirm once order ${order.orderNumber} is in your hands. This ends the rider’s delivery.`,
      confirmLabel: "It’s back",
      cancelLabel: "Not yet",
    });
    if (!back) return;
    haptic.press();
    setSaving(true);
    await actions.confirmReturn(order);
    setSaving(false);
  };
  return <Button full size="lg" variant="accent" icon="package-check" label="Confirm the package is back" loading={saving} onPress={() => void ask()} />;
}
