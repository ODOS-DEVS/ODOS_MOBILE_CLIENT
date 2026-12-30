import { QUOTES_KEY, loadQuotes } from "@/components/services/QuoteScreen";
import { StatePanel } from "@/components/services/StatePanel";
import { isYourTurn, QuoteRow } from "@/components/services/QuoteRow";
import { Chip, ChipRow, EmptyState, ErrorState, formatMoney, Txt } from "@/components/ui";
import { SellerSkeleton, useSellerBottom } from "@/components/vendor/SellerScreen";
import { AssignSheet, RefuseSheet } from "@/components/vendor/services/BookingSheets";
import { ProviderBookingRow } from "@/components/vendor/services/ProviderBookingRow";
import { useBookingMoves } from "@/components/vendor/services/useBookingMoves";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { listProviderBookings } from "@/services/vendorServicesService";
import { useResponsive } from "@/styles/responsive";
import type { Booking, BookingStatus, Quotation } from "@/types/service";
import { dayLabel, isoDay } from "@/utils/bookingDays";
import { isBookingOpen, isQuotationOpen, sortOpenBookings } from "@/utils/serviceBookings";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, SectionList, StyleSheet, View } from "react-native";

type Queue = "open" | "quotes" | "closed";
const QUEUES: { value: Queue; label: string }[] = [
  { value: "open", label: "Jobs" },
  { value: "quotes", label: "Enquiries" },
  { value: "closed", label: "Closed" },
];
const EMPTY: Record<Queue, { title: string; message: string }> = {
  open: { title: "No jobs yet", message: "When someone books you, the job lands here with everything you need to do it." },
  quotes: { title: "No enquiries yet", message: "When a customer asks for a quote on one of your services, it appears here." },
  closed: { title: "Nothing closed yet", message: "Completed and cancelled bookings collect here." },
};
const readQueue = (value?: string): Queue => (value === "done" ? "closed" : (QUEUES.find((queue) => queue.value === value)?.value ?? "open"));

const openBooking = (booking: Booking) => router.push(`/vendor/bookings/${booking.id}` as never);

type Section = { title: string; data: (Booking | Quotation)[] };
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const dayOf = (booking: Booking) => (booking.scheduledStartAt ? isoDay(new Date(booking.scheduledStartAt)) : (booking.preferredDate?.slice(0, 10) ?? null));

/** Open work in the order it needs doing: answers owed, then a day at a time. */
function byDay(open: Booking[], today: string): Section[] {
  const groups = new Map<string, Booking[]>();
  for (const booking of open) {
    const day = dayOf(booking);
    const name =
      booking.status === "pending_provider" && !booking.isSelfBooking
        ? "Waiting for your answer"
        : booking.status === "disputed"
          ? "Needs sorting out"
          : booking.status === "in_progress"
            ? "Under way"
            : !day
              ? "Day to be agreed"
              : day < today
                ? "Not closed yet"
                : dayLabel(day);
    groups.set(name, [...(groups.get(name) ?? []), booking]);
  }
  return [...groups].map(([title, data]) => ({ title, data }));
}

/** A provider's work: requests to answer, jobs coming up, enquiries to price, and what is finished. */
export function BookingsList({ queueParam }: { queueParam?: string }) {
  const { colors } = useTheme();
  const bottom = useSellerBottom();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const [chosen, setChosen] = useState<{ param?: string; queue: Queue } | null>(null);
  const queue = chosen && chosen.param === queueParam ? chosen.queue : readQueue(queueParam);
  const bookings = useSellerQuery("provider-bookings", listProviderBookings);
  const quotes = useSellerQuery(QUOTES_KEY.provider, loadQuotes("provider"));
  const [refusing, setRefusing] = useState<{ booking: Booking; open: boolean } | null>(null);
  const [assigning, setAssigning] = useState<{ booking: Booking; open: boolean } | null>(null);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const { setData: setBookings, refresh: refreshBookings } = bookings;
  const replace = useCallback((next: Booking) => setBookings((rows) => rows?.map((row) => (row.id === next.id ? next : row))), [setBookings]);
  const { move, busy } = useBookingMoves(replace, useCallback(() => void refreshBookings(), [refreshBookings]));
  const step = useCallback((booking: Booking, to: BookingStatus) => void move(booking, to), [move]);
  const refuse = useCallback((booking: Booking) => setRefusing({ booking, open: true }), []);
  const assign = useCallback((booking: Booking) => setAssigning({ booking, open: true }), []);

  const open = useMemo(() => sortOpenBookings((bookings.data ?? []).filter((booking) => isBookingOpen(booking.status))), [bookings.data]);
  const closed = useMemo(
    () => (bookings.data ?? []).filter((booking) => !isBookingOpen(booking.status)).sort((a, b) => Date.parse(b.scheduledStartAt ?? b.createdAt) - Date.parse(a.scheduledStartAt ?? a.createdAt)),
    [bookings.data],
  );
  const enquiries = useMemo(
    () => [...(quotes.data ?? [])].sort((a, b) => Number(isQuotationOpen(b.status)) - Number(isQuotationOpen(a.status)) || Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [quotes.data],
  );
  const counts: Record<Queue, number | undefined> = {
    open: bookings.data ? open.length : undefined,
    quotes: quotes.data ? enquiries.filter((quote) => isYourTurn(quote, "provider")).length || undefined : undefined,
    closed: undefined,
  };

  const source = queue === "quotes" ? quotes : bookings;
  const today = isoDay(new Date(now));
  const sections = useMemo<Section[]>(() => {
    if (queue === "open") return byDay(open, today);
    const rows = queue === "quotes" ? enquiries : closed;
    return rows.length ? [{ title: "", data: rows }] : [];
  }, [closed, enquiries, open, queue, today]);

  // The day in one glance.
  const asking = open.filter((booking) => booking.status === "pending_provider" && !booking.isSelfBooking).length;
  const agreed = open.filter((booking) => booking.status === "confirmed" || booking.status === "in_progress");
  const onToday = agreed.filter((booking) => booking.status === "in_progress" || dayOf(booking) === today).length;
  const coming = agreed.reduce((sum, booking) => sum + (booking.providerNetAmount ?? 0), 0);
  const summary = (
    <View style={styles.head}>
      <StatePanel
        tone={asking ? "maize" : onToday ? "indigo" : "sky"}
        over={new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        title={onToday ? `${plural(onToday, "job", "jobs")} today` : asking ? `${plural(asking, "request", "requests")} to answer` : "Nothing on today"}
        body={[onToday && asking ? `${plural(asking, "request", "requests")} to answer.` : null, coming > 0 ? `${formatMoney(coming)} coming to you from booked work.` : null].filter(Boolean).join(" ") || undefined}
      />
    </View>
  );
  const frame = { width: "100%", maxWidth: contentMaxWidth, alignSelf: "center" } as const;

  return (
    <View style={styles.fill}>
      <View style={frame}>
        <ChipRow inset={horizontalPadding}>
          {QUEUES.map((option) => (
            <Chip key={option.value} label={option.label} count={counts[option.value]} selected={queue === option.value} onPress={() => setChosen({ param: queueParam, queue: option.value })} />
          ))}
        </ChipRow>
      </View>
      <SectionList
        key={queue}
        sections={sections}
        stickySectionHeadersEnabled={false}
        keyExtractor={(row) => row.id}
        style={styles.fill}
        contentContainerStyle={[frame, { paddingHorizontal: horizontalPadding, paddingBottom: bottom }]}
        extraData={busy}
        refreshControl={<RefreshControl refreshing={source.isRefreshing} tintColor={colors.muted} onRefresh={() => void Promise.all([bookings.refresh(), quotes.refresh()])} />}
        ListHeaderComponent={queue === "open" && open.length ? summary : undefined}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Txt variant="heading" style={styles.group}>
              {section.title}
            </Txt>
          ) : null
        }
        renderItem={({ item }) =>
          "reference" in item ? (
            <QuoteRow quotation={item} viewer="provider" />
          ) : (
            <ProviderBookingRow booking={item} now={now} busy={busy?.id === item.id} onOpen={openBooking} onMove={step} onAssign={assign} onRefuse={refuse} />
          )
        }
        ListEmptyComponent={
          source.data ? (
            <EmptyState icon={queue === "quotes" ? "file-text" : "calendar-check"} {...EMPTY[queue]} />
          ) : source.error ? (
            <ErrorState error={source.error} title={queue === "quotes" ? "We couldn’t load your enquiries" : "We couldn’t load your bookings"} retrying={source.isRefreshing} onRetry={() => void source.refresh()} />
          ) : (
            <SellerSkeleton rows={4} />
          )
        }
      />
      {refusing ? (
        <RefuseSheet
          open={refusing.open}
          onClose={() => setRefusing({ ...refusing, open: false })}
          booking={refusing.booking}
          to="declined"
          busy={busy?.to === "declined"}
          onSend={(note) => void move(refusing.booking, "declined", note).then(() => setRefusing({ ...refusing, open: false }))}
        />
      ) : null}
      {assigning ? <AssignSheet open={assigning.open} onClose={() => setAssigning({ ...assigning, open: false })} booking={assigning.booking} onAssigned={replace} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { paddingTop: 12 },
  group: { paddingTop: 26, paddingBottom: 12 },
});
