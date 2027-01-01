import StoreCard from "@/components/cards/StoreCard";
import { PageSection } from "@/components/catalog/PageSection";
import { Shelf } from "@/components/home/HomeSection";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { UnreachedState } from "@/components/orders/SignInState";
import { Button, confirm, EmptyState, ErrorState, haptic, Icon, IconButton, RowSkeleton, ScreenHeader, Txt } from "@/components/ui";
import { mustChoose, SavedItem } from "@/components/wishlist/SavedItem";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useWishlist, type WishlistProduct } from "@/context/WishlistContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { useLiveProducts } from "@/hooks/useLiveProducts";
import { useSavedStores } from "@/hooks/useSavedStores";
import { useResponsive } from "@/styles/responsive";
import { openSignInFromApp } from "@/utils/authNavigation";
import { savedItemNote } from "@/utils/savedItemNote";
import { cleanOptions, initialOption } from "@/utils/variantChoice";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

const itemsWord = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;

/** The only size or colour comes with it, as it does from the product page. */
const toLine = (product: CatalogProductItem) => ({
  id: product.id,
  title: product.title,
  price: product.price ?? 0,
  category: product.category,
  image: product.image,
  imageKey: product.imageKey,
  imageUrl: product.imageUrl,
  storeId: product.storeId,
  stock: product.stock,
  selectedSize: initialOption(cleanOptions(product.sizeOptions)),
  selectedColor: initialOption(cleanOptions(product.colorOptions)),
});

export default function SavedItemsScreen() {
  const { colors } = useTheme();
  const { accessToken, isUnreached } = useAuth();
  const { horizontalPadding: pad } = useResponsive();
  const bottom = useTabBarContentInsetFromContext();
  const { showSuccessToast, showToast } = useToast();
  const { addItemsToCart } = useCart();
  const { wishlist, isSyncingWishlist, wishlistProblem, removeFromWishlist, refreshWishlist } = useWishlist();
  const { stores } = useSavedStores();
  const ids = useMemo(() => wishlist.map(({ id }) => id), [wishlist]);
  const { live, refresh } = useLiveProducts(ids);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Only what can go in the cart as it stands. One with sizes to choose is not guessed at.
  const ready = useMemo(
    () =>
      ids.flatMap((id) => {
        const product = live.get(id);
        return product && product !== "gone" && product.stock !== 0 && !mustChoose(product) ? [product] : [];
      }),
    [ids, live],
  );

  const add = useCallback(
    async (products: CatalogProductItem[]) => {
      await addItemsToCart(products.map(toLine));
      haptic.success();
      showSuccessToast(products.length === 1 ? "Added to cart" : `${itemsWord(products.length)} added to cart`);
    },
    [addItemsToCart, showSuccessToast],
  );

  const remove = useCallback(
    async (item: WishlistProduct) => {
      if (await removeFromWishlist(item.id)) showToast("Removed from saved items");
    },
    [removeFromWishlist, showToast],
  );

  const clearAll = async () => {
    const sure = await confirm({
      title: "Remove every saved item?",
      message: `This clears ${itemsWord(wishlist.length)} from your list.`,
      confirmLabel: "Remove all",
      destructive: true,
    });
    if (sure) await Promise.all(ids.map((id) => removeFromWishlist(id)));
  };

  const pull = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshWishlist(), refresh()]);
    setIsRefreshing(false);
  };

  const count = wishlist.length;
  // What just got cheaper is the reason to come back, so it leads.
  const [cheaper, inOrder] = useMemo(() => {
    const dropped = wishlist.filter((item) => savedItemNote(live.get(item.id), item.price)?.tone === "success");
    return [dropped, dropped.length ? [...dropped, ...wishlist.filter((item) => !dropped.includes(item))] : wishlist];
  }, [live, wishlist]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title="Saved items"
        subtitle={count ? itemsWord(count) : undefined}
        actions={count ? <IconButton icon="trash-2" label="Remove every saved item" onPress={() => void clearAll()} /> : undefined}
      />
      <FlatList
        data={inOrder}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: bottom + 40 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={[styles.item, { paddingHorizontal: pad }]}>
            <SavedItem item={item} live={live.get(item.id)} onAdd={(product) => void add([product])} onRemove={(gone) => void remove(gone)} />
          </View>
        )}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
        ListHeaderComponent={
          count ? (
            <View style={[styles.top, { paddingHorizontal: pad }]}>
              {accessToken ? null : (
                <Txt variant="small" color="muted">
                  Saved on this phone only. Log in to keep them everywhere.
                </Txt>
              )}
              {cheaper.length ? (
                <View style={[styles.cheaper, { backgroundColor: colors.accentSoft }]}>
                  <Icon name="tag" size={18} color={colors.accentInk} />
                  <Txt variant="label" style={styles.grow}>
                    {cheaper.length === 1 ? "1 item got cheaper since you saved it" : `${cheaper.length} items got cheaper since you saved them`}
                  </Txt>
                </View>
              ) : null}
              {ready.length > 1 || !accessToken ? (
                <View style={styles.actions}>
                  {ready.length > 1 ? <Button label={`Add ${itemsWord(ready.length)} to cart`} icon="shopping-bag" variant="outline" style={styles.grow} onPress={() => void add(ready)} /> : null}
                  {accessToken ? null : <Button label="Log in" variant="outline" style={styles.grow} onPress={() => openSignInFromApp(router)} />}
                </View>
              ) : null}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          isSyncingWishlist ? (
            <View accessibilityLabel="Loading saved items" style={{ paddingHorizontal: pad }}>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : isUnreached ? (
            <UnreachedState />
          ) : wishlistProblem ? (
            <ErrorState error={wishlistProblem} onRetry={() => void refreshWishlist()} />
          ) : (
            <EmptyState
              icon="heart-outline"
              title="Nothing saved yet"
              message="Tap the heart on any product to keep it here for later."
              action={{ label: "Browse products", onPress: () => router.push("/(root)/screens/products") }}
              secondary={accessToken ? undefined : { label: "Log in to see items you saved before", onPress: () => openSignInFromApp(router) }}
            />
          )
        }
        ListFooterComponent={
          stores.length ? (
            <View style={styles.stores}>
              <PageSection title="Saved shops" inset={pad} onAction={() => router.push("/(root)/screens/saved-stores")}>
                <Shelf inset={pad}>
                  {stores.slice(0, 8).map((store) => (
                    <StoreCard key={store.id} store={store} width={236} />
                  ))}
                </Shelf>
              </PageSection>
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  grow: { flex: 1 },
  top: { gap: 10, paddingTop: 4, paddingBottom: 12 },
  item: { marginBottom: 12 },
  actions: { flexDirection: "row", gap: 10 },
  cheaper: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 14, paddingVertical: 12 },
  stores: { marginTop: 14 },
});
