import { Txt } from "@/components/ui";
import { StateCard, StepBar } from "@/components/vendor/SellerSection";
import type { VendorOrder } from "@/types/vendorOrder";
import { clockTime } from "@/utils/liveTracking";
import { shortDayTime } from "@/utils/shortDate";
import {
  cancelReasonLabel,
  deliveryText,
  isCollect,
  isOnTheShelf,
  isVendorOrderOverdue,
  isWaitingToGoAgain,
  vendorOrderIsOpen,
  vendorOrderStatusLabel,
  vendorOrderSteps,
  waitLabel,
} from "@/utils/vendorOrderFulfillment";
import React from "react";

type Stage = { title: string; body: string | null };

/** Where the order stands, and what that asks of the shop. */
function stageOf(order: VendorOrder): Stage {
  const who = order.customerName ?? "The customer";
  const collecting = isCollect(order);
  const by = clockTime(order.readyBy);
  const goes = collecting
    ? `${order.receiverName ?? who} comes to your shop for it.`
    : order.odosCollects
      ? "One ODOS rider brings everything on this order in one visit. Pack your part and keep it ready. You don’t send anything."
      : `${deliveryText(order)}.`;
  switch (order.status) {
    case "pending":
      return { title: "New order", body: `${who} is waiting for you to accept it. ${goes}` };
    case "confirmed":
      return { title: by ? `Pack it by ${by}` : "Time to pack", body: goes };
    case "processing":
      return { title: by ? `Pack it by ${by}` : "Packing now", body: goes };
    case "ready":
      if (collecting) return { title: "Ready to collect", body: `${goes} Give it over when they show you their code.` };
      if (order.odosCollects && order.delivery?.canAskAgain) {
        return { title: "Packed, but no rider yet", body: "Ask for a rider again. The other shops on this order are waiting too." };
      }
      if (order.odosCollects) return { title: "Packed and ready", body: "The ODOS rider comes for it. Keep it within reach." };
      return { title: "Packed and ready", body: `Now get it to ${who}. ${goes}` };
    case "out_for_delivery":
      if (isWaitingToGoAgain(order)) {
        return {
          title: "Waiting to go again",
          body: order.odosCollects ? "Contact ODOS support if you don’t hear about a new time." : "Agree a new time with the customer, then send it out.",
        };
      }
      if (isOnTheShelf(order)) {
        return { title: "Going out again", body: "We’re asking riders near your shop. Keep it within reach." };
      }
      return {
        title: "On its way",
        body: order.needsCustomerCode ? "At the door, ask for the customer’s 4-digit code. It ends the order." : "The customer confirms it in their own app when it arrives.",
      };
    case "delivered":
      return {
        title: vendorOrderStatusLabel(order),
        body: order.isSettled ? "The money is in your earnings." : "The money goes into your earnings soon.",
      };
    default:
      return { title: "Cancelled", body: cancelReasonLabel(order.cancellationReasonCode) };
  }
}

/** The top of an order's page. */
export function OrderStage({ order }: { order: VendorOrder }) {
  const { title, body } = stageOf(order);
  const steps = vendorOrderSteps(order);
  const now = steps.indexOf(order.status);
  const late = isVendorOrderOverdue(order);
  return (
    <StateCard note={late ? waitLabel(order) : `Placed ${shortDayTime(order.placedAt)}`} noteTone={late ? "danger" : "muted"} title={title} body={body}>
      {vendorOrderIsOpen(order.status) && now >= 0 ? (
        <StepBar done={now + 1} of={steps.length} label={`Step ${now + 1} of ${steps.length}, ${vendorOrderStatusLabel(order)}`} />
      ) : null}
      {order.packageCount > 1 ? (
        <Txt variant="small" color="muted">
          This is your part of an order from {order.packageCount} shops.
        </Txt>
      ) : null}
    </StateCard>
  );
}
