import StoreCard from "@/components/cards/StoreCard";
import { PageSection } from "@/components/catalog/PageSection";
import { Shelf } from "@/components/home/HomeSection";
import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { Button, confirm, EmptyState, ErrorState, haptic, IconButton, RowSkeleton, ScreenHeader, Txt } from "@/components/ui";
import { mustChoose, SavedItem } from "@/components/wishlist/SavedItem";
import { cloth, radius } from "@/constants/theme";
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
  const { user } = useAuth();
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
      <ScreenHeader actions={count ? <IconButton icon="trash-2" variant="soft" label="Remove every saved item" onPress={() => void clearAll()} /> : undefined} />
      <FlatList
        data={inOrder}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: bottom + 40 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: pad }}>
            <SavedItem item={item} live={live.get(item.id)} onAdd={(product) => void add([product])} onRemove={(gone) => void remove(gone)} />
          </View>
        )}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} />}
        ListHeaderComponent={
          <View style={[styles.top, { paddingHorizontal: pad }]}>
            <Txt variant="title">Saved</Txt>
            {count ? (
              <>
                <Txt color="muted">{user ? itemsWord(count) : `${itemsWord(count)} on this phone only. Log in to keep them everywhere.`}</Txt>
                {cheaper.length ? (
                  <View style={[styles.cheaper, { backgroundColor: cloth.leaf.fill }]}>
                    <Txt variant="heading" style={{ color: cloth.leaf.ink }}>
                      {cheaper.length === 1 ? "One got cheaper" : `${cheaper.length} got cheaper`}
                    </Txt>
                    <Txt variant="label" weight="medium" style={{ color: cloth.leaf.ink }}>
                      {cheaper.length === 1 ? `${cheaper[0].title} costs less than when you saved it.` : "They cost less than when you saved them, and come first below."}
                    </Txt>
                  </View>
                ) : null}
                <View style={styles.actions}>
                  {ready.length > 1 ? <Button label={`Add ${ready.length} to cart`} icon="shopping-bag" variant="accent" onPress={() => void add(ready)} /> : null}
                  {user ? null : <Button label="Log in" variant="outline" onPress={() => openSignInFromApp(router)} />}
                </View>
              </>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          isSyncingWishlist ? (
            <View accessibilityLabel="Loading saved items" style={{ paddingHorizontal: pad }}>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : wishlistProblem ? (
            <ErrorState error={wishlistProblem} onRetry={() => void refreshWishlist()} />
          ) : (
            <EmptyState
              icon="heart-outline"
              title="Nothing saved yet"
              message="Tap the heart on any product to keep it here for later."
              action={{ label: "Browse products", onPress: () => router.push("/(root)/screens/products") }}
              secondary={user ? undefined : { label: "Log in to see items you saved before", onPress: () => openSignInFromApp(router) }}
            />
          )
        }
        ListFooterComponent={
          stores.length ? (
            <View style={styles.stores}>
              <PageSection title="Your shops" inset={pad} actionLabel="See all" onAction={() => router.push("/(root)/screens/saved-stores")}>
                <Shelf inset={pad} gap={14}>
                  {stores.slice(0, 8).map((store) => (
                    <StoreCard key={store.id} store={store} width={200} />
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
  top: { gap: 6, paddingTop: 4, paddingBottom: 8 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 10 },
  cheaper: { gap: 4, borderRadius: radius.xl, borderCurve: "continuous", marginTop: 14, padding: 20 },
  stores: { marginTop: 40 },
});
