import OrderCard from "@/components/cards/OrderCard";
import { SignInState } from "@/components/orders/SignInState";
import { Button, Chip, ChipRow, EmptyState, ErrorState, Notice, ScreenHeader, Skeleton, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useOrders } from "@/hooks/useOrders";
import { useResponsive } from "@/styles/responsive";
import type { Order } from "@/types/order";
import { goBackOr } from "@/utils/navigation";
import { isOrderClosed, isOrderDelivered, isOrderLive } from "@/utils/orderState";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PAST = {
  all: { label: "All", keep: (order: Order) => !isOrderLive(order) },
  delivered: { label: "Delivered", keep: isOrderDelivered },
  cancelled: { label: "Cancelled", keep: isOrderClosed },
} as const;
type PastName = keyof typeof PAST;
const NAMES = Object.keys(PAST) as PastName[];

/** Notifications and other screens link here with `tab`. What is on its way is always on top. */
const asked = (tab?: string): PastName => (NAMES.includes(tab as PastName) ? (tab as PastName) : "all");

export default function OrdersScreen() {
  const { colors } = useTheme();
  const { user, isHydrating } = useAuth();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [show, setShow] = useState<PastName>(() => asked(tab));
  const [pulled, setPulled] = useState(false);
  const { orders, isLoadingOrders, ordersError, refreshOrders } = useOrders();

  const live = useMemo(() => orders.filter(isOrderLive), [orders]);
  const past = useMemo(() => orders.filter(PAST[show].keep), [orders, show]);
  const bothKinds = orders.some(isOrderDelivered) && orders.some(isOrderClosed);
  const refresh = async () => {
    setPulled(true);
    await refreshOrders();
    setPulled(false);
  };

  let body: React.ReactNode;
  if (!user && !isHydrating) {
    body = <SignInState icon="package" title="Log in to see your orders" message="Follow every delivery, get receipts and start returns from your account." />;
  } else if (!orders.length && (isLoadingOrders || !user)) {
    body = (
      <View style={[styles.loading, { paddingHorizontal: horizontalPadding }]} accessible accessibilityLabel="Loading your orders">
        <Skeleton height={36} />
        <Skeleton height={236} />
        <Skeleton height={236} />
      </View>
    );
  } else if (!orders.length && ordersError) {
    body = <ErrorState title="We couldn't load your orders" message="Check your connection and try again." onRetry={() => void refresh()} retrying={pulled} />;
  } else {
    body = (
      <FlatList
        data={past}
        keyExtractor={(order) => order.id}
        renderItem={({ item }) => <OrderCard order={item} />}
        contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 32 }}
        initialNumToRender={8}
        windowSize={7}
        refreshControl={<RefreshControl refreshing={pulled} onRefresh={() => void refresh()} tintColor={colors.muted} />}
        ListHeaderComponent={
          <View style={styles.head}>
            <Txt variant="title">Your orders</Txt>
            {ordersError ? (
              <Notice
                tone="warning"
                message="We couldn't refresh your orders, so these may be out of date."
                action={<Button size="sm" variant="outline" label="Try again" loading={isLoadingOrders} onPress={() => void refreshOrders()} style={styles.retry} />}
              />
            ) : null}
            {live.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
            {live.length && live.length < orders.length ? (
              <Txt variant="heading" style={styles.before}>
                Before
              </Txt>
            ) : null}
            {bothKinds ? (
              <ChipRow inset={0} style={styles.chips}>
                {NAMES.map((name) => (
                  <Chip key={name} label={PAST[name].label} selected={show === name} onPress={() => setShow(name)} />
                ))}
              </ChipRow>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          orders.length ? undefined : (
            <EmptyState
              icon="package"
              title="No orders yet"
              message="What you buy shows up here, and you can follow it to your door."
              action={{ label: "Start shopping", onPress: () => router.push("/(root)/(tabs)/category" as Href) }}
            />
          )
        }
      />
    );
  }

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" as Href })} />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  loading: { gap: 14, paddingTop: 8 },
  head: { gap: 14, paddingTop: 4, paddingBottom: 8 },
  before: { marginTop: 18 },
  chips: { flexGrow: 0 },
  retry: { alignSelf: "flex-start", marginTop: 8 },
});
