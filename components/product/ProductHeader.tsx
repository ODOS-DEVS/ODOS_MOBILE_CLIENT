import AddToWishList from "@/components/buttons/AddToWishList";
import { useCartCatcher } from "@/components/brand/DotFlight";
import { IconButton, Press, Txt } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { router, useIsFocused } from "expo-router";
import React from "react";
import { Animated, StyleSheet, View } from "react-native";
import Reanimated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const PRODUCT_HEADER = 52;

/** Under the bar once the photo is gone: straight to a part of the page. */
export const PRODUCT_TABS = 42;
export type ProductPart = { key: string; label: string };

function Parts({ parts, at, onPick }: { parts: ProductPart[]; at: string; onPick: (key: string) => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.parts, { borderBottomColor: colors.line }]}>
      {parts.map(({ key, label }) => (
        <Press
          key={key}
          accessibilityRole="tab"
          accessibilityLabel={label}
          accessibilityState={{ selected: key === at }}
          onPress={() => onPick(key)}
          style={[styles.part, { borderBottomColor: key === at ? colors.accent : "transparent" }]}
        >
          <Txt variant="label" weight={key === at ? "bold" : "medium"} color={key === at ? "foreground" : "muted"} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {label}
          </Txt>
        </Press>
      ))}
    </View>
  );
}

/** Buttons over the photo, which turn into a titled bar once the photo has scrolled away. The bag here catches the dot. */
export function ProductHeader({
  title,
  scrollY,
  solidAt,
  wishlistProduct,
  onShare,
  parts,
  part,
  onPart,
}: {
  title: string;
  scrollY: Animated.Value;
  /** How far the page has scrolled when the bar is fully drawn. */
  solidAt: number;
  wishlistProduct: React.ComponentProps<typeof AddToWishList>["product"];
  onShare: () => void;
  parts: ProductPart[];
  /** The one on screen, or null while the photo still shows. */
  part: string | null;
  onPart: (key: string) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { cartItemCount } = useCart();
  const { ref: bagRef, style: bagStyle } = useCartCatcher(useIsFocused());
  const solid = scrollY.interpolate({ inputRange: [Math.max(0, solidAt - 60), solidAt], outputRange: [0, 1], extrapolate: "clamp" });
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/(root)/(tabs)"));

  return (
    <View pointerEvents="box-none" style={styles.top}>
      <View pointerEvents="box-none" style={[styles.header, { height: insets.top + PRODUCT_HEADER, paddingTop: insets.top }]}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: solid }]} />
        <IconButton icon="arrow-left" variant="overlay" size={38} label="Back" onPress={goBack} />
        <Animated.View style={[styles.title, { opacity: solid }]} importantForAccessibility="no-hide-descendants">
          <Txt variant="label" weight="bold" numberOfLines={1}>
            {title}
          </Txt>
        </Animated.View>
        <IconButton icon="share" variant="overlay" size={38} iconSize={18} label="Share this product" onPress={onShare} />
        <AddToWishList product={wishlistProduct} buttonSize={38} size={18} />
        <View ref={bagRef} collapsable={false}>
          <Reanimated.View style={bagStyle}>
            <IconButton icon="shopping-bag" variant="overlay" size={38} iconSize={18} label="Cart" count={cartItemCount} onPress={() => router.navigate("/(root)/(tabs)/cart")} />
          </Reanimated.View>
        </View>
      </View>
      {part ? (
        <View style={{ backgroundColor: colors.background }}>
          <Parts parts={parts} at={part} onPick={onPart} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10 },
  parts: { flexDirection: "row", height: PRODUCT_TABS, paddingHorizontal: 8, borderBottomWidth: 1 },
  part: { flex: 1, alignItems: "center", justifyContent: "center", borderBottomWidth: 2 },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  title: { flex: 1 },
});
