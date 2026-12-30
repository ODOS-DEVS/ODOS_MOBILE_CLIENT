import { haptic } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import * as api from "@/services/vendorOrdersService";
import { useVendorOrdersStore } from "@/stores/vendorOrdersStore";
import type { VendorCancelReason, VendorOrder } from "@/types/vendorOrder";
import { firstName } from "@/utils/vendorDelivery";
import { isCollect, nextStep, vendorOrderStatusLabel } from "@/utils/vendorOrderFulfillment";
import { acknowledgeVendorOrder, cancelVendorOrderReminders } from "@/utils/vendorOrderReminders";
import { useMemo } from "react";

export const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

/**
 * Everything a shop can do to an order. Each one says what happened, and answers whether it
 * worked, so a sheet knows if it may close.
 */
export function useVendorOrderActions() {
  const { accessToken: token } = useVendorSession();
  const { showToast } = useToast();
  const change = useVendorOrdersStore((state) => state.change);

  return useMemo(() => {
    async function run(order: VendorOrder, job: () => Promise<unknown>, done: string | null, failed: string) {
      try {
        await change(token, order.id, job);
        if (done) {
          haptic.success();
          showToast(done, "success");
        }
        return true;
      } catch (error) {
        haptic.error();
        showToast(messageOf(error, failed), "error");
        return false;
      }
    }

    return {
      async advance(order: VendorOrder, readyInMinutes?: number) {
        const next = nextStep(order);
        if (!next) return false;
        const moved = await run(
          order,
          () => api.setVendorOrderStatus(token, order.id, next.status, readyInMinutes),
          `Order ${order.orderNumber} is now ${vendorOrderStatusLabel({ ...order, status: next.status }).toLowerCase()}`,
          "We couldn't update this order.",
        );
        // Someone is on it, so the phone can stop reminding them.
        if (moved) void cancelVendorOrderReminders(order.id);
        return moved;
      },

      /** One request each: a refusal for one order must not hold back the others. */
      async advanceAll(orders: VendorOrder[], readyInMinutes?: number) {
        const results = await Promise.allSettled(
          orders.map((order) => {
            const next = nextStep(order);
            if (!next) return Promise.reject(new Error("This order has moved on."));
            return change(token, order.id, () => api.setVendorOrderStatus(token, order.id, next.status, readyInMinutes));
          }),
        );
        const stuck = orders.filter((_, index) => results[index].status === "rejected");
        const moved = orders.length - stuck.length;
        orders.forEach((order) => {
          if (!stuck.includes(order)) void cancelVendorOrderReminders(order.id);
        });
        if (stuck.length === 0) {
          haptic.success();
          showToast(`${moved} ${moved === 1 ? "order" : "orders"} updated`, "success");
        } else {
          haptic.error();
          const first = results.find((result) => result.status === "rejected") as PromiseRejectedResult;
          showToast(`${moved} updated, ${stuck.length} not. ${messageOf(first.reason, "Try those again.")}`, "error");
        }
        return stuck.map((order) => order.id);
      },

      /** Null when the code was right, or what to tell the seller, who is still holding the box. */
      async handOver(order: VendorOrder, code: string): Promise<string | null> {
        try {
          await change(token, order.id, () => api.handOverVendorOrder(token, order.id, code));
          haptic.success();
          showToast(`Order ${order.orderNumber} is ${isCollect(order) ? "collected" : "delivered"}`, "success");
          return null;
        } catch (error) {
          haptic.error();
          return messageOf(error, "We couldn't check that code. Try again.");
        }
      },

      sendAgain: (order: VendorOrder) =>
        run(
          order,
          () => api.setVendorOrderStatus(token, order.id, "out_for_delivery"),
          `Order ${order.orderNumber} is out for delivery again`,
          "We couldn't update this order.",
        ),

      async cancel(order: VendorOrder, reason: VendorCancelReason, note: string) {
        const cancelled = await run(
          order,
          () => api.cancelVendorOrder(token, order.id, reason, note),
          `Order ${order.orderNumber} withdrawn.${order.paidAt ? " We'll refund the customer." : ""}`,
          "We couldn't cancel this order.",
        );
        if (cancelled) void cancelVendorOrderReminders(order.id);
        return cancelled;
      },

      async decide(order: VendorOrder, approve: boolean, note: string) {
        const decided = await run(
          order,
          () => api.decideCancellation(token, order.id, approve, note),
          approve
            ? `Order ${order.orderNumber} cancelled. We'll refund the customer.`
            : `You've kept order ${order.orderNumber}. The customer has been told why.`,
          "We couldn't save that decision.",
        );
        if (decided && approve) void cancelVendorOrderReminders(order.id);
        return decided;
      },

      async acknowledge(order: VendorOrder) {
        const seen = await run(
          order,
          () => api.acknowledgeVendorOrderOnServer(token, order.id),
          "Reminders for this order are off",
          "We couldn't turn the reminders off.",
        );
        if (seen) await acknowledgeVendorOrder(order.id);
        return seen;
      },

      addPhoto: (order: VendorOrder, uri: string) =>
        run(
          order,
          () => api.uploadDispatchPhoto(token, order.id, uri),
          "Dispatch photo added",
          "We couldn't upload that photo.",
        ),

      notifyDeparture: (order: VendorOrder) =>
        run(
          order,
          () => api.notifyDeparture(token, order.id),
          "The customer has been told you're on the way",
          "We couldn't send that notification.",
        ),

      requestRider: (order: VendorOrder) =>
        run(
          order,
          () => api.requestOdosRider(token, order.id),
          "We're asking the ODOS riders nearest your shop",
          "We couldn't ask for a rider.",
        ),

      giveToRider: (order: VendorOrder, rider: { courierId: string; name: string }, own: boolean) =>
        run(
          order,
          () => api.chooseRider(token, order.id, rider.courierId),
          own
            ? `${rider.name} has this order`
            : `We're asking ${firstName(rider.name)}. If they can't take it, we'll ask other riders nearby.`,
          "We couldn't do that. Try again.",
        ),

      changeRider: (order: VendorOrder, reason: string) =>
        run(
          order,
          () => api.changeRider(token, order.id, reason),
          "We're looking for another rider",
          "We couldn't change the rider. Try again.",
        ),

      confirmReturn: (order: VendorOrder) =>
        run(
          order,
          () => api.confirmPackageReturn(token, order.id),
          `Order ${order.orderNumber} is back in your shop`,
          "We couldn't confirm the return.",
        ),
    };
  }, [change, showToast, token]);
}
