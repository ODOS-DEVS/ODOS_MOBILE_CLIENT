import { CartShopGroup } from "@/components/cart/CartShopGroup";
import { UndoBar } from "@/components/cart/UndoBar";
import { useTabBarMetricsContext } from "@/components/navigation/TabBarMetricsContext";
import { PendingPaymentBanner } from "@/components/payment/PendingPaymentBanner";
import { BottomBar, Button, CardSkeleton, EmptyState, formatMoney, haptic, Notice, ScreenHeader, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useCart, type CartItem } from "@/context/CartContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useStores } from "@/hooks/useCommerce";
import { useDeliveryQuote } from "@/hooks/useDeliveryQuote";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useResponsive } from "@/styles/responsive";
import { cartSubtotal, groupLines, lineProblem } from "@/utils/cartLines";
import { matchGhanaRegion } from "@/utils/ghanaLocations";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

type Removed = { items: { line: CartItem; index: number }[]; message: string };

export default function CartScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { barTotalHeight } = useTabBarMetricsContext();
  const { user } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { selectedAddress } = useProfile();
  const { cart, cartItemCount, isSyncingCart, cartLoadError, refreshCart, setQuantity, removeItem, restoreItem } = useCart();
  const { stores, isLoading: storesLoading, error: storesError } = useStores({});
  const [removed, setRemoved] = useState<Removed | null>(null);
  const [isPulling, setIsPulling] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refreshCart();
    }, [refreshCart]),
  );

  const groups = useMemo(
    () =>
      groupLines(cart, new Map(stores.map((store) => [store.id, store])), { storesLoaded: !storesLoading && !storesError }).map((group) => ({
        ...group,
        unavailable: group.unavailable || Boolean(group.store?.isOnVacation),
      })),
    [cart, stores, storesError, storesLoading],
  );
  const closed = groups.filter((group) => group.unavailable);
  const orderable = groups.filter((group) => !group.unavailable).flatMap((group) => group.lines);
  // A line nobody can sell would make the server refuse to price the rest.
  const sellable = orderable.filter((line) => !line.gone && line.stock !== 0);
  const delivery = useDeliveryQuote({
    lines: sellable,
    region: selectedAddress ? matchGhanaRegion(selectedAddress.region) : null,
    city: selectedAddress?.city || null,
  });
  const quote = delivery.isCurrent ? delivery.quote : null;
  const shipping = quote?.shippingAmount ?? null;
  const total = cartSubtotal(sellable) + (shipping ?? 0);
  const stuck = orderable.filter((line) => lineProblem(line) || line.toChoose);

  const remove = (keys: string[], message: string) => {
    setRemoved({ items: cart.flatMap((line, index) => (keys.includes(line.key) ? [{ line, index }] : [])), message });
    keys.forEach((key) => void removeItem(key));
  };
  const undo = () => {
    haptic.tap();
    removed?.items.forEach(({ line, index }) => restoreItem(line, index));
    setRemoved(null);
  };

  const checkout = () => {
    if (requireAuth({ title: "Log in to check out", message: "Log in or create an account to place your order. Your cart stays as it is." })) {
      router.push({ pathname: "/(root)/screens/Checkout", params: { mode: "cart" } });
    }
  };

  const block =
    closed.length > 0
      ? closed.length === 1
        ? "One shop in your cart isn't taking orders. Remove its items to continue."
        : `${closed.length} shops in your cart aren't taking orders. Remove their items to continue.`
      : stuck.length > 0
        ? stuck.length === 1
          ? "One item needs a change before you can check out."
          : `${stuck.length} items need a change before you can check out.`
        : null;

  const bar = removed ? <UndoBar key={removed.items[0]?.line.key} message={removed.message} onUndo={undo} onDone={() => setRemoved(null)} /> : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader
        back={false}
        title="Cart"
        subtitle={cartItemCount > 0 ? `${cartItemCount} ${cartItemCount === 1 ? "item" : "items"} from ${groups.length} ${groups.length === 1 ? "shop" : "shops"}` : undefined}
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }, cart.length === 0 ? { paddingBottom: barTotalHeight } : null]}
        refreshControl={
          <RefreshControl
            refreshing={isPulling}
            onRefresh={() => {
              setIsPulling(true);
              void refreshCart().finally(() => setIsPulling(false));
            }}
            tintColor={colors.muted}
          />
        }
      >
        <PendingPaymentBanner />
        {cart.length === 0 ? (
          isSyncingCart && user ? (
            <View accessibilityLabel="Loading your cart" style={styles.loading}>
              <CardSkeleton />
            </View>
          ) : (
            <EmptyState
              icon="shopping-bag"
              title="Your cart is empty"
              message="Add items from any store. You can mix vendors and check out once."
              action={{ label: "Browse products", onPress: () => router.push("/(root)/screens/products") }}
            />
          )
        ) : (
          <>
            {cartLoadError ? (
              <Notice
                tone="warning"
                message="We couldn't check the latest prices and stock."
                action={<Button size="sm" variant="outline" label="Try again" loading={isSyncingCart} onPress={() => void refreshCart()} style={styles.retry} />}
              />
            ) : null}
            {groups.map((group) => (
              <CartShopGroup
                key={group.storeId ?? "unknown"}
                group={group}
                pkg={quote?.packages.find((pkg) => pkg.storeId === group.storeId)}
                delivery={delivery.failed ? "Shown at checkout" : "Calculating…"}
                onQuantity={setQuantity}
                onRemove={(key) => remove([key], `Removed ${group.lines.find((line) => line.key === key)?.title ?? "item"}`)}
                onRemoveAll={() => remove(group.lines.map((line) => line.key), `Removed everything from ${group.name}`)}
              />
            ))}
            <Txt variant="small" color="muted" align="center">
              {selectedAddress && shipping !== null
                ? `Delivery to ${selectedAddress.city}. You can change the address at checkout.`
                : "You pay once. Each vendor delivers their own package."}
            </Txt>
          </>
        )}
      </ScrollView>

      {cart.length > 0 ? (
        <View style={{ paddingBottom: barTotalHeight }}>
          {bar}
          <BottomBar
            style={styles.bar}
            note={
              block ? (
                <Txt variant="small" color="warning" accessibilityLiveRegion="polite">
                  {block}
                </Txt>
              ) : null
            }
          >
            <View style={styles.total}>
              <Txt variant="small" color="muted">
                {shipping === null ? "Total, before delivery" : "Total"}
              </Txt>
              <Txt variant="subheading" tabular numberOfLines={1} adjustsFontSizeToFit>
                {formatMoney(total)}
              </Txt>
            </View>
            <Button size="lg" variant="accent" label="Checkout" disabled={Boolean(block) || sellable.length === 0} onPress={checkout} style={styles.go} />
          </BottomBar>
        </View>
      ) : bar ? (
        <View style={{ paddingBottom: barTotalHeight }}>{bar}</View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: 14, paddingTop: 4, paddingBottom: 24, width: "100%", maxWidth: 720, alignSelf: "center" },
  loading: { paddingTop: 8 },
  retry: { alignSelf: "flex-start", marginTop: 6 },
  bar: { paddingBottom: 12 },
  total: { flex: 1, minWidth: 0 },
  go: { minWidth: 150 },
});
