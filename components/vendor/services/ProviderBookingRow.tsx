import { bookingAddress, bookingWhen } from "@/components/services/BookingFacts";
import { DateTile } from "@/components/services/DateTile";
import { openDirections } from "@/components/services/QuickActions";
import { Button, Card, formatMoney, IconButton, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { Booking, BookingStatus } from "@/types/service";
import { BOOKING_ACTION_LABELS, bookingStatusLabel, isBookingOpen, providerActions, providerNextStep } from "@/utils/serviceBookings";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

/** One job: when, where, for whom, what it earns, and the next step without opening it. */
export const ProviderBookingRow = memo(function ProviderBookingRow({
  booking,
  now,
  busy,
  onOpen,
  onMove,
  onAssign,
  onRefuse,
}: {
  booking: Booking;
  now: number;
  busy: boolean;
  onOpen: (booking: Booking) => void;
  onMove: (booking: Booking, to: BookingStatus) => void;
  onAssign: (booking: Booking) => void;
  onRefuse: (booking: Booking) => void;
}) {
  const { colors } = useTheme();
  // An outline button is the colour of the card it stands on.
  const lifted = { backgroundColor: colors.background };
  const open = isBookingOpen(booking.status);
  const ended = ["cancelled", "declined", "expired"].includes(booking.status);
  const next = providerNextStep(booking, now);
  const when = bookingWhen(booking);
  const title = booking.serviceTitle ?? `Booking ${booking.bookingNumber}`;
  const where = bookingAddress(booking);
  const status = bookingStatusLabel(booking.status, "provider");
  const asking = providerActions(booking).includes("declined");
  const working = open && !asking && booking.status !== "disputed" && !booking.isSelfBooking;

  const body = (
    <Press
      sink={0.99}
      onPress={() => onOpen(booking)}
      accessibilityLabel={[title, booking.packageTitle, booking.customerName, when.text, where, status].filter(Boolean).join(", ")}
      accessibilityHint="Opens the booking"
      style={styles.main}
    >
      <DateTile booking={booking} viewer="provider" />
      <View style={styles.words}>
        <Txt variant="small" color="muted" numberOfLines={1}>
          {open ? (when.asked ? `${when.text}, as they asked` : when.text) : status}
        </Txt>
        <Txt weight="bold" numberOfLines={2}>
          {booking.packageTitle ? `${title}, ${booking.packageTitle}` : title}
        </Txt>
        <Txt variant="small" color="muted" numberOfLines={2}>
          {[booking.customerName ?? booking.bookingNumber, where].filter(Boolean).join(", ")}
        </Txt>
      </View>
      {!ended ? (
        <View>
          <Txt weight="bold" tabular align="right">
            {formatMoney(booking.providerNetAmount ?? booking.totalAmount)}
          </Txt>
          <Txt variant="caption" color="muted" align="right">
            {booking.providerNetAmount !== null ? "to you" : "they pay"}
          </Txt>
        </View>
      ) : null}
    </Press>
  );
  if (!open) return <View style={styles.closed}>{body}</View>;

  return (
    <Card style={styles.card}>
      {body}
      {booking.customerNote ? (
        <Txt variant="label" weight="regular" numberOfLines={3}>
          {`“${booking.customerNote}”`}
        </Txt>
      ) : null}
      {booking.isSelfBooking ? (
        <Txt variant="small" color="muted">
          Made from your own account, so there is nothing to accept.
        </Txt>
      ) : (
        <View style={styles.foot}>
          {asking ? <Button variant="outline" label="Decline" onPress={() => onRefuse(booking)} accessibilityLabel={`Decline, ${title}`} style={[styles.fill, lifted]} /> : null}
          {working ? (
            <>
              <Button
                variant="outline"
                icon="users"
                label={booking.assignedMember?.fullName.split(" ")[0] ?? "Who’s going?"}
                onPress={() => onAssign(booking)}
                accessibilityLabel={`Who is going to ${title}. ${booking.assignedMember?.fullName ?? "Not decided yet"}`}
                style={[next ? null : styles.fill, lifted]}
              />
              {where && booking.locationMode === "customer" ? <IconButton icon="navigation" variant="outline" label={`Directions to ${where}`} onPress={() => void openDirections(where)} style={lifted} /> : null}
            </>
          ) : null}
          {next ? (
            <Button
              label={next === "pending_payment" || next === "confirmed" ? "Accept" : BOOKING_ACTION_LABELS[next]!}
              loading={busy}
              onPress={() => onMove(booking, next)}
              accessibilityLabel={`${BOOKING_ACTION_LABELS[next]}, ${title}`}
              style={styles.fill}
            />
          ) : booking.status === "pending_payment" ? (
            <Txt variant="label" color="muted" style={styles.wait}>
              Waiting for them to pay
            </Txt>
          ) : booking.status === "disputed" ? (
            <Button variant="outline" label="See the problem" onPress={() => onOpen(booking)} style={[styles.fill, lifted]} />
          ) : null}
        </View>
      )}
    </Card>
  );
});

const styles = StyleSheet.create({
  card: { gap: 14, padding: 14, marginBottom: 12 },
  closed: { paddingVertical: 10 },
  main: { flexDirection: "row", alignItems: "center", gap: 14 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  foot: { flexDirection: "row", alignItems: "center", gap: 8 },
  fill: { flexGrow: 1, flexShrink: 1, paddingHorizontal: 14 },
  wait: { flexShrink: 1, marginLeft: 6 },
});
