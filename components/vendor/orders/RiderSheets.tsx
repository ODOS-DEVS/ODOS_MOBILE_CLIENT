import { Button, ErrorState, Notice, RowSkeleton, Sheet, Txt } from "@/components/ui";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import { getRiderOptions } from "@/services/vendorOrdersService";
import type { RiderOption, RiderOptions, VendorOrder } from "@/types/vendorOrder";
import { vehicleLabel } from "@/utils/deliveryStatus";
import { changeRiderReasons, riderAvailability } from "@/utils/vendorDelivery";
import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Choice, ChoiceGroup } from "./Choice";

/** Any ODOS rider: the nearest are asked first. */
const ANYONE = "anyone";
/** Riders move, so the list is asked for again while it is open. */
const REFRESH_MS = 20_000;

const firstName = (name: string) => name.split(" ")[0];

function riderFacts(rider: RiderOption) {
  return [
    vehicleLabel(rider.vehicleType),
    rider.rating === null ? null : `rated ${rider.rating.toFixed(1)}`,
    rider.totalDeliveries > 0 ? `${rider.totalDeliveries} ${rider.totalDeliveries === 1 ? "delivery" : "deliveries"}` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

/** Who carries this order: one of the shop's riders by name, or an ODOS rider near the shop. */
export function ChooseRiderSheet({ order, open, onClose }: { order: VendorOrder; open: boolean; onClose: () => void }) {
  const { accessToken } = useVendorSession();
  const actions = useVendorOrderActions();
  const [riders, setRiders] = useState<RiderOptions | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setRiders(await getRiderOptions(accessToken, order.id));
      setError(null);
    } catch (problem) {
      setError(problem);
    }
  }, [accessToken, order.id]);

  useEffect(() => {
    if (!open) return;
    const first = setTimeout(() => void load(), 0);
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load, open]);

  const close = () => {
    if (sending) return;
    setPicked(null);
    onClose();
  };

  const own = riders?.own.find((rider) => rider.courierId === picked) ?? null;
  const odos = riders?.odos.find((rider) => rider.courierId === picked) ?? null;
  const chosen = own ?? odos;
  // Someone chosen can go offline or take another order while the sheet is open.
  const ready = picked === ANYONE || Boolean(chosen && chosen.state !== "busy");
  const asking = order.delivery?.status === "offered" && order.delivery.fleet === "odos";

  const send = async () => {
    setSending(true);
    const done = chosen ? await actions.giveToRider(order, chosen, Boolean(own)) : await actions.requestRider(order);
    setSending(false);
    if (done) {
      setPicked(null);
      onClose();
    } else {
      void load();
    }
  };

  const rows = (list: RiderOption[], first: boolean) =>
    list.map((rider, index) => (
      <Choice
        key={rider.courierId}
        first={first && index === 0}
        label={rider.name}
        detail={riderFacts(rider)}
        side={riderAvailability(rider)}
        disabled={rider.state === "busy"}
        picked={picked === rider.courierId}
        onPick={() => setPicked(rider.courierId)}
      />
    ));

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Choose a rider"
      description={`For order ${order.orderNumber}`}
      footer={
        riders?.canChoose ? (
          <Button
            full
            size="lg"
            variant="accent"
            label={own ? `Give it to ${firstName(own.name)}` : odos ? `Ask ${firstName(odos.name)}` : "Ask for a rider"}
            disabled={!ready}
            loading={sending}
            onPress={() => void send()}
          />
        ) : undefined
      }
    >
      {!riders ? (
        error ? (
          <ErrorState compact error={error} title="We couldn’t load the riders" onRetry={() => void load()} />
        ) : (
          <View accessibilityLabel="Loading riders">
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </View>
        )
      ) : !riders.canChoose ? (
        <Notice message="A rider already has this order, or it isn’t packed yet." />
      ) : (
        <>
          {riders.own.length > 0 ? <ChoiceGroup title="Your riders">{rows(riders.own, true)}</ChoiceGroup> : null}
          <ChoiceGroup title="ODOS riders near your shop" hint="The delivery fee goes to them.">
            {asking ? null : (
              <Choice
                first
                label="Whoever can come soonest"
                detail="We ask the nearest riders first, then further out"
                picked={picked === ANYONE}
                onPick={() => setPicked(ANYONE)}
              />
            )}
            {rows(riders.odos, asking)}
            {asking && riders.odos.length === 0 ? (
              <Txt variant="label" weight="regular" color="muted" style={{ padding: 14 }}>
                None are close enough right now.
              </Txt>
            ) : null}
          </ChoiceGroup>
          {asking ? (
            <Txt variant="small" color="muted">
              ODOS riders are being asked already. Pick one to ask them first, or leave it and we’ll keep looking.
            </Txt>
          ) : null}
        </>
      )}
    </Sheet>
  );
}

/** The rider hasn't collected it, and the shop wants someone else. */
export function ChangeRiderSheet({ order, open, onClose }: { order: VendorOrder; open: boolean; onClose: () => void }) {
  const actions = useVendorOrderActions();
  const [reason, setReason] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!reason) return;
    setSending(true);
    const done = await actions.changeRider(order, reason);
    setSending(false);
    if (!done) return;
    setReason(null);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={() => (sending ? undefined : onClose())}
      title="Ask for another rider?"
      footer={
        <>
          <Button full label="Find another rider" loading={sending} disabled={!reason} onPress={() => void send()} />
          <Button full label="Keep this rider" variant="outline" disabled={sending} onPress={onClose} />
        </>
      }
    >
      <Txt>
        {order.delivery?.riderName ?? "The rider"} will be told this order is no longer theirs, and we’ll look for someone else.
      </Txt>
      <ChoiceGroup title="Why?">
        {changeRiderReasons(order.delivery?.fleet).map((text, index) => (
          <Choice key={text} first={index === 0} label={text} picked={reason === text} onPick={() => setReason(text)} />
        ))}
      </ChoiceGroup>
    </Sheet>
  );
}
