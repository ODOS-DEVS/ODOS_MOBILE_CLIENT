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
import { orderView } from "@/utils/orderView";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const VIEWS = {
  all: { label: "All", keep: () => true, empty: "No orders yet", hint: "What you buy shows up here, with its delivery." },
  active: { label: "In progress", keep: isOrderLive, empty: "Nothing in progress", hint: "Orders on their way to you show up here." },
  delivered: { label: "Delivered", keep: isOrderDelivered, empty: "No delivered orders yet", hint: "Once an order arrives, you can review or return it here." },
  cancelled: { label: "Cancelled", keep: isOrderClosed, empty: "No cancelled orders", hint: "Orders that were cancelled or never paid show up here." },
} as const satisfies Record<string, { label: string; keep: (order: Order) => boolean; empty: string; hint: string }>;
type ViewName = keyof typeof VIEWS;
const NAMES = Object.keys(VIEWS) as ViewName[];

/** Notifications and other screens link here with `tab`; "processing" is what older links say. */
const asked = (tab?: string): ViewName =>
  tab === "processing" ? "active" : NAMES.includes(tab as ViewName) ? (tab as ViewName) : "all";

const openOrder = (order: Order) =>
  router.push({ pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId: order.id } });

export default function OrdersScreen() {
  const { colors } = useTheme();
  const { user, isHydrating } = useAuth();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [view, setView] = useState<ViewName>(() => asked(tab));
  const [pulled, setPulled] = useState(false);
  const { orders, isLoadingOrders, ordersError, refreshOrders } = useOrders();

  const shown = useMemo(() => orders.filter(VIEWS[view].keep), [orders, view]);
  const refresh = async () => {
    setPulled(true);
    await refreshOrders();
    setPulled(false);
  };

  let body: React.ReactNode;
  if (!user && !isHydrating) {
    body = <SignInState icon="package" title="Log in to see your orders" message="Track every delivery, get receipts and start returns from your account." />;
  } else if (!orders.length && (isLoadingOrders || !user)) {
    body = (
      <View style={[styles.list, { paddingHorizontal: horizontalPadding }]} accessible accessibilityLabel="Loading your orders">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} height={142} />
        ))}
      </View>
    );
  } else if (!orders.length && ordersError) {
    body = <ErrorState title="We couldn't load your orders" message="Check your connection and try again." onRetry={() => void refresh()} retrying={pulled} />;
  } else {
    body = (
      <>
        <ChipRow inset={horizontalPadding} style={styles.views}>
          {NAMES.map((name) => (
            <Chip key={name} label={VIEWS[name].label} selected={view === name} onPress={() => setView(name)} />
          ))}
        </ChipRow>
        <FlatList
          // A new view starts at its top.
          key={view}
          data={shown}
          keyExtractor={(order) => order.id}
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              onPress={() => openOrder(item)}
              onTrack={orderView(item).status === "out_for_delivery" && isOrderLive(item) ? () => openOrder(item) : undefined}
            />
          )}
          contentContainerStyle={[styles.list, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 24 }]}
          initialNumToRender={6}
          windowSize={7}
          refreshControl={<RefreshControl refreshing={pulled} onRefresh={() => void refresh()} tintColor={colors.muted} />}
          ListHeaderComponent={
            ordersError ? (
              <Notice
                tone="warning"
                message="We couldn't refresh your orders, so these may be out of date."
                action={<Button size="sm" variant="outline" label="Try again" loading={isLoadingOrders} onPress={() => void refreshOrders()} style={styles.retry} />}
              />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              icon="package"
              title={VIEWS[view].empty}
              message={VIEWS[view].hint}
              action={
                orders.length
                  ? { label: "See all orders", onPress: () => setView("all"), variant: "outline" }
                  : { label: "Start shopping", onPress: () => router.push("/(root)/(tabs)/category" as Href) }
              }
            />
          }
        />
      </>
    );
  }

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Your orders" onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" as Href })} />
      {user ? (
        <Txt variant="label" weight="regular" color="muted" style={{ paddingHorizontal: horizontalPadding }}>
          Track each vendor&apos;s package from one place.
        </Txt>
      ) : null}
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  views: { flexGrow: 0, flexShrink: 0, marginTop: 12 },
  list: { gap: 12, paddingTop: 16 },
  retry: { alignSelf: "flex-start", marginTop: 8 },
});
