import { BookingFacts, BookingHistory, BookingMoney, bookingWhen } from "@/components/services/BookingFacts";
import { BookingProgress, bookingSteps } from "@/components/services/BookingProgress";
import { DateTile } from "@/components/services/DateTile";
import { DisputePanel, useDispute } from "@/components/services/DisputePanel";
import { Badge, BottomBar, Button, ErrorState, formatMoney, ListRow, Notice, Txt } from "@/components/ui";
import { SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { AssignSheet, RefuseSheet } from "@/components/vendor/services/BookingSheets";
import { useBookingMoves } from "@/components/vendor/services/useBookingMoves";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { fetchBooking, fetchBookingHold } from "@/services/serviceMarketplaceService";
import type { Booking, BookingHold, BookingStatus } from "@/types/service";
import { cancelledPaymentNote } from "@/utils/bookingTerms";
import { onDayAt } from "@/utils/orderDates";
import { BOOKING_ACTION_LABELS, bookingStatusLabel, bookingTone, completionOpensAt, isBookingOpen, keepDetail, providerActions } from "@/utils/serviceBookings";
import { timeLeft } from "@/utils/timeLeft";
import { router } from "expo-router";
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

/** Where the job stands, and what the provider should do about it. */
function standing(booking: Booking, hold: BookingHold | undefined, now: number): string {
  const free = booking.paymentTiming === "free";
  const who = booking.customerName ?? "The customer";
  switch (booking.status) {
    case "pending_provider":
      return free ? `${who} is waiting for your answer.` : `${who} is waiting for your answer. If you accept, they have 24 hours to pay.`;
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
      return "This ran out of time, so your slot was opened again.";
    case "disputed":
      return "The customer raised a problem. The payment stays held while ODOS looks at it with both of you.";
  }
}

function Job({ booking, setBooking, refresh, refreshing }: { booking: Booking; setBooking: (next: Booking) => void; refresh: () => Promise<void>; refreshing: boolean }) {
  const { colors } = useTheme();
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
  const { move, busy } = useBookingMoves(update, () => void refreshAll());

  const hold = holdQuery.data;
  const actions = providerActions(booking);
  const onward = actions.filter((to) => to !== "declined" && to !== "cancelled");
  const refusal = actions.find((to) => to === "declined" || to === "cancelled");
  const early = completionOpensAt(booking.scheduledStartAt, now) !== null;
  const steps = bookingSteps(booking, hold);
  const open = isBookingOpen(booking.status);
  const lastNote = ["declined", "cancelled"].includes(booking.status) ? [...booking.history].reverse().find((event) => event.toStatus === booking.status && event.note)?.note : null;

  return (
    <View style={styles.fill}>
      <SellerScroll onRefresh={() => void refreshAll()} isRefreshing={refreshing} gap={0}>
        <View style={styles.head}>
          <DateTile booking={booking} muted={["cancelled", "declined", "expired"].includes(booking.status)} />
          <View style={styles.words}>
            <Txt variant="heading">{booking.serviceTitle ?? "Booking"}</Txt>
            <Txt variant="label" weight="regular" color="muted">
              {[booking.customerName, bookingWhen(booking).text].filter(Boolean).join(", ")}
            </Txt>
            <Txt variant="small" color="muted" selectable>
              {booking.bookingNumber}
            </Txt>
            <View style={styles.badges}>
              <Badge label={bookingStatusLabel(booking.status, "provider")} tone={bookingTone(booking.status, "provider")} />
            </View>
          </View>
        </View>

        <View style={styles.next}>
          {steps ? <BookingProgress {...steps} stopped={booking.status === "disputed"} /> : null}
          {booking.isSelfBooking ? (
            <Notice message="You can’t accept your own booking. This one was made from the account that owns the service." />
          ) : (
            <Txt accessibilityLiveRegion="polite">{standing(booking, hold, now)}</Txt>
          )}
          {booking.status === "pending_provider" && booking.providerNetAmount !== null && !booking.isSelfBooking ? <Txt weight="semibold">{`You’d earn ${formatMoney(booking.providerNetAmount)}.`}</Txt> : null}
          {lastNote ? <Notice title="What was said" message={lastNote} /> : null}
        </View>

        {accessToken && mayHold ? <DisputePanel accessToken={accessToken} bookingId={booking.id} viewer="provider" query={dispute} onChanged={() => void refreshAll()} /> : null}
        <BookingFacts booking={booking} viewer="provider" />
        <BookingMoney booking={booking} viewer="provider" />
        <BookingHistory booking={booking} viewer="provider" />

        <View style={{ marginHorizontal: -16, borderTopWidth: 1, borderTopColor: colors.line }}>
          {open && booking.status !== "disputed" && !booking.isSelfBooking ? (
            <ListRow icon="users" title="Who is going" value={booking.assignedMember?.fullName ?? "Not decided yet"} divider onPress={() => setAssigning(true)} />
          ) : null}
          <ListRow icon="message-circle" title="Your messages" divider onPress={() => router.push("/vendor/chats" as never)} />
          {refusal ? <ListRow icon="x" title={refusal === "declined" ? "Decline this booking" : "Cancel this booking"} destructive onPress={() => setRefusing({ to: refusal, open: true })} /> : null}
        </View>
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
  head: { flexDirection: "row", alignItems: "flex-start", gap: 16 },
  words: { flex: 1, minWidth: 0, gap: 3 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  next: { paddingVertical: 22, gap: 14 },
});
