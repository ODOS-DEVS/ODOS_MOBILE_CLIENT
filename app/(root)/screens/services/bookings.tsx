import { SignInState } from "@/components/orders/SignInState";
import { BookingRow } from "@/components/services/BookingRow";
import { Button, EmptyState, ErrorState, RowSkeleton, ScreenHeader, Segmented, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { fetchMyBookings } from "@/services/serviceMarketplaceService";
import { useResponsive } from "@/styles/responsive";
import type { Booking } from "@/types/service";
import { isBookingOpen } from "@/utils/serviceBookings";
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
  const rows = tab === "open" ? open : past;
  const browse = () => router.push("/(root)/screens/services");

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="My bookings" actions={user ? <Button size="sm" variant="ghost" label="My quotes" onPress={() => router.push("/(root)/screens/services/quotes" as never)} /> : null} />
      {!user && !isHydrating ? (
        <SignInState icon="calendar-check" title="Log in to see your bookings" message="Every service you book on ODOS is kept in your account." />
      ) : error && !data ? (
        <ErrorState error={error} title="We couldn’t load your bookings" retrying={isRefreshing} onRetry={() => void refresh()} />
      ) : isLoading || !data ? (
        <View accessibilityLabel="Loading bookings" style={styles.loading}>
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </View>
      ) : !data.length ? (
        <EmptyState
          icon="wrench"
          title="No service bookings yet"
          message="When you book a professional on ODOS, it shows up here with its payment status."
          action={{ label: "Browse services", onPress: browse }}
        />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.id}
          refreshControl={<RefreshControl refreshing={isRefreshing} tintColor={colors.muted} onRefresh={() => void refresh()} />}
          contentContainerStyle={[styles.list, { paddingHorizontal: horizontalPadding, paddingBottom: bottom + 40 }]}
          ListHeaderComponent={
            <View style={styles.head}>
              <Segmented
                options={[
                  { value: "open", label: "Upcoming", count: open.length || undefined },
                  { value: "past", label: "Past" },
                ]}
                value={tab}
                onChange={setChosen}
              />
              {tab === "open" && open.length ? (
                <Txt variant="small" color="muted">
                  ODOS holds each payment until the work is confirmed.
                </Txt>
              ) : null}
            </View>
          }
          renderItem={({ item }) => <BookingRow booking={item} />}
          ListEmptyComponent={
            tab === "open" ? (
              <EmptyState compact icon="calendar" title="Nothing coming up" message="Your finished bookings are under Past." action={{ label: "Browse services", variant: "outline", onPress: browse }} />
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
  head: { gap: 12, paddingTop: 8 },
});
