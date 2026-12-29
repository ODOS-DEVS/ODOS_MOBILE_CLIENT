import { bookingWhen } from "@/components/services/BookingFacts";
import { DateTile } from "@/components/services/DateTile";
import { Badge, Button, formatMoney, IconButton, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { Booking, BookingStatus } from "@/types/service";
import { BOOKING_ACTION_LABELS, bookingStatusLabel, bookingTone, isBookingOpen, providerNextStep } from "@/utils/serviceBookings";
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
}: {
  booking: Booking;
  now: number;
  busy: boolean;
  onOpen: (booking: Booking) => void;
  onMove: (booking: Booking, to: BookingStatus) => void;
  onAssign: (booking: Booking) => void;
}) {
  const { colors } = useTheme();
  const open = isBookingOpen(booking.status);
  const ended = ["cancelled", "declined", "expired"].includes(booking.status);
  const next = providerNextStep(booking, now);
  const when = bookingWhen(booking);
  const title = booking.serviceTitle ?? `Booking ${booking.bookingNumber}`;
  const where = [booking.locationAddress, booking.locationCity].filter(Boolean).join(", ");
  const status = bookingStatusLabel(booking.status, "provider");
  return (
    <View style={[styles.row, { borderBottomColor: colors.line }]}>
      <Press
        sink={0.99}
        onPress={() => onOpen(booking)}
        accessibilityLabel={[title, booking.packageTitle, booking.customerName, when.text, where, status].filter(Boolean).join(", ")}
        accessibilityHint="Opens the booking"
        style={styles.main}
      >
        <DateTile booking={booking} muted={ended} />
        <View style={styles.words}>
          <Txt weight="semibold" numberOfLines={2}>
            {title}
          </Txt>
          {booking.packageTitle ? (
            <Txt variant="label" weight="regular" numberOfLines={1}>
              {booking.packageTitle}
            </Txt>
          ) : null}
          <Txt variant="small" color="muted" numberOfLines={1}>
            {booking.customerName ?? booking.bookingNumber}
          </Txt>
          <Txt variant="small" color="muted">
            {when.asked ? `${when.text}, as they asked` : when.text}
          </Txt>
          {where ? (
            <Txt variant="small" color="muted" numberOfLines={2}>
              {where}
            </Txt>
          ) : null}
          {booking.customerNote && open ? (
            <Txt variant="small" numberOfLines={2} style={styles.note}>
              {`“${booking.customerNote}”`}
            </Txt>
          ) : null}
          <View style={styles.badges}>
            <Badge label={status} tone={bookingTone(booking.status, "provider")} />
            {booking.assignedMember && open ? <Badge icon="user" label={booking.assignedMember.fullName} /> : null}
          </View>
          {booking.isSelfBooking && open ? (
            <Txt variant="small" color="muted">
              Made from your own account, so there is nothing to accept.
            </Txt>
          ) : null}
        </View>
      </Press>
      <View style={styles.foot}>
        <View style={styles.pay}>
          {!ended ? (
            <>
              <Txt weight="semibold" tabular numberOfLines={1}>
                {formatMoney(booking.providerNetAmount ?? booking.totalAmount)}
              </Txt>
              <Txt variant="caption" color="muted">
                {booking.providerNetAmount !== null ? "to you" : "customer pays"}
              </Txt>
            </>
          ) : null}
        </View>
        {open && booking.status !== "disputed" && !booking.isSelfBooking ? <IconButton icon="users" variant="soft" label={`Who is going to ${title}`} onPress={() => onAssign(booking)} /> : null}
        {next ? (
          <Button
            label={next === "pending_payment" || next === "confirmed" ? "Accept" : BOOKING_ACTION_LABELS[next]!}
            loading={busy}
            onPress={() => onMove(booking, next)}
            accessibilityLabel={`${BOOKING_ACTION_LABELS[next]}, ${title}`}
            style={styles.step}
          />
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { paddingVertical: 16, borderBottomWidth: 1, gap: 12 },
  main: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  note: { marginTop: 6 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 },
  foot: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: 8 },
  pay: { flexGrow: 1, flexShrink: 1 },
  step: { paddingHorizontal: 16 },
});
