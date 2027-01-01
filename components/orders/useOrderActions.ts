import { confirm, haptic } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import type { useOrder } from "@/hooks/useOrders";
import type { Order } from "@/types/order";
import type { PackageView } from "@/utils/orderView";
import { problemText } from "@/utils/problemText";
import { router } from "expo-router";
import { useState } from "react";

type Controls = Omit<ReturnType<typeof useOrder>, "order">;

const NO_LUCK = "Check your connection and try again.";

/** Everything the shopper can do to one order: what is asked first, what is said after, and what is busy now. */
export function useOrderActions(order: Order, controls: Controls, { onGone }: { onGone: () => void }) {
  const { addItemsToCart } = useCart();
  const { showSuccessToast, showErrorToast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  /** `run` answers with what to say once it worked. Answers whether it did, so a sheet stays open when it didn't. */
  const attempt = async (what: string, run: () => Promise<string | null>, failed: string) => {
    setBusy(what);
    try {
      const done = await run();
      haptic.success();
      if (done) showSuccessToast(done);
      return true;
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, failed));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const buyable = order.items.filter((item) => item.product_available !== false);

  return {
    busy,
    canBuyAgain: buyable.length > 0,

    /** One package, or without one everything still to come. */
    receive: async (pkg?: PackageView) => {
      const sure = await confirm({
        title: pkg ? `Do you have your things from ${pkg.storeName}?` : "Do you have your whole order?",
        message: "Only say yes once it's in your hands. The shop is paid after this.",
        confirmLabel: "Yes, I have it",
        cancelLabel: "Not yet",
      });
      if (!sure) return;
      await attempt(
        pkg?.id ?? "receive",
        async () => {
          await controls.confirmDelivery(pkg?.id);
          return pkg ? `Marked as received from ${pkg.storeName}` : null;
        },
        `We couldn't confirm that. ${NO_LUCK}`,
      );
    },

    report: (report: Parameters<Controls["reportProblem"]>[0]) =>
      attempt("problem", async () => (await controls.reportProblem(report), "Thanks. We've told the shop."), `We couldn't report that. ${NO_LUCK}`),

    reschedule: (request: Parameters<Controls["reschedule"]>[0]) =>
      attempt("reschedule", async () => (await controls.reschedule(request), "We've asked for another time"), `We couldn't ask for that. ${NO_LUCK}`),

    rate: (rating: number) =>
      attempt("rate", async () => (await controls.rateDelivery(rating), "Thanks for telling us"), "We couldn't save your rating. Try again."),

    renewCode: (packageId: string) => attempt("code", async () => (await controls.getNewCode(packageId), null), `We couldn't get a new code. ${NO_LUCK}`),

    receiver: (name: string | null) =>
      attempt("receiver", async () => (await controls.setReceiver(name), name ? `${name} will receive it` : "You'll receive it yourself"), `We couldn't save that. ${NO_LUCK}`),

    /** The server refuses a place farther than the delivery that was paid for, and says why. */
    moveTo: (place: Parameters<Controls["setLocation"]>[0]) =>
      attempt("place", async () => (await controls.setLocation(place), "Location saved. Your rider gets directions to it."), `We couldn't save your location. ${NO_LUCK}`),

    cancel: (reasonCode: string, note: string | null) =>
      attempt(
        "cancel",
        async () => {
          const answer = await controls.cancelOrder(reasonCode, note);
          if (answer.cancellation_status === "requested") return "We've asked the seller. We'll let you know their answer.";
          return answer.refund_status && answer.refund_status !== "not_applicable" ? "Order cancelled. Your refund has been started." : "Order cancelled";
        },
        `We couldn't cancel this order. ${NO_LUCK}`,
      ),

    remove: async () => {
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
          await controls.removeOrder();
          onGone();
          return null;
        },
        `We couldn't remove this order. ${NO_LUCK}`,
      );
    },

    buyAgain: () =>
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
          router.push("/(root)/(tabs)/cart");
          return buyable.length < order.items.length ? "Added what's still available to your cart" : "Added to cart";
        },
        "We couldn't add these to your cart. Try again.",
      ),
  };
}
