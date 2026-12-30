import { BookingPaymentResult } from "@/components/payment/BookingPaymentResult";
import { OrderPaymentResult } from "@/components/payment/OrderPaymentResult";
import { openHome, openOrders } from "@/components/payment/OrderPlaced";
import { ResultView } from "@/components/payment/ResultView";
import { TopUpResult } from "@/components/payment/TopUpResult";
import { Button } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { openSignInFromApp } from "@/utils/authNavigation";
import { usePendingPayment } from "@/utils/pendingPayment";
import type { PendingPaymentKind } from "@/utils/pendingPaymentRecord";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";

type Params = {
  reference?: string;
  trxref?: string;
  kind?: string;
  booking?: string;
  bookingId?: string;
};

const isKind = (kind?: string): kind is PendingPaymentKind => kind === "order" || kind === "topup" || kind === "booking";

/**
 * Where every payment page sends people back to. The address may say little or
 * nothing about what was paid for; what this phone noted before leaving fills the gaps.
 */
export function PaymentReturn({ kind: assumed }: { kind?: PendingPaymentKind }) {
  const router = useRouter();
  const params = useLocalSearchParams<Params>();
  const { accessToken, isHydrating } = useAuth();
  // Read once: a settled payment is forgotten while its answer is still on screen.
  const pending = usePendingPayment();
  const [held] = useState(pending);

  const fromAddress = params.reference || params.trxref;
  const reference = fromAddress ?? (!assumed || held?.kind === assumed ? held?.reference : undefined);
  const known = held && held.reference === reference ? held : null;
  const kind = assumed ?? (isKind(params.kind) ? params.kind : (known?.kind ?? "order"));

  if (isHydrating) {
    return <ResultView tone="waiting" title="Checking your payment…" message="One moment." actions={null} />;
  }
  if (!reference) {
    const booking = kind === "booking";
    return (
      <ResultView
        tone="warning"
        title="No payment to confirm"
        message={`We couldn’t find a payment reference. If you were charged, check your ${booking ? "bookings" : "orders"}.`}
        actions={
          <>
            {booking ? (
              <Button full size="lg" variant="accent" label="View your bookings" onPress={() => router.replace("/(root)/screens/services/bookings")} />
            ) : (
              <Button full size="lg" variant="accent" label="View your orders" onPress={openOrders} />
            )}
            <Button full size="lg" variant="outline" label="Keep shopping" onPress={openHome} />
          </>
        }
      />
    );
  }
  if (!accessToken) {
    return (
      <ResultView
        tone="warning"
        title="Log in to see your payment"
        message="Your payment is safe. Log in with the account you paid from and we'll check it."
        actions={<Button full size="lg" variant="accent" label="Log in" onPress={() => openSignInFromApp(router)} />}
      />
    );
  }
  if (kind === "topup") return <TopUpResult key={reference} reference={reference} token={accessToken} />;
  if (kind === "booking") {
    return (
      <BookingPaymentResult
        key={reference}
        reference={reference}
        token={accessToken}
        bookingId={params.bookingId ?? params.booking ?? known?.targetId}
      />
    );
  }
  return <OrderPaymentResult key={reference} reference={reference} token={accessToken} />;
}
