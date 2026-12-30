import { useCartCatcher } from "@/components/brand/DotFlight";
import { IconButton, Press, Txt } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { router, useIsFocused } from "expo-router";
import React from "react";
import { Animated, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Reanimated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const PHOTO_HEADER = 52;
export const PAGE_TABS = 42;
export type PageTab<K extends string = string> = { key: K; label: string };

/** The parts of a page, side by side, with a line under the one on screen. */
export function PageTabs<K extends string>({
  tabs,
  at,
  onPick,
  onLayout,
}: {
  tabs: PageTab<K>[];
  at: K;
  onPick: (key: K) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" onLayout={onLayout} style={[styles.tabs, { borderBottomColor: colors.line }]}>
      {tabs.map(({ key, label }) => (
        <Press
          key={key}
          accessibilityRole="tab"
          accessibilityLabel={label}
          accessibilityState={{ selected: key === at }}
          onPress={() => onPick(key)}
          hitSlop={{ top: 2, bottom: 2 }}
          style={[styles.tab, { borderBottomColor: key === at ? colors.accent : "transparent" }]}
        >
          <Txt variant="label" weight={key === at ? "bold" : "medium"} color={key === at ? "foreground" : "muted"} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {label}
          </Txt>
        </Press>
      ))}
    </View>
  );
}

/** Buttons over a photo, which turn into a titled bar once it has scrolled away. The bag here catches the dot. */
export function PhotoHeader({
  title,
  scrollY,
  solidAt,
  onBack,
  actions,
  children,
}: {
  title: string;
  scrollY: Animated.Value;
  /** How far down the page the bar is solid. */
  solidAt: number;
  onBack: () => void;
  /** Between the title and the bag. */
  actions?: React.ReactNode;
  /** Under the bar, such as the page's tabs. */
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { cartItemCount } = useCart();
  const { ref: bagRef, style: bagStyle } = useCartCatcher(useIsFocused());
  const solid = scrollY.interpolate({ inputRange: [Math.max(0, solidAt - 60), Math.max(1, solidAt)], outputRange: [0, 1], extrapolate: "clamp" });

  return (
    <View pointerEvents="box-none" style={styles.top}>
      <View pointerEvents="box-none" style={[styles.header, { height: insets.top + PHOTO_HEADER, paddingTop: insets.top }]}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: solid }]} />
        <IconButton icon="arrow-left" variant="overlay" size={38} label="Back" onPress={onBack} />
        <Animated.View style={[styles.title, { opacity: solid }]} importantForAccessibility="no-hide-descendants">
          <Txt variant="label" weight="bold" numberOfLines={1}>
            {title}
          </Txt>
        </Animated.View>
        {actions}
        <View ref={bagRef} collapsable={false}>
          <Reanimated.View style={bagStyle}>
            <IconButton icon="shopping-bag" variant="overlay" size={38} iconSize={18} label="Cart" count={cartItemCount} onPress={() => router.navigate("/(root)/(tabs)/cart")} />
          </Reanimated.View>
        </View>
      </View>
      {children ? <View style={{ backgroundColor: colors.background }}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10 },
  tabs: { flexDirection: "row", height: PAGE_TABS, paddingHorizontal: 8, borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", borderBottomWidth: 2 },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  title: { flex: 1 },
});
