import { useBottomChrome } from "@/components/product/useBottomChrome";
import { BookingFacts, BookingHistory, BookingMoney, bookingWhen } from "@/components/services/BookingFacts";
import { bookingSteps } from "@/components/services/BookingProgress";
import { BookingReviewSheet } from "@/components/services/BookingReviewSheet";
import { DisputePanel, useDispute } from "@/components/services/DisputePanel";
import { DisputeSheet } from "@/components/services/DisputeSheet";
import { QuickActions, type QuickAction } from "@/components/services/QuickActions";
import { StatePanel } from "@/components/services/StatePanel";
import { SignInState } from "@/components/orders/SignInState";
import { Badge, BottomBar, Button, confirm, ErrorState, formatMoney, haptic, ListRow, Notice, RowGroup, RowSkeleton, ScreenHeader, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { usePayBooking } from "@/hooks/usePayBooking";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { confirmBookingWork, fetchBooking, fetchBookingHold, reviewBooking, transitionBooking } from "@/services/serviceMarketplaceService";
import { useResponsive } from "@/styles/responsive";
import type { Booking, BookingHold } from "@/types/service";
import { bookingPaymentLabel, cancellationRefundPreview, cancellationTermsText, cancelledPaymentNote, isAlreadyCancelled } from "@/utils/bookingTerms";
import { onDayAt } from "@/utils/orderDates";
import { forgetPendingPayment, readPendingPayment } from "@/utils/pendingPayment";
import { problemText } from "@/utils/problemText";
import { canCustomerCancel, keepDetail } from "@/utils/serviceBookings";
import { timeLeft } from "@/utils/timeLeft";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

/** Far enough along for money to be held, and so for a dispute. */
const HOLDING = ["confirmed", "in_progress", "completed", "disputed"];

export default function BookingScreen() {
  const { bookingId = "" } = useLocalSearchParams<{ bookingId: string }>();
  const { colors } = useTheme();
  const { user, isHydrating } = useAuth();
  const query = useSellerQuery(bookingId ? `booking:${bookingId}` : null, (token) => fetchBooking(token, bookingId));
  const booking = query.data?.id === bookingId ? query.data : undefined;

  // Notices about a job reach both sides with the same link. What the provider earns is sent to them alone.
  if (booking && booking.providerNetAmount !== null && !booking.isSelfBooking) {
    return <Redirect href={`/vendor/bookings/${booking.id}` as never} />;
  }
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Booking" subtitle={booking?.bookingNumber} />
      {!user && !isHydrating ? (
        <SignInState icon="calendar-check" title="Log in to see this booking" message="Bookings belong to the ODOS account that made them." />
      ) : booking ? (
        <BookingPage booking={booking} setBooking={(next) => query.setData(() => next)} refresh={query.refresh} refreshing={query.isRefreshing} />
      ) : query.error ? (
        <ErrorState error={query.error} title="We couldn’t load that booking" retrying={query.isRefreshing} onRetry={() => void query.refresh()} />
      ) : (
        <View accessibilityLabel="Loading booking" style={styles.loading}>
          <Skeleton height={150} round={radius.lg} />
          <RowSkeleton />
          <RowSkeleton />
        </View>
      )}
    </View>
  );
}

/** The state in a few words. What it means is under it. */
function headline(booking: Booking, releasable: boolean): string {
  switch (booking.status) {
    case "pending_provider":
      return "Waiting for the provider";
    case "pending_payment":
      return booking.isSelfBooking ? "Waiting for payment" : "Pay to keep your time";
    case "confirmed":
      return "Booked";
    case "in_progress":
      return "Work has started";
    case "completed":
      return releasable ? "Confirm the work is done" : "All done";
    case "cancelled":
      return "Cancelled";
    case "declined":
      return "Declined";
    case "expired":
      return "Expired";
    case "disputed":
      return "ODOS is looking into it";
  }
}

/** What happens next, said plainly. */
function nextStep(booking: Booking, hold: BookingHold | undefined): string {
  const provider = booking.providerName ?? "The provider";
  const free = booking.paymentTiming === "free";
  switch (booking.status) {
    case "pending_provider":
      return free ? `Waiting for ${provider} to accept.` : `Waiting for ${provider} to accept. You can pay once they do, and nothing is charged before then.`;
    case "pending_payment": {
      const left = timeLeft(booking.paymentDeadlineAt);
      return `${left ? `Pay within ${left}` : "Pay"} to keep your time. ODOS holds the money until you confirm the work is done.`;
    }
    case "confirmed":
      return free ? `${provider} is expecting you.` : "Paid. ODOS is holding your payment until the work is done.";
    case "in_progress":
      return `${provider} has started. You’ll be asked to confirm once they mark it complete.`;
    case "completed": {
      if (hold?.releasedAt) return `The work is done and ${provider} was paid on ${onDayAt(hold.releasedAt)}.`;
      if (!hold?.awaitingConfirmation) return "This booking is complete.";
      const left = timeLeft(hold.autoReleaseAt);
      return `${provider} says the work is done. Confirm to release the payment, or it releases by itself ${left ? `in ${left}` : "shortly"}.`;
    }
    case "cancelled": {
      const note = cancelledPaymentNote(booking.paymentStatus, "customer");
      if (note) return note.startsWith("Cancelled") ? note : `This booking was cancelled. ${note}`;
      return booking.amountPaid > 0 ? "This booking was cancelled. What you paid is refunded to your ODOS wallet." : "This booking was cancelled.";
    }
    case "declined":
      return `${provider} couldn’t take this one. You haven’t been charged.`;
    case "expired": {
      const late = booking.paymentDeadlineAt ? "It wasn’t paid for in time, so the slot was let go." : `${provider} didn’t answer in time.`;
      return booking.paymentStatus === "refunded" ? `${late} Your payment came in after that, and it’s back in your ODOS wallet.` : `${late} You haven’t been charged.`;
    }
    case "disputed":
      return "ODOS is reviewing this booking with you and the provider. The payment stays held until it’s settled.";
  }
}

function BookingPage({ booking, setBooking, refresh, refreshing }: { booking: Booking; setBooking: (next: Booking) => void; refresh: () => Promise<void>; refreshing: boolean }) {
  const { colors } = useTheme();
  const { accessToken } = useAuth();
  const { showSuccessToast, showErrorToast, showToast } = useToast();
  const { horizontalPadding } = useResponsive();
  const { pay, isPaying } = usePayBooking();
  const holding = HOLDING.includes(booking.status);
  const holdQuery = useSellerQuery(holding && booking.amountPaid > 0 ? `hold:${booking.id}` : null, (token) => fetchBookingHold(token, booking.id));
  const dispute = useDispute(booking.id, holding);
  const [sheet, setSheet] = useState<"dispute" | "review" | null>(null);
  const [busy, setBusy] = useState<"confirm" | "cancel" | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [barHeight, setBarHeight] = useState(0);
  // The clock is read once for the page, so buttons don't come and go while it is open.
  const [now] = useState(() => Date.now());

  const hold = holdQuery.data;
  const payable = booking.status === "pending_payment" && !booking.isSelfBooking;
  const releasable = booking.status === "completed" && Boolean(hold?.awaitingConfirmation) && !hold?.releasedAt && !booking.isSelfBooking;
  const reviewable = booking.status === "completed" && !booking.hasReview && !booking.isSelfBooking && !releasable;
  const bar = payable || releasable;
  useBottomChrome(bar ? barHeight : 0);

  const started = !booking.scheduledStartAt || Date.parse(booking.scheduledStartAt) <= now;
  const canDispute =
    !booking.isSelfBooking && !hold?.releasedAt && dispute.data?.status !== "open" && booking.amountPaid > 0 &&
    (booking.status === "in_progress" || (booking.status === "confirmed" && started) || releasable);
  const steps = bookingSteps(booking, hold);
  const paid = booking.amountPaid > 0;
  const lastNote = ["declined", "cancelled"].includes(booking.status) ? booking.history.findLast((event) => event.toStatus === booking.status && event.note)?.note : null;

  // A booking that is paid has no payment left to chase.
  useEffect(() => {
    const kept = readPendingPayment();
    if (paid && kept?.kind === "booking" && kept.targetId === booking.id) forgetPendingPayment(kept.reference);
  }, [booking.id, paid]);

  const refreshAll = async () => {
    await Promise.all([refresh(), holdQuery.refresh(), dispute.refresh()]);
  };

  const startPaying = async () => {
    setRefusal(null);
    setRefusal(await pay(booking.id));
  };

  const release = async () => {
    if (!accessToken || !hold) return;
    const agreed = await confirm({
      title: `Release ${formatMoney(hold.amountHeld)} to the provider?`,
      message: "Only do this once the work is genuinely finished. The payment leaves ODOS and goes to the provider, and this can’t be undone.",
      confirmLabel: "Confirm and release",
    });
    if (!agreed) return;
    setBusy("confirm");
    try {
      setBooking(keepDetail(booking, await confirmBookingWork(accessToken, booking.id)));
      void refresh();
      haptic.success();
      showSuccessToast("Payment released. Thanks for confirming.");
      await holdQuery.refresh();
      if (!booking.hasReview) setSheet("review");
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, "We couldn’t release that payment. Check your connection and try again."));
      void refreshAll();
    } finally {
      setBusy(null);
    }
  };

  const cancel = async () => {
    if (!accessToken) return;
    const terms = cancellationTermsText(booking.cancellationTerms);
    const back = cancellationRefundPreview(booking.cancellationTerms, booking);
    const words = !paid
      ? "You haven’t been charged, so nothing is refunded."
      : back?.late && back.refund <= 0
        ? `It’s inside the provider’s notice window and the terms you agreed to keep the full payment, so you won’t get money back. ${terms ?? ""}`
        : back?.late
          ? `It’s inside the provider’s notice window, so ${formatMoney(back.refund)} of the ${formatMoney(booking.amountPaid)} you paid goes back to your ODOS wallet. The provider keeps ${formatMoney(back.kept)}.`
          : `The full ${formatMoney(booking.amountPaid)} you paid is refunded to your ODOS wallet.`;
    const agreed = await confirm({ title: "Cancel this booking?", message: `${words.trim()} The provider will be told.`, confirmLabel: "Cancel booking", destructive: true });
    if (!agreed) return;
    setBusy("cancel");
    try {
      setBooking(keepDetail(booking, await transitionBooking(accessToken, booking.id, "cancelled")));
      void refresh();
      showSuccessToast("Booking cancelled.");
    } catch (error) {
      if (isAlreadyCancelled(error)) showToast("This booking was already cancelled.", "info");
      else showErrorToast(problemText(error, "We couldn’t cancel that booking. Check your connection and try again."));
      void refreshAll();
    } finally {
      setBusy(null);
    }
  };

  const wide = { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: horizontalPadding } as const;
  const badge = bookingPaymentLabel(booking.paymentStatus);
  const closed = ["cancelled", "declined", "expired"].includes(booking.status);

  const chat = () =>
    router.push({
      pathname: "/(root)/screens/productDetails/chat/[vendorId]",
      params: { vendorId: booking.storeId, vendorName: booking.providerName ?? "", serviceId: booking.serviceId },
    });
  const service = () => router.push({ pathname: "/(root)/screens/services/[serviceId]", params: { serviceId: booking.serviceId } });
  const quick: QuickAction[] = [
    { icon: "message-circle", label: "Message", hint: `Opens your chat with ${booking.providerName ?? "the provider"}`, onPress: chat },
    // Only the provider can agree to another time, so it is asked for in the chat.
    ...(canCustomerCancel(booking.status) && !booking.isSelfBooking ? [{ icon: "calendar-clock" as const, label: "Ask to move it", hint: "Opens your chat to agree another time", onPress: chat }] : []),
    ...(canDispute ? [{ icon: "triangle-alert" as const, label: "Something’s wrong", hint: "Stops the payment while ODOS looks into it", onPress: () => setSheet("dispute") }] : []),
    closed || booking.status === "completed" ? { icon: "refresh-cw", label: "Book again", onPress: service } : { icon: "wrench", label: "The service", onPress: service },
  ];

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.muted} onRefresh={() => void refreshAll()} />}
        contentContainerStyle={[wide, styles.content]}
      >
        <StatePanel
          over={closed ? undefined : bookingWhen(booking).text}
          title={headline(booking, releasable)}
          body={nextStep(booking, hold)}
          steps={steps}
          stopped={booking.status === "disputed"}
        />

        <View style={styles.words}>
          <Txt variant="subheading" accessibilityRole="header">
            {booking.serviceTitle ?? "Your booking"}
          </Txt>
          {booking.providerName ? <Txt variant="small" color="muted">{`with ${booking.providerName}`}</Txt> : null}
          {badge ? <Badge label={badge} style={styles.start} /> : null}
        </View>

        {lastNote ? <Notice title="What was said" message={lastNote} /> : null}
        {booking.isSelfBooking ? <Notice message="You booked your own service, so there is nothing to pay or confirm. You can still cancel it." /> : null}
        {holdQuery.error && !hold && booking.status === "completed" ? (
          <Notice tone="warning" message="We couldn’t check whether the payment is still held." action={<Button size="sm" variant="outline" label="Try again" onPress={() => void holdQuery.refresh()} />} />
        ) : null}
        {reviewable ? (
          <Button full icon="star" label="Leave a review" onPress={() => setSheet("review")} />
        ) : booking.status === "completed" && booking.hasReview ? (
          <Badge icon="star" label="You reviewed this" style={styles.start} />
        ) : null}

        <QuickActions actions={quick} />

        {accessToken && holding ? <DisputePanel accessToken={accessToken} bookingId={booking.id} viewer="customer" query={dispute} onChanged={() => void refreshAll()} /> : null}
        <BookingFacts booking={booking} viewer="customer" />
        <BookingMoney booking={booking} viewer="customer" />
        <BookingHistory booking={booking} viewer="customer" />

        {canCustomerCancel(booking.status) ? (
          <RowGroup>
            <ListRow icon="x" title="Cancel booking" destructive disabled={busy === "cancel"} onPress={() => void cancel()} />
          </RowGroup>
        ) : null}
      </ScrollView>

      {bar ? (
        <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
          {refusal ? (
            <View style={[wide, styles.refusal]}>
              <Notice tone="danger" message={refusal} />
            </View>
          ) : null}
          <BottomBar>
            <Button
              full
              variant="accent"
              icon={payable ? "lock" : undefined}
              label={payable ? `Pay ${formatMoney(booking.totalAmount)}` : "Confirm and release"}
              loading={payable ? isPaying : busy === "confirm"}
              onPress={() => void (payable ? startPaying() : release())}
              style={styles.screen}
            />
          </BottomBar>
        </View>
      ) : null}

      {accessToken ? (
        <DisputeSheet
          open={sheet === "dispute"}
          onClose={() => setSheet(null)}
          accessToken={accessToken}
          bookingId={booking.id}
          amountHeld={hold?.amountHeld ?? 0}
          onRaised={(made, filesMissing) => {
            setSheet(null);
            dispute.setData(() => made);
            if (filesMissing) showErrorToast("Your dispute is open, but the files weren’t added. You can add them from the booking.");
            else showSuccessToast(`Raised as ${made.reference}. ODOS will review it with both of you.`);
            void refresh();
          }}
        />
      ) : null}
      <BookingReviewSheet
        open={sheet === "review"}
        onClose={() => setSheet(null)}
        serviceName={booking.serviceTitle}
        onSubmit={async (rating, comment) => {
          if (!accessToken) return;
          await reviewBooking(accessToken, booking.id, rating, comment);
          setSheet(null);
          setBooking({ ...booking, hasReview: true });
          showSuccessToast("Thanks. Your review is published.");
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { padding: 20, gap: 14 },
  content: { paddingTop: 4, paddingBottom: 32, gap: 20 },
  words: { gap: 3 },
  start: { alignSelf: "flex-start" },
  refusal: { paddingVertical: 10 },
});
