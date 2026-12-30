import { bookingWhen } from "@/components/services/BookingFacts";
import { DateTile } from "@/components/services/DateTile";
import { bookingCloth, StatePanel } from "@/components/services/StatePanel";
import { Button, formatMoney, Press, Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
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

/** The booking that matters most right now, as a poster. */
export function NextBooking({ booking }: { booking: Booking }) {
  const left = mustPay(booking) ? timeLeft(booking.paymentDeadlineAt) : null;
  const tone = bookingCloth(booking, "customer");
  return (
    <Press sink={0.98} onPress={() => openBooking(booking)} accessibilityLabel={`${spoken(booking)}${left ? `, ${left} left to pay` : ""}`}>
      <StatePanel
        tone={tone}
        over={bookingStatusLabel(booking.status, "customer")}
        title={bookingWhen(booking).text}
        body={[booking.serviceTitle, booking.providerName ? `with ${booking.providerName}` : null].filter(Boolean).join(" ")}
      >
        {mustPay(booking) ? (
          <View style={styles.pay}>
            <View style={[styles.pill, { backgroundColor: cloth.night.fill }]}>
              <Txt weight="bold" style={{ color: cloth.night.ink }}>{`Pay ${formatMoney(booking.totalAmount)}`}</Txt>
            </View>
            {left ? (
              <Txt variant="label" style={{ color: cloth.maize.ink }}>
                {`${left} left`}
              </Txt>
            ) : null}
          </View>
        ) : null}
      </StatePanel>
    </Press>
  );
}

/** One of a shopper's bookings: when it is, who with, and the step that waits on them. */
export const BookingRow = memo(function BookingRow({ booking }: { booking: Booking }) {
  const toReview = booking.status === "completed" && !booking.hasReview && !booking.isSelfBooking;
  const open = isBookingOpen(booking.status);
  return (
    <View style={styles.row}>
      <Press sink={0.98} onPress={() => openBooking(booking)} accessibilityLabel={spoken(booking)} style={styles.main}>
        <DateTile booking={booking} viewer="customer" />
        <View style={styles.words}>
          <Txt weight="bold" numberOfLines={2}>
            {booking.serviceTitle ?? `Booking ${booking.bookingNumber}`}
          </Txt>
          <Txt variant="small" color="muted" numberOfLines={1}>
            {[booking.providerName ?? booking.bookingNumber, open ? bookingWhen(booking).text : null].filter(Boolean).join(", ")}
          </Txt>
          <Txt variant="label" numberOfLines={1}>
            {bookingStatusLabel(booking.status, "customer")}
          </Txt>
        </View>
        <Txt weight="bold" tabular>
          {formatMoney(booking.totalAmount)}
        </Txt>
      </Press>
      {mustPay(booking) || toReview ? (
        <Button
          size="sm"
          variant={toReview ? "outline" : "primary"}
          label={toReview ? (booking.amountPaid > 0 ? "Confirm or review" : "Say how it went") : `Pay ${formatMoney(booking.totalAmount)}`}
          onPress={() => openBooking(booking)}
          style={styles.step}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  pay: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 14 },
  pill: { minHeight: 48, justifyContent: "center", borderRadius: radius.full, paddingHorizontal: 22, paddingVertical: 10 },
  row: { paddingVertical: 11, gap: 12 },
  main: { flexDirection: "row", alignItems: "center", gap: 14 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  step: { alignSelf: "flex-start", marginLeft: 80 },
});
