import { useCartCatcher } from "@/components/brand/DotFlight";
import { useTabBarMetricsContext } from "@/components/navigation/TabBarMetricsContext";
import { TAB_BAR_HEIGHT, TAB_BAR_MAX_WIDTH } from "@/components/navigation/tabBarMetrics";
import { CountBadge } from "@/components/ui/CountBadge";
import { haptic } from "@/components/ui/haptics";
import { Icon, type IconName } from "@/components/ui/Icon";
import { spring, useReducedMotion } from "@/components/ui/motion";
import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import type { BottomTabBarProps } from "expo-router/build/react-navigation/bottom-tabs/types";
import React, { useEffect, useRef, useState } from "react";
import { Keyboard, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";

export type TabItem = {
  /** The route's file name. */
  name: string;
  title: string;
  icon: IconName;
  /** Drawn instead of the icon, such as the person's photo. */
  face?: (focused: boolean) => React.ReactNode;
  count?: number;
  /** How a screen reader says the count: "3 unread messages". */
  countLabel?: string;
  /** Taps this close together run `onDoubleTap` instead of a second press. */
  onDoubleTap?: () => void;
};

const DOUBLE_TAP_MS = 280;
const DOT = 6;

function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", () => setOpen(true));
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}

/** The tabs, on a floating bar: white on a light page, dark on a dark one. Pages run underneath and leave `contentBottomInset` at their end. */
export function TabBar({ state, emitter, navigateToTab, items }: Pick<BottomTabBarProps, "state" | "emitter" | "navigateToTab"> & { items: TabItem[] }) {
  const { lift } = useTabBarMetricsContext();
  const { colors, isDark } = useTheme();
  const typing = useKeyboardOpen();
  const [track, setTrack] = useState(0);

  if (typing) return null;

  const current = state.routes[state.index]?.name;
  // A page kept off the bar, such as the wishlist, leaves every tab unlit.
  const active = items.findIndex((item) => item.name === current);

  const press = (item: TabItem) => {
    const route = state.routes.find((entry) => entry.name === item.name);
    if (!route) return;

    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (current !== item.name && !event.defaultPrevented) {
      haptic.tap();
      navigateToTab(route.key);
    }
  };

  return (
    <View pointerEvents="box-none" style={[styles.dock, { bottom: lift }]}>
      <View style={[styles.bar, isDark ? styles.barDark : [styles.barLight, { backgroundColor: colors.surface, borderColor: colors.line }]]}>
        <View accessibilityRole="tablist" style={styles.row} onLayout={(event) => setTrack(event.nativeEvent.layout.width)}>
          {items.map((item, index) => (
            <Tab key={item.name} item={item} narrow={track > 0 && track < 330} focused={index === active} onPress={() => press(item)} />
          ))}
          {active >= 0 && track ? <Hopper index={active} step={track / items.length} /> : null}
        </View>
      </View>
    </View>
  );
}

/** The logo's dot, sitting under the tab you are on. It jumps to the next one. */
function Hopper({ index, step }: { index: number; step: number }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const x = useSharedValue(index * step);
  const hop = useSharedValue(0);
  const squash = useSharedValue(0);
  const was = useRef(index);

  useEffect(() => {
    const to = index * step;
    if (was.current === index || reduced) {
      was.current = index;
      x.set(to);
      return;
    }
    was.current = index;
    x.set(withTiming(to, { duration: 360, easing: Easing.bezier(0.45, 0, 0.3, 1) }));
    hop.set(withSequence(withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 190, easing: Easing.in(Easing.quad) })));
    squash.set(withSequence(withTiming(0, { duration: 350 }), withTiming(1, { duration: 60 }), withSpring(0, spring.drop)));
  }, [hop, index, reduced, squash, step, x]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value + step / 2 - DOT / 2 },
      { translateY: -hop.value * 44 },
      { scaleX: 1 + squash.value * 0.9 },
      { scaleY: 1 - squash.value * 0.35 },
    ],
  }));
  return <Animated.View pointerEvents="none" style={[styles.dot, { backgroundColor: colors.accent }, style]} />;
}

function Tab({ item, narrow, focused, onPress }: { item: TabItem; narrow: boolean; focused: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const ink = focused ? colors.foreground : colors.muted;
  const reduced = useReducedMotion();
  const { ref: catchRef, style: catchStyle } = useCartCatcher(item.name === "cart");
  const rise = useSharedValue(focused ? 1 : 0);
  const down = useSharedValue(0);
  const count = item.count ?? 0;
  const lastTap = useRef(0);

  useEffect(() => {
    rise.set(reduced ? (focused ? 1 : 0) : withSpring(focused ? 1 : 0, spring.quick));
  }, [focused, reduced, rise]);

  const tapped = () => {
    const now = Date.now();
    const again = now - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = now;
    if (again && item.onDoubleTap) item.onDoubleTap();
    else onPress();
  };

  const face = useAnimatedStyle(() => ({ transform: [{ translateY: -rise.value * 4 }, { scale: 1 - down.value * 0.12 }] }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={count > 0 ? `${item.title}, ${item.countLabel ?? count}` : item.title}
      onPressIn={() => down.set(withTiming(reduced ? 0 : 1, { duration: 80 }))}
      onPressOut={() => down.set(withSpring(0, spring.quick))}
      onPress={tapped}
      style={styles.tab}
    >
      <Animated.View style={[styles.face, face]}>
        <Animated.View style={catchStyle}>
          <View ref={catchRef} collapsable={false} style={styles.icon}>
            {item.face ? item.face(focused) : <Icon name={item.icon} size={23} color={ink} strokeWidth={focused ? 2.5 : 2} />}
            <CountBadge count={count} style={styles.count} />
          </View>
        </Animated.View>
        <Txt
          weight={focused ? "bold" : "medium"}
          numberOfLines={1}
          maxFontSizeMultiplier={narrow ? 1 : 1.15}
          style={[styles.title, { color: ink }, narrow ? styles.titleNarrow : null]}
        >
          {item.title}
        </Txt>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dock: { position: "absolute", left: 0, right: 0, alignItems: "center", paddingHorizontal: 14 },
  bar: { width: "100%", maxWidth: TAB_BAR_MAX_WIDTH, height: TAB_BAR_HEIGHT, paddingHorizontal: 6, borderRadius: 26, borderCurve: "continuous" },
  barLight: { borderWidth: StyleSheet.hairlineWidth, boxShadow: "0 8px 26px rgba(22,22,24,0.14)" },
  barDark: { backgroundColor: "#29292d", boxShadow: "0 14px 34px rgba(0,0,0,0.55)" },
  row: { flex: 1, flexDirection: "row" },
  tab: { flexGrow: 1, flexBasis: 0, minWidth: 0, alignItems: "center", justifyContent: "center" },
  face: { alignItems: "center", gap: 3, maxWidth: "100%" },
  icon: { height: 24, minWidth: 24, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 10.5, lineHeight: 14, letterSpacing: 0 },
  // "Categories" has to fit a fifth of a 320 wide screen.
  titleNarrow: { fontSize: 9.5, letterSpacing: -0.3 },
  count: { position: "absolute", top: -7, left: 14 },
  dot: { position: "absolute", left: 0, bottom: 7, width: DOT, height: DOT, borderRadius: DOT / 2 },
});
