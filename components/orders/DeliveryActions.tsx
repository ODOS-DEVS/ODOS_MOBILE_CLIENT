import { Button, confirm, haptic, Notice } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import type { useOrder } from "@/hooks/useOrders";
import type { Order } from "@/types/order";
import { riderCanBeFollowed } from "@/utils/liveTracking";
import { orderView, packageIsBack, packageMayArrive, packageMayBeRescheduled } from "@/utils/orderView";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import DeliveryProblemSheet from "./DeliveryProblemSheet";
import { DeliveryRating } from "./DeliveryRating";
import RescheduleRequestSheet from "./RescheduleRequestSheet";

type Actions = Pick<ReturnType<typeof useOrder>, "confirmDelivery" | "reportProblem" | "reschedule" | "rateDelivery">;

/**
 * What the shopper can do about this delivery right now. Confirming is offered once something has
 * left a shop and could still arrive; rating once something has.
 */
export function DeliveryActions({ order, confirmDelivery, reportProblem, reschedule, rateDelivery }: { order: Order } & Actions) {
  const { showSuccessToast, showErrorToast } = useToast();
  const [sheet, setSheet] = useState<"problem" | "reschedule" | null>(null);
  const [busy, setBusy] = useState<"confirm" | "problem" | "reschedule" | "rate" | null>(null);
  const { packages, status } = orderView(order);

  const mayArrive = packages.filter(packageMayArrive);
  const onTheRoad = packages.some((p) => p.status === "out_for_delivery" && !packageIsBack(p));
  const mayReport = onTheRoad || status === "delayed";
  const movable = packages.filter(packageMayBeRescheduled);
  const waiting = packages.find((p) => p.rescheduleRequestedAt && !p.deliveredAt && p.status !== "cancelled");
  // The API takes a rating once the whole order has arrived, not a package at a time.
  const arrived = order.status === "delivered";
  // The rider's code completes the delivery by itself, so the button steps back while one is coming.
  const ridden = packages.some((p) => riderCanBeFollowed(p.delivery?.status, "shopper"));

  const run = async (what: NonNullable<typeof busy>, action: () => Promise<unknown>, done: string, failed: string) => {
    setBusy(what);
    try {
      await action();
      haptic.success();
      setSheet(null);
      showSuccessToast(done);
    } catch (error) {
      haptic.error();
      // A toast would sit behind the sheet.
      setSheet(null);
      showErrorToast(problemText(error, failed));
    } finally {
      setBusy(null);
    }
  };

  const receiveAll = async () => {
    const sure = await confirm({
      title: packages.length > 1 ? "Have you received every package?" : "Have you received your order?",
      message: "Only confirm once it's in your hands. The shop is paid after this.",
      confirmLabel: "I've received it",
      cancelLabel: "Not yet",
    });
    if (sure) {
      await run("confirm", () => confirmDelivery(), "Thanks. Marked as delivered.", "We couldn't confirm that. Check your connection and try again.");
    }
  };

  if (!mayArrive.length && !mayReport && !waiting && !arrived) return null;

  return (
    <View style={styles.wrap}>
      {waiting ? (
        <Notice
          title="Reschedule requested"
          message={`${waiting.rescheduleNote ? `You asked for: ${waiting.rescheduleNote.replace(/\.$/, "")}. ` : ""}The shop will be in touch.`}
        />
      ) : null}

      {mayArrive.length ? (
        <View style={styles.main}>
          <Button
            full
            size="lg"
            variant={ridden ? "outline" : "accent"}
            icon="package-check"
            label={packages.length > 1 ? "I've received everything" : "I've received my order"}
            loading={busy === "confirm"}
            onPress={receiveAll}
          />
        </View>
      ) : null}

      {mayReport || movable.length ? (
        <View style={styles.pair}>
          {mayReport ? <Button variant="ghost" label="Report a problem" style={styles.half} onPress={() => setSheet("problem")} /> : null}
          {movable.length ? <Button variant="ghost" label="Reschedule" style={styles.half} onPress={() => setSheet("reschedule")} /> : null}
        </View>
      ) : null}

      {arrived ? (
        <DeliveryRating
          rating={order.delivery_rating}
          busy={busy === "rate"}
          onRate={(rating) =>
            void run("rate", () => rateDelivery(rating), "Thanks for the feedback", "We couldn't save your rating. Try again.")
          }
        />
      ) : null}

      <DeliveryProblemSheet
        open={sheet === "problem"}
        packages={packages.filter((p) => !p.deliveredAt && p.status !== "cancelled")}
        busy={busy === "problem"}
        onClose={() => setSheet(null)}
        onSubmit={(report) =>
          void run("problem", () => reportProblem(report), "Thanks. We've flagged this with the shop.", "We couldn't report that. Check your connection and try again.")
        }
      />
      <RescheduleRequestSheet
        open={sheet === "reschedule"}
        packages={movable}
        busy={busy === "reschedule"}
        onClose={() => setSheet(null)}
        onSubmit={(request) =>
          void run("reschedule", () => reschedule(request), "We've asked for another delivery time", "We couldn't ask for that. Check your connection and try again.")
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  main: { gap: 8 },
  pair: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  half: { flexGrow: 1, flexBasis: 130 },
});
