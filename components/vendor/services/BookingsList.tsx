import { QUOTES_KEY, loadQuotes } from "@/components/services/QuoteScreen";
import { QuoteRow } from "@/components/services/QuoteRow";
import { Chip, ChipRow, EmptyState, ErrorState, Txt } from "@/components/ui";
import { SellerSkeleton, useSellerBottom } from "@/components/vendor/SellerScreen";
import { AssignSheet } from "@/components/vendor/services/BookingSheets";
import { ProviderBookingRow } from "@/components/vendor/services/ProviderBookingRow";
import { useBookingMoves } from "@/components/vendor/services/useBookingMoves";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { listProviderBookings } from "@/services/vendorServicesService";
import { useResponsive } from "@/styles/responsive";
import type { Booking, BookingStatus, Quotation } from "@/types/service";
import { isBookingOpen, isQuotationOpen, sortOpenBookings } from "@/utils/serviceBookings";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

type Queue = "open" | "quotes" | "closed";
const QUEUES: { value: Queue; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "quotes", label: "Enquiries" },
  { value: "closed", label: "Closed" },
];
const EMPTY: Record<Queue, { title: string; message: string }> = {
  open: { title: "No open bookings", message: "New service bookings will appear here as customers book you." },
  quotes: { title: "No enquiries yet", message: "When a customer asks for a quote on one of your services, it appears here." },
  closed: { title: "Nothing closed yet", message: "Completed and cancelled bookings collect here." },
};
const readQueue = (value?: string): Queue => (value === "done" ? "closed" : (QUEUES.find((queue) => queue.value === value)?.value ?? "open"));

const openBooking = (booking: Booking) => router.push(`/vendor/bookings/${booking.id}` as never);

/** A provider's work: requests to answer, jobs coming up, enquiries to price, and what is finished. */
export function BookingsList({ queueParam }: { queueParam?: string }) {
  const { colors } = useTheme();
  const bottom = useSellerBottom();
  const { horizontalPadding, contentMaxWidth } = useResponsive();
  const [chosen, setChosen] = useState<{ param?: string; queue: Queue } | null>(null);
  const queue = chosen && chosen.param === queueParam ? chosen.queue : readQueue(queueParam);
  const bookings = useSellerQuery("provider-bookings", listProviderBookings);
  const quotes = useSellerQuery(QUOTES_KEY.provider, loadQuotes("provider"));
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
    quotes: quotes.data ? enquiries.filter((quote) => quote.status === "requested").length || undefined : undefined,
    closed: undefined,
  };

  const source = queue === "quotes" ? quotes : bookings;
  const rows: (Booking | Quotation)[] = queue === "quotes" ? enquiries : queue === "open" ? open : closed;
  const waiting = open.filter((booking) => booking.status === "pending_provider" && !booking.isSelfBooking).length;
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
      <FlatList
        key={queue}
        data={rows}
        keyExtractor={(row) => row.id}
        style={styles.fill}
        contentContainerStyle={[frame, { paddingHorizontal: horizontalPadding, paddingBottom: bottom }]}
        extraData={busy}
        refreshControl={<RefreshControl refreshing={source.isRefreshing} tintColor={colors.muted} onRefresh={() => void Promise.all([bookings.refresh(), quotes.refresh()])} />}
        ListHeaderComponent={
          queue === "open" && waiting ? (
            <Txt variant="label" weight="regular" color="muted" style={styles.head}>
              {`${waiting} ${waiting === 1 ? "customer is" : "customers are"} waiting for your answer.`}
            </Txt>
          ) : undefined
        }
        renderItem={({ item }) =>
          "reference" in item ? (
            <QuoteRow quotation={item} viewer="provider" />
          ) : (
            <ProviderBookingRow booking={item} now={now} busy={busy?.id === item.id} onOpen={openBooking} onMove={step} onAssign={assign} />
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
      {assigning ? <AssignSheet open={assigning.open} onClose={() => setAssigning({ ...assigning, open: false })} booking={assigning.booking} onAssigned={replace} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { paddingTop: 10 },
});
