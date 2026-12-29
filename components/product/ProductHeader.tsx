import AddToWishList from "@/components/buttons/AddToWishList";
import { IconButton, Txt } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { router } from "expo-router";
import React from "react";
import { Animated, StyleSheet, View, type ViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const PRODUCT_HEADER = 52;

/** Buttons over the photo, which turn into a titled bar once the photo has scrolled away. */
export function ProductHeader({
  title,
  scrollY,
  solidAt,
  wishlistProduct,
  onShare,
  cartRef,
  cartScale,
}: {
  title: string;
  scrollY: Animated.Value;
  /** How far the page has scrolled when the bar is fully drawn. */
  solidAt: number;
  wishlistProduct?: React.ComponentProps<typeof AddToWishList>["product"];
  onShare?: () => void;
  cartRef?: React.Ref<ViewInstance>;
  cartScale?: Animated.Value;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { cartItemCount } = useCart();
  const solid = scrollY.interpolate({ inputRange: [Math.max(0, solidAt - 60), solidAt], outputRange: [0, 1], extrapolate: "clamp" });
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/(root)/(tabs)"));

  return (
    <View pointerEvents="box-none" style={[styles.header, { height: insets.top + PRODUCT_HEADER, paddingTop: insets.top }]}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.bar, { backgroundColor: colors.background, borderBottomColor: colors.line, opacity: solid }]}
      />
      <IconButton icon="arrow-left" variant="overlay" size={40} label="Back" onPress={goBack} />
      <Animated.View style={[styles.title, { opacity: solid }]} importantForAccessibility="no-hide-descendants">
        <Txt variant="label" weight="semibold" numberOfLines={1}>
          {title}
        </Txt>
      </Animated.View>
      {onShare ? <IconButton icon="share" variant="overlay" size={40} label="Share this product" onPress={onShare} /> : null}
      {wishlistProduct ? <AddToWishList product={wishlistProduct} buttonSize={40} size={20} /> : null}
      <Animated.View ref={cartRef} collapsable={false} style={cartScale ? { transform: [{ scale: cartScale }] } : null}>
        <IconButton icon="shopping-bag" variant="overlay" size={40} label="Cart" count={cartItemCount} onPress={() => router.navigate("/(root)/(tabs)/cart")} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12 },
  bar: { borderBottomWidth: 1 },
  title: { flex: 1 },
});
