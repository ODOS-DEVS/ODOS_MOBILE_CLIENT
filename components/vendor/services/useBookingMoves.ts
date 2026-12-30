import { confirm, haptic } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { transitionBooking } from "@/services/serviceMarketplaceService";
import type { Booking, BookingStatus } from "@/types/service";
import { isAlreadyCancelled } from "@/utils/bookingTerms";
import { problemText } from "@/utils/problemText";
import { useCallback, useState } from "react";

const DONE: Partial<Record<BookingStatus, string>> = {
  confirmed: "Accepted. The customer has been told.",
  pending_payment: "Accepted. The customer has been asked to pay.",
  declined: "Declined. The customer has been told.",
  in_progress: "Work started.",
  completed: "Marked complete. The customer has been asked to confirm.",
  cancelled: "Booking cancelled. The customer has been told.",
};

/** Moves a booking on for its provider, and says what happened. */
export function useBookingMoves(onMoved: (booking: Booking) => void, onStale: () => void) {
  const { accessToken } = useVendorSession();
  const { showSuccessToast, showErrorToast, showToast } = useToast();
  const [busy, setBusy] = useState<{ id: string; to: BookingStatus } | null>(null);

  const move = useCallback(
    async (booking: Booking, to: BookingStatus, note?: string) => {
      if (!accessToken) return false;
      if (to === "completed") {
        const agreed = await confirm({
          title: "Is the work finished?",
          message:
            booking.amountPaid > 0
              ? "The customer is asked to confirm. You’re paid when they do, or by itself after 48 hours."
              : "The customer is told the work is done.",
          confirmLabel: "Mark complete",
        });
        if (!agreed) return false;
      }
      setBusy({ id: booking.id, to });
      try {
        onMoved(await transitionBooking(accessToken, booking.id, to, note?.trim() || null));
        haptic.success();
        showSuccessToast(DONE[to] ?? "Booking updated.");
        return true;
      } catch (error) {
        haptic.error();
        if (isAlreadyCancelled(error)) showToast("This booking was already cancelled.", "info");
        else showErrorToast(problemText(error, "We couldn’t update that booking. Check your connection and try again."));
        onStale();
        return false;
      } finally {
        setBusy(null);
      }
    },
    [accessToken, onMoved, onStale, showErrorToast, showSuccessToast, showToast],
  );
  return { move, busy };
}
