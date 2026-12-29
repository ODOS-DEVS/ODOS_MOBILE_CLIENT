import { bookingWhen } from "@/components/services/BookingFacts";
import { DateTile } from "@/components/services/DateTile";
import { Badge, Button, formatMoney, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { Booking } from "@/types/service";
import { bookingStatusLabel, bookingTone, isBookingOpen } from "@/utils/serviceBookings";
import { timeLeft } from "@/utils/timeLeft";
import { router } from "expo-router";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

/** One of a shopper's bookings: when it is, who with, and the step that waits on them. */
export const BookingRow = memo(function BookingRow({ booking }: { booking: Booking }) {
  const { colors } = useTheme();
  const open = () => router.push({ pathname: "/(root)/screens/services/booking/[bookingId]", params: { bookingId: booking.id } });
  const left = booking.status === "pending_payment" ? timeLeft(booking.paymentDeadlineAt) : null;
  const toReview = booking.status === "completed" && !booking.hasReview && !booking.isSelfBooking;
  const when = bookingWhen(booking);
  return (
    <View style={[styles.row, { borderBottomColor: colors.line }]}>
      <Press
        sink={0.99}
        onPress={open}
        accessibilityLabel={[booking.serviceTitle ?? "Booking", booking.providerName, when.text, bookingStatusLabel(booking.status, "customer"), formatMoney(booking.totalAmount)].filter(Boolean).join(", ")}
        style={styles.main}
      >
        <DateTile booking={booking} muted={!isBookingOpen(booking.status) && booking.status !== "completed"} />
        <View style={styles.words}>
          <Txt weight="semibold" numberOfLines={2}>
            {booking.serviceTitle ?? `Booking ${booking.bookingNumber}`}
          </Txt>
          <Txt variant="small" color="muted" numberOfLines={1}>
            {booking.providerName ?? booking.bookingNumber}
          </Txt>
          <Txt variant="small" color="muted" numberOfLines={1}>
            {when.asked ? `${when.text}, as you asked` : when.text}
          </Txt>
          <View style={styles.foot}>
            <Badge label={bookingStatusLabel(booking.status, "customer")} tone={bookingTone(booking.status, "customer")} />
            <Txt variant="label" weight="semibold" tabular>
              {formatMoney(booking.totalAmount)}
            </Txt>
          </View>
        </View>
      </Press>
      {booking.status === "pending_payment" && !booking.isSelfBooking ? (
        <View style={styles.step}>
          <Txt variant="small" color="muted" style={styles.note}>
            {left ? `Pay within ${left} to keep your time.` : "Pay to keep your time."}
          </Txt>
          <Button size="sm" icon="lock" label={`Pay ${formatMoney(booking.totalAmount)}`} onPress={open} />
        </View>
      ) : toReview ? (
        <View style={styles.step}>
          <Txt variant="small" color="muted" style={styles.note}>
            {booking.amountPaid > 0 ? "Confirm the work, then say how it went." : "Say how it went."}
          </Txt>
          <Button size="sm" variant="outline" label="Open booking" onPress={open} />
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { paddingVertical: 16, borderBottomWidth: 1, gap: 12 },
  main: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  foot: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 6 },
  note: { flexGrow: 1, flexShrink: 1, flexBasis: 140 },
  step: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, paddingLeft: 70 },
});
