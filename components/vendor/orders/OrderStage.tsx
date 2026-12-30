import { Txt } from "@/components/ui";
import { ClothPanel } from "@/components/vendor/ClothPanel";
import { cloth, type ClothName } from "@/constants/theme";
import type { VendorOrder } from "@/types/vendorOrder";
import { clockTime } from "@/utils/liveTracking";
import { shortDayTime } from "@/utils/shortDate";
import {
  cancelReasonLabel,
  deliveryText,
  isCollect,
  isVendorOrderOverdue,
  isWaitingToGoAgain,
  vendorOrderIsOpen,
  vendorOrderStatusLabel,
  vendorOrderSteps,
  waitLabel,
} from "@/utils/vendorOrderFulfillment";
import React from "react";
import { StyleSheet, View } from "react-native";

type Stage = { tone: ClothName; title: string; body: string | null };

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
      return { tone: "maize", title: "New order", body: `${who} is waiting for you to accept it. ${goes}` };
    case "confirmed":
      return { tone: "sky", title: by ? `Pack it by ${by}` : "Time to pack", body: goes };
    case "processing":
      return { tone: "sky", title: by ? `Pack it by ${by}` : "Packing now", body: goes };
    case "ready":
      if (collecting) return { tone: "leaf", title: "Ready to collect", body: `${goes} Give it over when they show you their code.` };
      if (order.odosCollects) return { tone: "leaf", title: "Packed and ready", body: "The ODOS rider comes for it. Keep it within reach." };
      return { tone: "leaf", title: "Packed and ready", body: `Now get it to ${who}. ${goes}` };
    case "out_for_delivery":
      if (isWaitingToGoAgain(order)) {
        return {
          tone: "maize",
          title: "Waiting to go again",
          body: order.odosCollects ? "Contact ODOS support if you don’t hear about a new time." : "Agree a new time with the customer, then send it out.",
        };
      }
      return {
        tone: "indigo",
        title: "On its way",
        body: order.needsCustomerCode ? "At the door, ask for the customer’s 4-digit code. It ends the order." : "The customer confirms it in their own app when it arrives.",
      };
    case "delivered":
      return {
        tone: "leaf",
        title: vendorOrderStatusLabel(order),
        body: order.isSettled ? "The money is in your earnings." : "The money goes into your earnings soon.",
      };
    default:
      return { tone: "night", title: "Cancelled", body: cancelReasonLabel(order.cancellationReasonCode) };
  }
}

/** The top of an order's page. */
export function OrderStage({ order }: { order: VendorOrder }) {
  const { tone, title, body } = stageOf(order);
  const { ink } = cloth[tone];
  const steps = vendorOrderSteps(order);
  const now = steps.indexOf(order.status);
  const open = vendorOrderIsOpen(order.status);
  return (
    <ClothPanel tone={tone} title={title} body={body} eyebrow={isVendorOrderOverdue(order) ? waitLabel(order) : `Placed ${shortDayTime(order.placedAt)}`}>
      {open && now >= 0 ? (
        <View accessible accessibilityRole="progressbar" accessibilityLabel={`Step ${now + 1} of ${steps.length}, ${vendorOrderStatusLabel(order)}`} style={styles.steps}>
          {steps.map((step, index) => (
            <View key={step} style={[styles.step, { backgroundColor: ink, opacity: index <= now ? 1 : 0.18 }]} />
          ))}
        </View>
      ) : null}
      {order.packageCount > 1 ? (
        <Txt variant="small" style={{ color: ink }}>
          This is your part of an order from {order.packageCount} shops.
        </Txt>
      ) : null}
    </ClothPanel>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: "row", gap: 5, marginTop: 12, marginBottom: 4 },
  step: { flex: 1, height: 6, borderRadius: 3 },
});
