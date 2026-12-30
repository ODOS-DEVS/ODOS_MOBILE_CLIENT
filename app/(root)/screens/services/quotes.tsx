import { SignInState } from "@/components/orders/SignInState";
import { QuoteRow } from "@/components/services/QuoteRow";
import { loadQuotes, QUOTES_KEY } from "@/components/services/QuoteScreen";
import { EmptyState, ErrorState, RowSkeleton, ScreenHeader, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useResponsive } from "@/styles/responsive";
import type { Quotation } from "@/types/service";
import { isQuotationOpen } from "@/utils/serviceBookings";
import { router } from "expo-router";
import React, { useMemo } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Prices to answer, then requests still waiting, then the rest. */
const rank = (quotation: Quotation) => (!isQuotationOpen(quotation.status) ? 2 : quotation.canAccept ? 0 : 1);

export default function MyQuotesScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { bottom } = useSafeAreaInsets();
  const { user, isHydrating } = useAuth();
  const { data, error, isLoading, isRefreshing, refresh } = useSellerQuery(QUOTES_KEY.customer, loadQuotes("customer"));
  const quotes = useMemo(() => [...(data ?? [])].sort((a, b) => rank(a) - rank(b) || Date.parse(b.createdAt) - Date.parse(a.createdAt)), [data]);
  const waiting = quotes.filter((quotation) => rank(quotation) === 0).length;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader />
      {!user && !isHydrating ? (
        <SignInState icon="file-text" title="Log in to see your quotes" message="Prices providers send you are kept in your ODOS account." />
      ) : error && !data ? (
        <ErrorState error={error} title="We couldn’t load your quotes" retrying={isRefreshing} onRetry={() => void refresh()} />
      ) : isLoading || !data ? (
        <View accessibilityLabel="Loading quotes" style={styles.loading}>
          <RowSkeleton />
          <RowSkeleton />
        </View>
      ) : (
        <FlatList
          data={quotes}
          keyExtractor={(quotation) => quotation.id}
          refreshControl={<RefreshControl refreshing={isRefreshing} tintColor={colors.muted} onRefresh={() => void refresh()} />}
          contentContainerStyle={[styles.list, { paddingHorizontal: horizontalPadding, paddingBottom: bottom + 40 }]}
          ListHeaderComponent={
            quotes.length ? (
              <View style={styles.head}>
                <Txt variant="title">Your quotes</Txt>
                <Txt color="muted">
                  {waiting ? `${waiting} ${waiting === 1 ? "price is" : "prices are"} waiting for your answer.` : "Prices you asked for. Accept one and it becomes a booking."}
                </Txt>
              </View>
            ) : undefined
          }
          renderItem={({ item }) => <QuoteRow quotation={item} viewer="customer" />}
          ListEmptyComponent={
            <EmptyState
              icon="file-text"
              title="No quotes yet"
              message="Some services are priced per job. Ask a provider what yours would cost and their answer shows up here."
              action={{ label: "Find someone", onPress: () => router.push("/(root)/screens/services") }}
            />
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
  head: { gap: 4, paddingTop: 4, paddingBottom: 14 },
});
