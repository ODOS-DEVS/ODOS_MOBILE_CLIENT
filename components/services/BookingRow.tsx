import { bookingWhen } from "@/components/services/BookingFacts";
import { BookingProgress, bookingSteps } from "@/components/services/BookingProgress";
import { DateTile } from "@/components/services/DateTile";
import { Button, formatMoney, Icon, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Booking } from "@/types/service";
import { bookingStatusLabel, isBookingOpen } from "@/utils/serviceBookings";
import { timeLeft } from "@/utils/timeLeft";
import { router } from "expo-router";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

const openBooking = (booking: Booking) => router.push({ pathname: "/(root)/screens/services/booking/[bookingId]", params: { bookingId: booking.id } });
const spoken = (booking: Booking) =>
  [booking.serviceTitle ?? "Booking", booking.providerName, bookingWhen(booking).text, bookingStatusLabel(booking.status, "customer"), formatMoney(booking.totalAmount)].filter(Boolean).join(", ");
const mustPay = (booking: Booking) => booking.status === "pending_payment" && !booking.isSelfBooking;

/** The next booking: when it is, who with, how far along, and paying for it when that is what it waits on. */
export function NextBooking({ booking }: { booking: Booking }) {
  const { colors } = useTheme();
  const left = mustPay(booking) ? timeLeft(booking.paymentDeadlineAt) : null;
  const steps = bookingSteps(booking, null);
  return (
    <View style={[styles.card, { borderColor: colors.line }]}>
      <Press sink={0.99} onPress={() => openBooking(booking)} accessibilityLabel={`${spoken(booking)}${left ? `, ${left} left to pay` : ""}`} style={styles.cardBody}>
        <View style={styles.main}>
          <DateTile booking={booking} />
          <View style={styles.words}>
            <Txt variant="subheading" numberOfLines={1}>
              {bookingStatusLabel(booking.status, "customer")}
            </Txt>
            <Txt variant="small" color="muted" numberOfLines={1}>
              {bookingWhen(booking).text}
            </Txt>
            <Txt variant="small" color="muted" numberOfLines={2}>
              {[booking.serviceTitle, booking.providerName ? `with ${booking.providerName}` : null].filter(Boolean).join(" ")}
            </Txt>
          </View>
          <Icon name="chevron-right" size={18} color={colors.muted} />
        </View>
        {steps ? <BookingProgress {...steps} stopped={booking.status === "disputed"} /> : null}
      </Press>
      {mustPay(booking) ? (
        <View style={styles.main}>
          <Txt variant="small" color="muted" style={styles.words}>
            {left ? `${left} left to pay` : "Pay to keep your time"}
          </Txt>
          <Button size="sm" variant="accent" label={`Pay ${formatMoney(booking.totalAmount)}`} onPress={() => openBooking(booking)} />
        </View>
      ) : null}
    </View>
  );
}

/** One of a shopper's bookings: when it is, who with, and the step that waits on them. */
export const BookingRow = memo(function BookingRow({ booking }: { booking: Booking }) {
  const toConfirm = booking.awaitingConfirmation && !booking.isSelfBooking;
  const toReview = !toConfirm && booking.status === "completed" && !booking.hasReview && !booking.isSelfBooking;
  const open = isBookingOpen(booking.status);
  return (
    <View style={styles.row}>
      <Press sink={0.99} onPress={() => openBooking(booking)} accessibilityLabel={spoken(booking)} style={styles.main}>
        <DateTile booking={booking} />
        <View style={styles.words}>
          <Txt variant="label" numberOfLines={2}>
            {booking.serviceTitle ?? `Booking ${booking.bookingNumber}`}
          </Txt>
          <Txt variant="small" color="muted" numberOfLines={2}>
            {[open ? bookingWhen(booking).text : null, booking.providerName ?? booking.bookingNumber].filter(Boolean).join(", ")}
          </Txt>
          <View style={styles.foot}>
            <Txt variant="caption" weight="medium" style={styles.status}>
              {bookingStatusLabel(booking.status, "customer")}
            </Txt>
            <Txt variant="label" weight="bold" tabular>
              {booking.totalAmount > 0 ? formatMoney(booking.totalAmount) : "Free"}
            </Txt>
          </View>
        </View>
      </Press>
      {mustPay(booking) || toConfirm || toReview ? (
        <Button
          size="sm"
          variant={toReview ? "outline" : "accent"}
          label={toConfirm ? "Confirm the work is done" : toReview ? "Leave a review" : `Pay ${formatMoney(booking.totalAmount)}`}
          onPress={() => openBooking(booking)}
          style={styles.step}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12, gap: 12 },
  cardBody: { gap: 12 },
  row: { paddingVertical: 9, gap: 10 },
  main: { flexDirection: "row", alignItems: "center", gap: 12 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  foot: { flexDirection: "row", alignItems: "baseline", gap: 10 },
  status: { flex: 1 },
  step: { alignSelf: "flex-start", marginLeft: 64 },
});
