import { bookingAddress, bookingWhen } from "@/components/services/BookingFacts";
import { DateTile } from "@/components/services/DateTile";
import { openDirections } from "@/components/services/QuickActions";
import { Button, formatMoney, IconButton, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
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
  const open = isBookingOpen(booking.status);
  const ended = ["cancelled", "declined", "expired"].includes(booking.status);
  const next = providerNextStep(booking, now);
  const when = bookingWhen(booking);
  const title = booking.serviceTitle ?? `Booking ${booking.bookingNumber}`;
  const where = bookingAddress(booking);
  const status = bookingStatusLabel(booking.status, "provider");
  const asking = providerActions(booking, now).includes("declined");
  const goer = booking.assignedMember?.fullName.split(" ")[0];
  const working = open && !asking && booking.status !== "disputed" && !booking.isSelfBooking;

  const body = (
    <Press
      sink={0.99}
      onPress={() => onOpen(booking)}
      accessibilityLabel={[title, booking.packageTitle, booking.customerName, when.text, where, status].filter(Boolean).join(", ")}
      accessibilityHint="Opens the booking"
      style={styles.main}
    >
      <DateTile booking={booking} />
      <View style={styles.words}>
        <Txt variant="small" color="muted" numberOfLines={2}>
          {open ? (when.asked ? `${when.text}, as they asked` : when.text) : status}
        </Txt>
        <Txt variant="label" weight="bold" numberOfLines={2}>
          {booking.packageTitle ? `${title}, ${booking.packageTitle}` : title}
        </Txt>
        <Txt variant="small" color="muted" numberOfLines={2}>
          {[booking.customerName ?? booking.bookingNumber, where].filter(Boolean).join(", ")}
        </Txt>
        {ended ? null : (
          <Txt variant="label" weight="bold" tabular>
            {booking.totalAmount > 0 ? formatMoney(booking.providerNetAmount ?? booking.totalAmount) : "Free"}
            {booking.totalAmount > 0 ? (
              <Txt variant="small" color="muted">
                {booking.providerNetAmount !== null ? " to you" : booking.amountPaid > 0 ? " paid" : " to pay"}
              </Txt>
            ) : null}
          </Txt>
        )}
      </View>
    </Press>
  );
  if (!open) return <View style={styles.closed}>{body}</View>;

  return (
    <View style={[styles.card, { borderColor: colors.line }]}>
      {body}
      {booking.customerNote ? (
        <Txt variant="small" numberOfLines={3}>
          {`“${booking.customerNote}”`}
        </Txt>
      ) : null}
      {booking.isSelfBooking ? (
        <Txt variant="small" color="muted">
          Made from your own account, so there is nothing to accept.
        </Txt>
      ) : (
        <View style={styles.foot}>
          {asking ? <Button size="sm" variant="outline" label="Decline" onPress={() => onRefuse(booking)} accessibilityLabel={`Decline, ${title}`} style={styles.fill} /> : null}
          {working ? (
            <>
              <Button
                size="sm"
                variant="outline"
                icon="users"
                label={goer ? (next ? goer : `${goer} is going`) : "Who’s going?"}
                onPress={() => onAssign(booking)}
                accessibilityLabel={`Who is going to ${title}. ${booking.assignedMember?.fullName ?? "Not decided yet"}`}
                style={next ? undefined : styles.fill}
              />
              {where && booking.locationMode === "customer" ? <IconButton icon="navigation" variant="outline" size={36} iconSize={18} label={`Directions to ${where}`} onPress={() => void openDirections(where)} /> : null}
            </>
          ) : null}
          {next ? (
            <Button
              size="sm"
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
            <Button size="sm" variant="outline" label="See the problem" onPress={() => onOpen(booking)} style={styles.fill} />
          ) : null}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  card: { gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12, marginBottom: 12 },
  closed: { paddingVertical: 10 },
  main: { flexDirection: "row", alignItems: "center", gap: 12 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  foot: { flexDirection: "row", alignItems: "center", gap: 8 },
  fill: { flexGrow: 1, flexShrink: 1, paddingHorizontal: 14 },
  wait: { flexShrink: 1, marginLeft: 6 },
});
