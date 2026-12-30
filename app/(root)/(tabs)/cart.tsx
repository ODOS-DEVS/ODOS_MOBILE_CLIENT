import { CartShopGroup } from "@/components/cart/CartShopGroup";
import { UndoBar } from "@/components/cart/UndoBar";
import { useTabBarMetricsContext } from "@/components/navigation/TabBarMetricsContext";
import { PendingPaymentBanner } from "@/components/payment/PendingPaymentBanner";
import { BottomBar, Button, CardSkeleton, formatPrice, haptic, Icon, Notice, Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useCart, type CartItem } from "@/context/CartContext";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useStores } from "@/hooks/useCommerce";
import { useDeliveryQuote } from "@/hooks/useDeliveryQuote";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useResponsive } from "@/styles/responsive";
import { cartSubtotal, groupLines, lineProblem } from "@/utils/cartLines";
import { pinOf, visitsOf } from "@/utils/delivery";
import { matchGhanaRegion } from "@/utils/ghanaLocations";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Removed = { items: { line: CartItem; index: number }[]; message: string };

export default function CartScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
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
    pin: pinOf(selectedAddress),
  });
  const quote = delivery.isCurrent ? delivery.quote : null;
  // Without a place on the map there is no true price yet; checkout asks for it.
  const shipping = quote && !quote.needsPin ? quote.shippingAmount : null;
  const visits = quote ? visitsOf(quote.packages) : [];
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
        ? "One shop isn't taking orders. Remove its items to go on."
        : `${closed.length} shops aren't taking orders. Remove their items to go on.`
      : stuck.length > 0
        ? stuck.length === 1
          ? "One item needs a change before you can check out."
          : `${stuck.length} items need a change before you can check out.`
        : null;

  const bar = removed ? <UndoBar key={removed.items[0]?.line.key} message={removed.message} onUndo={undo} onDone={() => setRemoved(null)} /> : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingTop: insets.top + 12 }, cart.length === 0 ? { paddingBottom: barTotalHeight } : null]}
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
        <View>
          <Txt variant="title">Your cart</Txt>
          {cartItemCount > 0 ? (
            <Txt variant="label" color="muted">
              {`${cartItemCount} ${cartItemCount === 1 ? "item" : "items"} from ${groups.length} ${groups.length === 1 ? "shop" : "shops"}`}
            </Txt>
          ) : null}
        </View>
        <PendingPaymentBanner />
        {cart.length === 0 ? (
          isSyncingCart && user ? (
            <View accessibilityLabel="Loading your cart" style={styles.loading}>
              <CardSkeleton />
            </View>
          ) : (
            <View style={[styles.empty, { backgroundColor: cloth.maize.fill }]}>
              <Txt variant="hero" style={{ color: cloth.maize.ink }}>
                Nothing in the bag yet
              </Txt>
              <Txt style={{ color: cloth.maize.ink }}>Fill it from as many shops as you like and pay once.</Txt>
              <Button size="lg" label="Go shopping" onPress={() => router.push("/(root)/screens/products")} style={styles.shop} />
            </View>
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
                onQuantity={setQuantity}
                onRemove={(key) => remove([key], `Removed ${group.lines.find((line) => line.key === key)?.title ?? "item"}`)}
                onRemoveAll={() => remove(group.lines.map((line) => line.key), `Removed everything from ${group.name}`)}
              />
            ))}
            {visits.length > 0 && groups.length > 1 ? (
              <View style={[styles.visits, { backgroundColor: colors.surfaceMuted }]}>
                <Icon name="motorbike" size={22} color={colors.foreground} />
                <Txt variant="label" style={styles.words}>
                  {visits.length === 1 ? "These shops are near each other, so everything comes in one visit." : `Your order comes in ${visits.length} visits, because the shops are far apart.`}
                </Txt>
              </View>
            ) : null}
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
            {/* A long total pushes the button to the next line: it is never cut. */}
            <View style={styles.pay}>
              <View style={styles.total}>
                <Txt variant="small" color="muted">
                  {shipping === null ? "Before delivery" : shipping > 0 ? `With ${formatPrice(shipping)} delivery` : "Delivery is free"}
                </Txt>
                <Txt variant="heading" weight="extrabold" accessibilityRole="text" tabular>
                  {formatPrice(total)}
                </Txt>
              </View>
              <Button size="lg" variant="accent" label="Checkout" disabled={Boolean(block) || sellable.length === 0} onPress={checkout} style={styles.go} />
            </View>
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
  content: { flexGrow: 1, gap: 30, paddingBottom: 28, width: "100%", maxWidth: 720, alignSelf: "center" },
  empty: { borderRadius: radius.xl, borderCurve: "continuous", padding: 26, paddingTop: 90, gap: 12 },
  shop: { alignSelf: "flex-start", marginTop: 12 },
  visits: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.lg, borderCurve: "continuous", padding: 16 },
  words: { flex: 1 },
  loading: { paddingTop: 8 },
  retry: { alignSelf: "flex-start", marginTop: 6 },
  bar: { paddingBottom: 12 },
  pay: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  total: { flexGrow: 1, maxWidth: "100%" },
  go: { flexGrow: 1, minWidth: 130, paddingHorizontal: 10 },
});
