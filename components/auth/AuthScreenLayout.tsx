import { MarketScene, type StreetPart } from "@/components/onboarding/scene/MarketScene";
import { IconButton } from "@/components/ui/IconButton";
import { Txt } from "@/components/ui/Txt";
import { useReducedMotion } from "@/components/ui/motion";
import { useTheme } from "@/context/ThemeContext";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Easing, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeepInView, keepFieldInView, useKeyboardOpen } from "./keyboard";

/** Where on the market street each screen stands. */
const PLACES = {
  shop: { at: 0, from: 0, part: "shop" },
  bargain: { at: 1, from: 1, part: "shop" },
  ride: { at: 2, from: 2, part: "door" },
  door: { at: 3, from: 3, part: "locked" },
  // Good news: the rider pulls up and the door opens.
  home: { at: 3, from: 2.3, part: "door" },
} as const satisfies Record<string, { at: number; from: number; part: StreetPart }>;

type AuthScreenLayoutProps = {
  place: keyof typeof PLACES;
  title: string;
  subtitle?: ReactNode;
  onBack?: () => void;
  /** Beside the back arrow, over the street. */
  corner?: ReactNode;
  children?: ReactNode;
  /** The main button and anything that has to stay beside it. Never behind the keyboard. */
  action?: ReactNode;
  /** Quiet links under the button. They step aside while someone types. */
  footer?: ReactNode;
};

/**
 * The frame of every sign-in screen: a view of the market street, the form, and
 * one button that stays put. The street takes whatever room the form leaves.
 *
 * KeyboardAvoidingView has to be the outermost view, or it measures itself too
 * short and the keyboard covers the button.
 */
export default function AuthScreenLayout({ place, title, subtitle, onBack, corner, children, action, footer }: AuthScreenLayoutProps) {
  const { colors, isDark } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const typing = useKeyboardOpen();
  const reduced = useReducedMotion();
  const focused = useIsFocused();

  const wide = width >= 640 && width > height;
  const short = height < 700;
  const gutter = width < 360 ? 20 : 24;

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const visible = useRef(0);
  const reveal = useCallback(() => {
    // After the focus has moved, so it is the new field that gets measured.
    requestAnimationFrame(() => keepFieldInView(scroll.current, visible.current));
  }, []);

  // The street keeps the size it had before the keyboard came, and is only covered up.
  const [streetHeight, setStreetHeight] = useState(0);
  // A line above the button says there is more form beneath it.
  const [room, setRoom] = useState(0);
  const [length, setLength] = useState(0);

  const { at, from, part } = PLACES[place];
  const progress = useSharedValue<number>(reduced ? at : from);
  useEffect(() => {
    progress.value = reduced ? at : withTiming(at, { duration: 1500, easing: Easing.bezier(0.45, 0.05, 0.25, 1) });
  }, [at, progress, reduced]);

  const street = useMemo(
    () => (
      <MarketScene
        progress={progress}
        isDark={isDark}
        still={reduced}
        riding={focused && !typing && place === "ride"}
        part={part}
        clear={wide ? 0 : insets.top}
      />
    ),
    [focused, insets.top, isDark, part, place, progress, reduced, typing, wide],
  );

  // On the smallest phones the form matters more than the line above it.
  const line = short && !wide && corner ? null : subtitle;

  const links = typing ? null : footer;

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={[styles.fill, wide && styles.sides]}>
        <View
          onLayout={(e) => {
            const now = Math.round(e.nativeEvent.layout.height);
            if (!typing && now !== streetHeight) setStreetHeight(now);
          }}
          style={[
            styles.street,
            wide
              ? { width: insets.left + width * 0.4 }
              : { flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: insets.top + (typing ? (onBack ? 56 : 0) : short ? 96 : 150) },
          ]}
        >
          <View style={wide ? StyleSheet.absoluteFill : [styles.top, { height: Math.max(streetHeight, 1) }]}>{street}</View>
        </View>

        <View style={wide ? styles.fill : styles.form}>
          <ScrollView
            ref={scroll}
            onLayout={(e) => {
              const now = e.nativeEvent.layout.height;
              const shrank = now < visible.current;
              visible.current = now;
              setRoom(now);
              if (shrank) keepFieldInView(scroll.current, now);
            }}
            onContentSizeChange={(_w, h) => setLength(h)}
            style={wide ? styles.fill : styles.scroll}
            contentContainerStyle={[
              { paddingHorizontal: gutter, paddingRight: gutter + (wide ? insets.right : 0) },
              wide
                ? { flexGrow: 1, justifyContent: "center", paddingTop: insets.top + (short ? 16 : 40), paddingBottom: 12 }
                : { paddingTop: short || typing ? 16 : 24, paddingBottom: 8 },
            ]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={false}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View style={styles.column}>
              <View style={[styles.head, { marginBottom: short ? 14 : 20 }]}>
                <Txt variant="title" maxFontSizeMultiplier={1.5} style={short ? styles.shortTitle : null}>
                  {title}
                </Txt>
                {typeof line === "string" ? <Txt color="muted">{line}</Txt> : line}
              </View>
              <KeepInView.Provider value={reveal}>{children}</KeepInView.Provider>
            </View>
          </ScrollView>

          {action || links ? (
            <View
              style={{
                paddingHorizontal: gutter,
                paddingRight: gutter + (wide ? insets.right : 0),
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: length > room + 1 ? colors.line : "transparent",
                paddingBottom: typing ? 10 : Math.max(insets.bottom, 10),
              }}
            >
              <View style={styles.column}>
                {action}
                {links}
              </View>
            </View>
          ) : null}
        </View>
      </View>

      {onBack || corner ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.corners,
            { top: insets.top + 6, left: insets.left + 14, right: wide ? undefined : insets.right + 14 },
            wide && { width: width * 0.4 - 28 },
          ]}
        >
          {onBack ? <IconButton icon="arrow-left" label="Back" variant="overlay" onPress={onBack} /> : <View />}
          {typing && !wide ? null : corner}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sides: { flexDirection: "row" },
  street: { overflow: "hidden" },
  top: { position: "absolute", left: 0, right: 0, top: 0 },
  form: { flexShrink: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  column: { width: "100%", maxWidth: 440, alignSelf: "center" },
  head: { gap: 6 },
  shortTitle: { fontSize: 24, lineHeight: 30 },
  corners: { position: "absolute", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
