import { CountBadge } from "@/components/ui/CountBadge";
import { Glass } from "@/components/ui/Glass";
import { haptic } from "@/components/ui/haptics";
import { Icon, type IconName } from "@/components/ui/Icon";
import { duration, ease, useReducedMotion, useAnimatedValue } from "@/components/ui/motion";
import { Txt } from "@/components/ui/Txt";
import { useTabBarMetricsContext } from "@/components/navigation/TabBarMetricsContext";
import { TAB_BAR_HEIGHT, TAB_BAR_MAX_WIDTH } from "@/components/navigation/tabBarMetrics";
import { useTheme } from "@/context/ThemeContext";
import type { BottomTabBarProps } from "expo-router/build/react-navigation/bottom-tabs/types";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Keyboard, Platform, Pressable, StyleSheet, View } from "react-native";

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

const PAD = 5;
const DOUBLE_TAP_MS = 280;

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

/** The tabs on a floating bar of glass. Pages run underneath and leave `contentBottomInset` at their end. */
export function TabBar({ state, emitter, navigateToTab, items }: Pick<BottomTabBarProps, "state" | "emitter" | "navigateToTab"> & { items: TabItem[] }) {
  const { lift } = useTabBarMetricsContext();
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
      <Glass radius={TAB_BAR_HEIGHT / 2} style={styles.bar}>
        <View accessibilityRole="tablist" style={styles.row} onLayout={(event) => setTrack(event.nativeEvent.layout.width)}>
          {active >= 0 ? <Lens index={active} step={track / items.length} /> : null}
          {items.map((item, index) => (
            <Tab key={item.name} item={item} narrow={track > 0 && track < 330} focused={index === active} onPress={() => press(item)} />
          ))}
        </View>
      </Glass>
    </View>
  );
}

/** The light patch behind the chosen tab. It stretches a little on the way, like a drop being pulled. */
function Lens({ index, step }: { index: number; step: number }) {
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const at = useAnimatedValue(index);
  const pull = useAnimatedValue(0);
  const was = useRef(index);

  useEffect(() => {
    if (was.current === index) return;
    was.current = index;
    if (reduced) {
      at.setValue(index);
      return;
    }
    Animated.parallel([
      Animated.timing(at, { toValue: index, duration: duration.travel, easing: ease.snap, useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(pull, { toValue: 1, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pull, { toValue: 0, duration: 210, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start();
  }, [at, index, pull, reduced]);

  if (!step) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.lens,
        isDark ? styles.lensDark : styles.lensLight,
        {
          width: step,
          transform: [
            { translateX: Animated.multiply(at, step) },
            { scaleX: pull.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) },
            { scaleY: pull.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) },
          ],
        },
      ]}
    />
  );
}

function Tab({ item, narrow, focused, onPress }: { item: TabItem; narrow: boolean; focused: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const scale = useAnimatedValue(1);
  const sink = (to: number) => {
    if (reduced) return;
    Animated.timing(scale, { toValue: to, duration: to < 1 ? 90 : 180, easing: ease.snap, useNativeDriver: true }).start();
  };
  const count = item.count ?? 0;
  const lastTap = useRef(0);
  const tapped = () => {
    const now = Date.now();
    const again = now - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = now;
    if (again && item.onDoubleTap) item.onDoubleTap();
    else onPress();
  };

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={count > 0 ? `${item.title}, ${item.countLabel ?? count}` : item.title}
      onPressIn={() => sink(0.9)}
      onPressOut={() => sink(1)}
      onPress={tapped}
      style={styles.tab}
    >
      <Animated.View style={[styles.face, { transform: [{ scale }] }]}>
        <View style={styles.icon}>
          {item.face ? (
            item.face(focused)
          ) : (
            <Icon name={item.icon} size={23} color={focused ? colors.accent : colors.foreground} strokeWidth={focused ? 2.4 : 1.9} />
          )}
          <CountBadge count={count} style={styles.count} />
        </View>
        <Txt
          color={focused ? "accent" : "foreground"}
          weight={focused ? "semibold" : "medium"}
          numberOfLines={1}
          maxFontSizeMultiplier={narrow ? 1 : 1.15}
          style={[styles.title, narrow ? styles.titleNarrow : null]}
        >
          {item.title}
        </Txt>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dock: { position: "absolute", left: 0, right: 0, alignItems: "center", paddingHorizontal: 12 },
  bar: { width: "100%", maxWidth: TAB_BAR_MAX_WIDTH, height: TAB_BAR_HEIGHT, padding: PAD },
  row: { flex: 1, flexDirection: "row" },
  tab: { flexGrow: 1, flexBasis: 0, minWidth: 0, alignItems: "center", justifyContent: "center" },
  face: { alignItems: "center", gap: 2, maxWidth: "100%" },
  icon: { height: 24, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 10.5, lineHeight: 14 },
  // "Categories" has to fit a fifth of a 320 wide screen.
  titleNarrow: { fontSize: 9.5, letterSpacing: -0.3 },
  count: { position: "absolute", top: -6, left: 13 },
  lens: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: (TAB_BAR_HEIGHT - PAD * 2) / 2 },
  lensLight: { backgroundColor: "rgba(22,20,15,0.07)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.45)" },
  lensDark: { backgroundColor: "rgba(255,255,255,0.13)", boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.12)" },
});
