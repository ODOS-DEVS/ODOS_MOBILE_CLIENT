import { FormPart } from "@/components/services/FormPart";
import { formatMoney, Icon, ListRow, Media, RowGroup, Txt, type IconName } from "@/components/ui";
import { Line } from "@/components/vendor/orders/Panel";
import { useTheme } from "@/context/ThemeContext";
import type { Booking, Party } from "@/types/service";
import { DISPUTE_REASONS } from "@/utils/bookingDisputes";
import { dayLabel, fromDay, isoDay, timeLabel } from "@/utils/bookingDays";
import { onDayAt } from "@/utils/orderDates";
import { bookingStatusLabel, placeLabel, TIME_WINDOWS } from "@/utils/serviceBookings";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** "Tomorrow, 14:00", or the day that was asked for when no time is fixed. */
export function bookingWhen(booking: Booking): { text: string; asked: boolean } {
  if (booking.scheduledStartAt) return { text: `${dayLabel(isoDay(new Date(booking.scheduledStartAt)))}, ${timeLabel(booking.scheduledStartAt)}`, asked: false };
  if (!booking.preferredDate) return { text: "Time to be agreed", asked: false };
  const day = fromDay(booking.preferredDate.slice(0, 10)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long" });
  const part = TIME_WINDOWS.find((option) => option.value === booking.preferredTimeWindow)?.label.toLowerCase();
  return { text: part ? `${day}, ${part}` : day, asked: true };
}

/** People often type the town into the address as well, so it is only added when it isn't there. */
export const bookingAddress = ({ locationAddress: address, locationCity: city }: Pick<Booking, "locationAddress" | "locationCity">) =>
  (city && address?.toLowerCase().includes(city.toLowerCase()) ? [address] : [address, city]).filter(Boolean).join(", ");

/** What was agreed, the same for whoever did the booking and whoever does the work. */
export function BookingFacts({ booking, viewer }: { booking: Booking; viewer: Party }) {
  const { colors } = useTheme();
  const when = bookingWhen(booking);
  const where = bookingAddress(booking);
  const place = viewer === "provider" && booking.locationMode === "customer" ? "You go to them" : viewer === "provider" && booking.locationMode === "provider" ? "They come to you" : placeLabel(booking.locationMode);
  const person = booking.assignedMember;
  const facts: { icon: IconName; text: string; more?: string }[] = [
    {
      icon: "calendar-clock",
      text: when.text,
      more: when.asked ? (viewer === "customer" ? "You asked for this day. The provider confirms the exact time." : "The day they asked for. Agree the exact time with them.") : undefined,
    },
    ...(place || where ? [{ icon: "map-pin" as const, text: where || place!, more: where && place ? place : undefined }] : []),
    ...(booking.packageTitle ? [{ icon: "package" as const, text: booking.packageTitle, more: "Package" }] : []),
    ...(booking.quotationReference ? [{ icon: "file-text" as const, text: booking.quotationReference, more: "The quote it came from" }] : []),
    ...(booking.customerNote ? [{ icon: "message-square" as const, text: booking.customerNote, more: viewer === "customer" ? "What you told them" : "What they told you" }] : []),
  ];
  return (
    <FormPart title="Details">
      <RowGroup>
        {person ? (
          <View style={styles.fact}>
            <Media source={person.avatarUrl} name={person.fullName} width={40} style={styles.face} />
            <View style={styles.words}>
              <Txt variant="label">{person.fullName}</Txt>
              <Txt variant="small" color="muted">
                {person.roleTitle ? `${person.roleTitle}, doing this job` : "Doing this job"}
              </Txt>
            </View>
          </View>
        ) : null}
        {facts.map((fact, index) => (
          <View key={fact.icon} style={[styles.fact, index || person ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
            <Icon name={fact.icon} size={18} color={colors.muted} />
            <View style={styles.words}>
              <Txt variant="label" selectable>
                {fact.text}
              </Txt>
              {fact.more ? (
                <Txt variant="small" color="muted">
                  {fact.more}
                </Txt>
              ) : null}
            </View>
          </View>
        ))}
      </RowGroup>
    </FormPart>
  );
}

export function BookingMoney({ booking, viewer }: { booking: Booking; viewer: Party }) {
  const live = ["confirmed", "in_progress", "disputed"].includes(booking.status);
  const ended = ["cancelled", "declined", "expired"].includes(booking.status);
  return (
    <FormPart title={viewer === "customer" ? "Price" : "Money"}>
      <RowGroup style={styles.lines}>
        <Line label="Service" value={formatMoney(booking.baseAmount)} />
        {booking.addons.map((line) => (
          <Line key={line.title} label={line.quantity > 1 ? `${line.title}, ${line.quantity}` : line.title} value={formatMoney(line.lineTotal)} />
        ))}
        {!booking.addons.length && booking.addonsAmount > 0 ? <Line label="Extras" value={formatMoney(booking.addonsAmount)} /> : null}
        <Line strong label={viewer === "customer" ? "Total" : "The customer pays"} value={formatMoney(booking.totalAmount)} />
        {viewer === "provider" && booking.providerNetAmount !== null && !ended ? <Line strong tone="success" label="You earn" value={formatMoney(booking.providerNetAmount)} /> : null}
        {viewer === "customer" && booking.amountPaid > 0 && !ended ? (
          <Txt variant="small" color="muted">
            {live ? `${formatMoney(booking.amountPaid)} paid and held by ODOS.` : `${formatMoney(booking.amountPaid)} paid.`}
          </Txt>
        ) : null}
      </RowGroup>
    </FormPart>
  );
}

/** The API's note on a dispute ends in its code for the reason. */
const plainNote = (note: string) =>
  note.replace(/: ([a-z_]+)$/, (whole, code: string) => {
    const reason = DISPUTE_REASONS.find((option) => option.value === code)?.label;
    return reason ? `. ${reason}.` : whole;
  });

/** Every step so far, newest first, with whatever was said at the time. Folded until someone asks. */
export function BookingHistory({ booking, viewer }: { booking: Booking; viewer: Party }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  if (!booking.history.length) return null;
  const by = (role: string) => (role === viewer ? "by you" : role === "customer" ? "by the customer" : role === "provider" ? "by the provider" : role === "admin" ? "by ODOS" : null);
  return (
    <RowGroup>
      <ListRow icon={open ? "chevron-up" : "clock"} title={open ? "Hide history" : "Booking history"} trailing={open ? <View /> : undefined} onPress={() => setOpen(!open)} />
      {open ? (
        <View style={styles.events}>
          {[...booking.history].reverse().map((event, index) => (
            <View key={`${event.createdAt}-${event.toStatus}`} style={styles.event}>
              <View style={[styles.dot, { backgroundColor: index ? colors.line : colors.foreground }]} />
              <View style={styles.words}>
                <Txt variant="label">{bookingStatusLabel(event.toStatus, viewer)}</Txt>
                <Txt variant="small" color="muted">
                  {[onDayAt(event.createdAt), by(event.actorRole)].filter(Boolean).join(", ")}
                </Txt>
                {event.note ? <Txt variant="small">{plainNote(event.note)}</Txt> : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </RowGroup>
  );
}

const styles = StyleSheet.create({
  fact: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 11 },
  face: { width: 40, height: 40, borderRadius: 20 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  lines: { gap: 8, padding: 14 },
  events: { gap: 14, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 16 },
  event: { flexDirection: "row", gap: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
});
