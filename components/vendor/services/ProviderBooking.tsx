import { openThread } from "@/components/chat/ThreadList";
import { bookingAddress, BookingFacts, BookingHistory, BookingMoney, bookingWhen } from "@/components/services/BookingFacts";
import { BookingProgress, bookingSteps } from "@/components/services/BookingProgress";
import { DisputePanel, useDispute } from "@/components/services/DisputePanel";
import { openDirections, QuickActions, type QuickAction } from "@/components/services/QuickActions";
import { BottomBar, Button, ErrorState, formatMoney, ListRow, Notice, RowGroup, Txt } from "@/components/ui";
import { SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { StateCard } from "@/components/vendor/SellerSection";
import { AssignSheet, RefuseSheet } from "@/components/vendor/services/BookingSheets";
import { useBookingMoves } from "@/components/vendor/services/useBookingMoves";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { openBookingChat } from "@/services/chatService";
import { fetchBooking, fetchBookingHold } from "@/services/serviceMarketplaceService";
import type { Booking, BookingHold, BookingStatus } from "@/types/service";
import { cancelledPaymentNote } from "@/utils/bookingTerms";
import { onDayAt } from "@/utils/orderDates";
import { problemText } from "@/utils/problemText";
import { BOOKING_ACTION_LABELS, completionOpensAt, isBookingOpen, keepDetail, missedRequest, providerActions } from "@/utils/serviceBookings";
import { timeLeft } from "@/utils/timeLeft";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

export function ProviderBooking({ bookingId }: { bookingId: string }) {
  const query = useSellerQuery(bookingId ? `booking:${bookingId}` : null, (token) => fetchBooking(token, bookingId));
  if (query.data) return <Job key={query.data.id} booking={query.data} setBooking={(next) => query.setData(() => next)} refresh={query.refresh} refreshing={query.isRefreshing} />;
  return query.error ? (
    <ErrorState error={query.error} title="We couldn’t load that booking" retrying={query.isRefreshing} onRetry={() => void query.refresh()} />
  ) : (
    <SellerSkeleton rows={5} />
  );
}

/** The state in a few words. What to do about it is under it. */
function headline(booking: Booking, hold: BookingHold | undefined): string {
  switch (booking.status) {
    case "pending_provider":
      return booking.providerNetAmount !== null ? `Earn ${formatMoney(booking.providerNetAmount)}` : "New request";
    case "pending_payment":
      return "Waiting for payment";
    case "confirmed":
      return "You’re booked";
    case "in_progress":
      return "You’re on the job";
    case "completed":
      return hold?.awaitingConfirmation && !hold.releasedAt ? "Nearly paid" : hold?.releasedAt ? "You’ve been paid" : "All done";
    case "cancelled":
      return "Cancelled";
    case "declined":
      return "You said no";
    case "expired":
      return "Time ran out";
    case "disputed":
      return "Payment on hold";
  }
}

/** A day to pay, or less when the work starts sooner than that. */
const payWindow = (booking: Booking, now: number) => {
  const start = booking.scheduledStartAt ? Date.parse(booking.scheduledStartAt) : NaN;
  return start - now < 24 * 60 * 60_000 ? "until it starts" : "24 hours";
};

/** Where the job stands, and what the provider should do about it. */
function standing(booking: Booking, hold: BookingHold | undefined, now: number): string {
  const free = booking.paymentTiming === "free";
  const who = booking.customerName ?? "The customer";
  switch (booking.status) {
    case "pending_provider":
      if (missedRequest(booking, now)) return `The time ${booking.customerName ?? "the customer"} asked for has passed. Decline this one, and they can book another time.`;
      return free ? `${who} is waiting for your answer.` : `${who} is waiting for your answer. If you accept, they have ${payWindow(booking, now)} to pay.`;
    case "pending_payment": {
      const left = timeLeft(booking.paymentDeadlineAt);
      return `Waiting for ${booking.customerName ?? "the customer"} to pay${left ? `. They have ${left} left` : ""}. Don’t start until they have.`;
    }
    case "confirmed": {
      const opens = completionOpensAt(booking.scheduledStartAt, now);
      const paid = free ? "It’s booked." : "It’s booked and paid. ODOS is holding the money for you.";
      return opens ? `${paid} You can mark it complete once the work is done, from ${onDayAt(opens.toISOString())}.` : `${paid} Mark it complete once the work is done.`;
    }
    case "in_progress":
      return "You’ve started. Mark it complete once the work is done.";
    case "completed": {
      if (hold?.releasedAt) return `The payment was released to you on ${onDayAt(hold.releasedAt)}.`;
      if (!hold?.awaitingConfirmation) return "This booking is complete.";
      const left = timeLeft(hold.autoReleaseAt);
      return `Waiting for the customer to confirm the work. The payment is released to you then, or by itself ${left ? `in ${left}` : "shortly"}.`;
    }
    case "cancelled": {
      const note = cancelledPaymentNote(booking.paymentStatus, "provider");
      return note ? (note.startsWith("Cancelled") ? note : `This booking was cancelled. ${note}`) : "This booking was cancelled.";
    }
    case "declined":
      return "You declined this one.";
    case "expired":
      return booking.paymentDeadlineAt ? "It wasn’t paid for in time, so your slot was opened again." : "The time they asked for passed without an answer.";
    case "disputed":
      return "The customer raised a problem. The payment stays held while ODOS looks at it with both of you.";
  }
}

function Job({ booking, setBooking, refresh, refreshing }: { booking: Booking; setBooking: (next: Booking) => void; refresh: () => Promise<void>; refreshing: boolean }) {
  const { accessToken } = useVendorSession();
  const mayHold = ["confirmed", "in_progress", "completed", "disputed"].includes(booking.status);
  const holdQuery = useSellerQuery(mayHold && booking.amountPaid > 0 ? `hold:${booking.id}` : null, (token) => fetchBookingHold(token, booking.id));
  const dispute = useDispute(booking.id, mayHold);
  const [refusing, setRefusing] = useState<{ to: BookingStatus; open: boolean } | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [now] = useState(() => Date.now());
  const refreshAll = async () => {
    await Promise.all([refresh(), holdQuery.refresh(), dispute.refresh()]);
  };
  const update = (next: Booking) => {
    setBooking(keepDetail(booking, next));
    void refreshAll();
  };
  const { showErrorToast } = useToast();
  const [opening, setOpening] = useState(false);
  const message = async () => {
    if (opening) return;
    setOpening(true);
    try {
      openThread(await openBookingChat(booking.id, accessToken), true);
    } catch (error) {
      showErrorToast(problemText(error, "That chat didn’t open. Check your connection and try again."));
    } finally {
      setOpening(false);
    }
  };
  const { move, busy } = useBookingMoves(update, () => void refreshAll());

  const hold = holdQuery.data;
  const actions = providerActions(booking, now);
  const onward = actions.filter((to) => to !== "declined" && to !== "cancelled");
  const refusal = actions.find((to) => to === "declined" || to === "cancelled");
  const early = completionOpensAt(booking.scheduledStartAt, now) !== null;
  const steps = bookingSteps(booking, hold);
  const open = isBookingOpen(booking.status);
  const lastNote = ["declined", "cancelled"].includes(booking.status) ? [...booking.history].reverse().find((event) => event.toStatus === booking.status && event.note)?.note : null;

  const where = bookingAddress(booking);
  const goer = booking.assignedMember?.fullName.split(" ")[0];
  const quick: QuickAction[] = [
    ...(where && booking.locationMode === "customer" ? [{ icon: "navigation" as const, label: "Directions", onPress: () => void openDirections(where) }] : []),
    ...(open && booking.status !== "disputed" && !booking.isSelfBooking
      ? [{ icon: "users" as const, label: goer ? `${goer} is going` : "Who’s going?", hint: "Chooses who from your team does this job", onPress: () => setAssigning(true) }]
      : []),
    ...(booking.isSelfBooking ? [] : [{ icon: "message-circle" as const, label: "Message", onPress: () => void message() }]),
  ];

  return (
    <View style={styles.fill}>
      <SellerScroll onRefresh={() => void refreshAll()} isRefreshing={refreshing}>
        <StateCard
          note={["cancelled", "declined", "expired"].includes(booking.status) ? undefined : bookingWhen(booking).text}
          title={headline(booking, hold)}
          body={booking.isSelfBooking ? "You can’t accept your own booking. This one was made from the account that owns the service." : standing(booking, hold, now)}
        >
          {steps ? <BookingProgress {...steps} stopped={booking.status === "disputed"} /> : null}
        </StateCard>
        <View style={styles.words}>
          <Txt variant="heading">{booking.serviceTitle ?? "Booking"}</Txt>
          <Txt variant="small" color="muted" selectable>
            {[booking.customerName ? `for ${booking.customerName}` : null, booking.bookingNumber].filter(Boolean).join(", ")}
          </Txt>
        </View>
        {lastNote ? <Notice title="What was said" message={lastNote} /> : null}
        <QuickActions actions={quick} />

        {accessToken && mayHold ? <DisputePanel accessToken={accessToken} bookingId={booking.id} viewer="provider" query={dispute} onChanged={() => void refreshAll()} /> : null}
        <BookingFacts booking={booking} viewer="provider" />
        <BookingMoney booking={booking} viewer="provider" />
        <BookingHistory booking={booking} viewer="provider" />

        {refusal ? (
          <RowGroup>
            <ListRow icon="x" title={refusal === "declined" ? "Decline this booking" : "Cancel this booking"} destructive onPress={() => setRefusing({ to: refusal, open: true })} />
          </RowGroup>
        ) : null}
      </SellerScroll>

      {onward.length ? (
        <BottomBar>
          {onward.map((to, index) => {
            const main = index === (onward.length > 1 && !early ? onward.length - 1 : 0);
            return (
              <Button
                key={to}
                size="lg"
                variant={main ? "accent" : "outline"}
                label={BOOKING_ACTION_LABELS[to]!}
                disabled={to === "completed" && early}
                loading={busy?.to === to}
                onPress={() => void move(booking, to)}
                style={styles.fill}
              />
            );
          })}
        </BottomBar>
      ) : null}
      {refusing ? (
        <RefuseSheet
          open={refusing.open}
          onClose={() => setRefusing({ ...refusing, open: false })}
          booking={booking}
          to={refusing.to}
          busy={busy?.to === refusing.to}
          onSend={(note) =>
            void move(booking, refusing.to, note).then(() => {
              setRefusing({ ...refusing, open: false });
            })
          }
        />
      ) : null}
      <AssignSheet open={assigning} onClose={() => setAssigning(false)} booking={booking} onAssigned={update} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  words: { gap: 2 },
});
