import { SignInState } from "@/components/orders/SignInState";
import { BookingRow, NextBooking } from "@/components/services/BookingRow";
import { loadQuotes, QUOTES_KEY } from "@/components/services/QuoteScreen";
import { EmptyState, ErrorState, ListRow, RowGroup, RowSkeleton, ScreenHeader, Segmented, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { fetchMyBookings } from "@/services/serviceMarketplaceService";
import { useResponsive } from "@/styles/responsive";
import type { Booking } from "@/types/service";
import { isBookingOpen, isQuotationOpen } from "@/utils/serviceBookings";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const startOf = (booking: Booking) => Date.parse(booking.scheduledStartAt ?? booking.preferredDate ?? booking.createdAt) || 0;
/** Waiting on the shopper first, then the soonest. */
const urgency = (booking: Booking) => (booking.status === "pending_payment" ? 0 : 1);

export default function MyBookingsScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { bottom } = useSafeAreaInsets();
  const { user, isHydrating } = useAuth();
  const { data, error, isLoading, isRefreshing, refresh } = useSellerQuery("my-bookings", fetchMyBookings);
  const [chosen, setChosen] = useState<"open" | "past" | null>(null);

  const { open, past } = useMemo(() => {
    const rows = data ?? [];
    return {
      open: rows.filter((row) => isBookingOpen(row.status)).sort((a, b) => urgency(a) - urgency(b) || startOf(a) - startOf(b)),
      past: rows.filter((row) => !isBookingOpen(row.status)).sort((a, b) => startOf(b) - startOf(a)),
    };
  }, [data]);
  const tab = chosen ?? (open.length || !past.length ? "open" : "past");
  // The first one upcoming is the poster, so the rows start after it.
  const rows = tab === "open" ? open.slice(1) : past;
  const quotes = useSellerQuery(QUOTES_KEY.customer, loadQuotes("customer"));
  const toAnswer = (quotes.data ?? []).filter((quote) => isQuotationOpen(quote.status) && quote.canAccept).length;
  const quotesRow = (
    <RowGroup soft>
      <ListRow
        icon="message-square"
        title="Your quotes"
        badge={toAnswer ? { label: `${toAnswer} to answer`, tone: "warning" } : undefined}
        onPress={() => router.push("/(root)/screens/services/quotes" as never)}
      />
    </RowGroup>
  );
  const browse = () => router.push("/(root)/screens/services");

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader />
      {!user && !isHydrating ? (
        <SignInState icon="calendar-check" title="Log in to see your bookings" message="Every service you book on ODOS is kept in your account." />
      ) : error && !data ? (
        <ErrorState error={error} title="We couldn’t load your bookings" retrying={isRefreshing} onRetry={() => void refresh()} />
      ) : isLoading || !data ? (
        <View accessibilityLabel="Loading bookings" style={styles.loading}>
          <Skeleton height={36} width="55%" />
          <Skeleton height={190} round={radius.xl} />
          <RowSkeleton />
          <RowSkeleton />
        </View>
      ) : !data.length ? (
        <>
          <EmptyState
            icon="wrench"
            title="No service bookings yet"
            message="When you book a professional on ODOS, it shows up here with its payment status."
            action={{ label: "Find someone", onPress: browse }}
          />
          <View style={{ paddingHorizontal: horizontalPadding }}>{quotesRow}</View>
        </>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.id}
          refreshControl={<RefreshControl refreshing={isRefreshing} tintColor={colors.muted} onRefresh={() => void refresh()} />}
          contentContainerStyle={[styles.list, { paddingHorizontal: horizontalPadding, paddingBottom: bottom + 40 }]}
          ListHeaderComponent={
            <View style={styles.head}>
              <Txt variant="title">Your bookings</Txt>
              <Segmented
                options={[
                  { value: "open", label: "Upcoming", count: open.length || undefined },
                  { value: "past", label: "Past" },
                ]}
                value={tab}
                onChange={setChosen}
              />
              {tab === "open" && open.length ? <NextBooking booking={open[0]} /> : null}
            </View>
          }
          renderItem={({ item }) => <BookingRow booking={item} />}
          ListFooterComponent={<View style={styles.foot}>{quotesRow}</View>}
          ListEmptyComponent={
            tab === "open" && open.length ? undefined : tab === "open" ? (
              <EmptyState compact icon="calendar" title="Nothing coming up" message="Your finished bookings are under Past." action={{ label: "Find someone", variant: "outline", onPress: browse }} />
            ) : (
              <EmptyState compact icon="calendar" title="No past bookings" message="Finished and cancelled bookings are kept here." />
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { padding: 20, gap: 18 },
  list: { width: "100%", maxWidth: 720, alignSelf: "center" },
  head: { gap: 18, paddingTop: 4, paddingBottom: 10 },
  foot: { paddingTop: 20 },
});
