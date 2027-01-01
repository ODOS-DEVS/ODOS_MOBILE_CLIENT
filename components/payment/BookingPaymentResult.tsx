import { ResultView } from "@/components/payment/ResultView";
import { usePaymentCheck } from "@/components/payment/usePaymentCheck";
import { Button } from "@/components/ui";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { apiJson } from "@/services/apiClient";
import { paymentOutcome } from "@/utils/paymentOutcome";
import { forgetPendingPayment } from "@/utils/pendingPayment";
import { problemText } from "@/utils/problemText";
import { clearSellerAnswers } from "@/utils/sellerAnswers";
import { router } from "expo-router";
import React, { useCallback, useEffect } from "react";

type BookingPayment = { payment_status: string; booking_id: string; paid: boolean };

export const checkBookingPayment = (accessToken: string, reference: string) =>
  apiJson<BookingPayment>(`/bookings/payments/${encodeURIComponent(reference)}/verify`, { method: "POST", accessToken });

const outcomeOf = (answer: BookingPayment) => paymentOutcome(answer.payment_status);

const openBooking = (bookingId?: string) => {
  // The booking was last seen unpaid, and would be shown that way again.
  clearSellerAnswers();
  if (bookingId) router.replace({ pathname: "/(root)/screens/services/booking/[bookingId]", params: { bookingId } });
  else router.replace("/(root)/(tabs)/profile");
};

/** What became of a service booking's payment, which ODOS holds until the work is done. */
export function BookingPaymentResult({ reference, token, bookingId }: { reference: string; token: string; bookingId?: string }) {
  const check = useCallback(() => checkBookingPayment(token, reference), [reference, token]);
  const { answer, outcome, error, isChecking, again } = usePaymentCheck(check, outcomeOf);
  useBlockBackNavigation(!outcome && !error);

  useEffect(() => {
    if (outcome && outcome !== "waiting") forgetPendingPayment(reference);
  }, [outcome, reference]);

  if (answer) return <BookingPaymentView answer={answer} isChecking={isChecking} onCheck={again} />;
  return error ? (
    <ResultView
      tone="warning"
      title="We couldn't confirm your payment"
      message={`${problemText(error, "Check your connection and try again.")} If you were charged, it will show on your booking.`}
      actions={
        <>
          <Button full size="lg" variant="accent" label="Check again" loading={isChecking} onPress={() => void again()} />
          <Button full size="lg" variant="outline" label="Go to your booking" onPress={() => openBooking(bookingId)} />
        </>
      }
    />
  ) : (
    <ResultView
      tone="waiting"
      title="Confirming your payment…"
      message="This only takes a moment. Please keep the app open."
      actions={<Button full size="lg" variant="outline" label="Go to your booking" onPress={() => openBooking(bookingId)} />}
    />
  );
}

export function BookingPaymentView({ answer, isChecking, onCheck }: { answer: BookingPayment; isChecking: boolean; onCheck: () => Promise<void> }) {
  const outcome = outcomeOf(answer);
  const go = (primary: boolean) => (
    <Button full size="lg" variant={primary ? "accent" : "outline"} label="Go to your booking" onPress={() => openBooking(answer.booking_id)} />
  );
  if (outcome === "paid") {
    return (
      <ResultView
        tone="good"
        title="Payment received"
        message="ODOS is holding the payment until you confirm the work is done."
        actions={go(true)}
      />
    );
  }
  if (outcome === "waiting") {
    return (
      <ResultView
        tone="waiting"
        title="Waiting for your payment"
        message="Approve the prompt on your phone to finish paying. This page updates itself the moment it comes through."
        actions={
          <>
            <Button full size="lg" variant="accent" label="Check now" loading={isChecking} onPress={() => void onCheck()} />
            {go(false)}
          </>
        }
      />
    );
  }
  return (
    <ResultView
      tone="warning"
      title="That payment didn't go through"
      message="Nothing has been charged. You can try paying again from the booking."
      actions={go(true)}
    />
  );
}
