import { formatMoney, Icon, Media, Txt, type IconName } from "@/components/ui";
import { Line, Panel } from "@/components/vendor/orders/Panel";
import { useTheme } from "@/context/ThemeContext";
import type { Booking, Party } from "@/types/service";
import { DISPUTE_REASONS } from "@/utils/bookingDisputes";
import { fromDay, whenLabel } from "@/utils/bookingDays";
import { onDayAt } from "@/utils/orderDates";
import { bookingStatusLabel, placeLabel, TIME_WINDOWS } from "@/utils/serviceBookings";
import React from "react";
import { StyleSheet, View } from "react-native";

export function bookingWhen(booking: Booking): { text: string; asked: boolean } {
  if (booking.scheduledStartAt) return { text: whenLabel(booking.scheduledStartAt), asked: false };
  if (!booking.preferredDate) return { text: "Time to be agreed", asked: false };
  const day = fromDay(booking.preferredDate.slice(0, 10)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long" });
  const part = TIME_WINDOWS.find((option) => option.value === booking.preferredTimeWindow)?.label.toLowerCase();
  return { text: part ? `${day}, ${part}` : day, asked: true };
}

/** What was agreed, the same for whoever did the booking and whoever does the work. */
export function BookingFacts({ booking, viewer }: { booking: Booking; viewer: Party }) {
  const { colors } = useTheme();
  const when = bookingWhen(booking);
  const where = [booking.locationAddress, booking.locationCity].filter(Boolean).join(", ");
  const place = viewer === "provider" && booking.locationMode === "customer" ? "You go to them" : viewer === "provider" && booking.locationMode === "provider" ? "They come to you" : placeLabel(booking.locationMode);
  const person = booking.assignedMember;
  const facts: { icon: IconName; label: string; text: string; more?: string }[] = [
    {
      icon: "calendar-clock",
      label: "When",
      text: when.text,
      more: when.asked ? (viewer === "customer" ? "You asked for this day. The provider confirms the exact time." : "The day they asked for. Agree the exact time with them.") : undefined,
    },
    ...(place || where ? [{ icon: "map-pin" as const, label: "Where", text: where || place!, more: where && place ? place : undefined }] : []),
    ...(booking.packageTitle ? [{ icon: "package" as const, label: "Package", text: booking.packageTitle }] : []),
    ...(booking.quotationReference ? [{ icon: "file-text" as const, label: "From a quote", text: booking.quotationReference }] : []),
    ...(booking.customerNote ? [{ icon: "message-square" as const, label: viewer === "customer" ? "What you told them" : "What they told you", text: booking.customerNote }] : []),
  ];
  return (
    <Panel title="Details">
      {facts.map((fact) => (
        <View key={fact.label} style={styles.fact}>
          <Icon name={fact.icon} size={20} color={colors.muted} style={styles.icon} />
          <View style={styles.words}>
            <Txt variant="small" color="muted">
              {fact.label}
            </Txt>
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
      {person ? (
        <View style={styles.fact}>
          <Media source={person.avatarUrl} name={person.fullName} width={40} style={styles.face} />
          <View style={styles.words}>
            <Txt variant="small" color="muted">
              Who is going
            </Txt>
            <Txt variant="label">{person.fullName}</Txt>
            {person.roleTitle ? (
              <Txt variant="small" color="muted">
                {person.roleTitle}
              </Txt>
            ) : null}
          </View>
        </View>
      ) : null}
    </Panel>
  );
}

export function BookingMoney({ booking, viewer }: { booking: Booking; viewer: Party }) {
  const live = ["confirmed", "in_progress", "disputed"].includes(booking.status);
  const ended = ["cancelled", "declined", "expired"].includes(booking.status);
  return (
    <Panel title={viewer === "customer" ? "Price" : "Money"}>
      <View style={styles.lines}>
        <Line label="Service" value={formatMoney(booking.baseAmount)} />
        {booking.addons.map((line) => (
          <Line key={line.title} label={line.quantity > 1 ? `${line.title}, ${line.quantity}` : line.title} value={formatMoney(line.lineTotal)} />
        ))}
        {!booking.addons.length && booking.addonsAmount > 0 ? <Line label="Extras" value={formatMoney(booking.addonsAmount)} /> : null}
        <Line strong label={viewer === "customer" ? "Total" : "The customer pays"} value={formatMoney(booking.totalAmount)} />
        {viewer === "provider" && booking.providerNetAmount !== null && !ended ? <Line strong tone="success" label="You earn" value={formatMoney(booking.providerNetAmount)} /> : null}
      </View>
      {viewer === "customer" && booking.amountPaid > 0 && !ended ? (
        <Txt variant="small" color="muted">
          {live ? `${formatMoney(booking.amountPaid)} paid and held by ODOS.` : `${formatMoney(booking.amountPaid)} paid.`}
        </Txt>
      ) : null}
    </Panel>
  );
}

/** The API's note on a dispute ends in its code for the reason. */
const plainNote = (note: string) =>
  note.replace(/: ([a-z_]+)$/, (whole, code: string) => {
    const reason = DISPUTE_REASONS.find((option) => option.value === code)?.label;
    return reason ? `. ${reason}.` : whole;
  });

/** Every step so far, newest first, with whatever was said at the time. */
export function BookingHistory({ booking, viewer }: { booking: Booking; viewer: Party }) {
  const { colors } = useTheme();
  if (!booking.history.length) return null;
  const by = (role: string) => (role === viewer ? "by you" : role === "customer" ? "by the customer" : role === "provider" ? "by the provider" : role === "admin" ? "by ODOS" : null);
  return (
    <Panel title="What has happened">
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
    </Panel>
  );
}

const styles = StyleSheet.create({
  fact: { flexDirection: "row", gap: 14 },
  icon: { marginTop: 2 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  face: { width: 40, height: 40, borderRadius: 20, marginLeft: -10 },
  lines: { gap: 10 },
  event: { flexDirection: "row", gap: 14 },
  dot: { width: 9, height: 9, borderRadius: 5, marginTop: 6 },
});
