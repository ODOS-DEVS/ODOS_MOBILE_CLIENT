import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/services/apiClient";
import { startBookingCheckout } from "@/services/serviceMarketplaceService";
import { readReturnParams } from "@/utils/paymentReturn";
import { rememberPendingPayment } from "@/utils/pendingPayment";
import { problemText } from "@/utils/problemText";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";

/** Opens the payment page for a booking, then the page that checks how it went. */
export function usePayBooking() {
  const { accessToken } = useAuth();
  const [isPaying, setIsPaying] = useState(false);

  /** Resolves to why no payment page opened, or null when one did. */
  const pay = useCallback(
    async (bookingId: string): Promise<string | null> => {
      if (!accessToken) return "Log in again to pay for this booking.";
      setIsPaying(true);
      try {
        const back = Linking.createURL("/payments/return");
        const { url, reference } = await startBookingCheckout(accessToken, bookingId, back);
        if (!url) return "We couldn’t open the payment page. Try again in a moment.";
        if (reference) rememberPendingPayment(reference, "booking", bookingId);
        const result = await WebBrowser.openAuthSessionAsync(url, back).catch(() => null);
        router.replace({
          pathname: "/payments/return",
          params: {
            kind: "booking",
            bookingId,
            ...(reference ? { reference } : {}),
            ...(result?.type === "success" ? readReturnParams(result.url) : {}),
          },
        });
        return null;
      } catch (error) {
        const why = problemText(error, "We couldn’t start that payment. Check your connection and try again.");
        return error instanceof ApiError && error.status === 503
          ? `${why} Your booking is safe and still waiting for payment. Nothing has been charged.`
          : why;
      } finally {
        setIsPaying(false);
      }
    },
    [accessToken],
  );
  return { pay, isPaying };
}
