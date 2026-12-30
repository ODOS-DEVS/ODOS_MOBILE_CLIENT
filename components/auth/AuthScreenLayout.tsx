import { Wordmark } from "@/components/brand/Wordmark";
import { IconButton } from "@/components/ui/IconButton";
import { Txt } from "@/components/ui/Txt";
import { spring, useReducedMotion } from "@/components/ui/motion";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeepInView, keepFieldInView, useKeyboardOpen } from "./keyboard";

/** Each step of getting in has its own cloth. */
const PLACES = {
  shop: cloth.dot,
  bargain: cloth.maize,
  ride: cloth.sky,
  door: cloth.rose,
  home: cloth.leaf,
} as const;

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
 * The frame of every sign-in screen: its name in big type on a field of colour,
 * the form on a sheet that rises over it, and one button that stays put.
 *
 * KeyboardAvoidingView has to be the outermost view, or it measures itself too
 * short and the keyboard covers the button.
 */
export default function AuthScreenLayout({ place, title, subtitle, onBack, corner, children, action, footer }: AuthScreenLayoutProps) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const typing = useKeyboardOpen();
  const reduced = useReducedMotion();

  const wide = width >= 640 && width > height;
  const short = height < 700;
  const gutter = width < 360 ? 20 : 24;

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const visible = useRef(0);
  const reveal = useCallback(() => {
    // After the focus has moved, so it is the new field that gets measured.
    requestAnimationFrame(() => keepFieldInView(scroll.current, visible.current));
  }, []);

  // A line above the button says there is more form beneath it.
  const [room, setRoom] = useState(0);
  const [length, setLength] = useState(0);

  const { fill, ink, soft } = PLACES[place];
  const rise = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    rise.set(reduced ? 1 : withDelay(60, withSpring(1, spring.settle)));
  }, [reduced, rise]);
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - rise.value) * 70 }] }));
  const ball = useAnimatedStyle(() => ({ transform: [{ scale: 0.5 + rise.value * 0.5 }] }));
  // It hangs in the corner and ends where the title starts, so it is never behind words.
  const ballSize = Math.min(width * 0.46, 200);
  const ballTop = insets.top + 58 - ballSize;

  // On the smallest phones the form matters more than the line above it.
  const line = short && !wide && corner ? null : subtitle;

  const links = typing ? null : footer;

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: fill }]}>
      <StatusBar style={ink === "#ffffff" ? "light" : "dark"} />
      <View style={[styles.fill, wide && styles.sides]}>
        <View
          style={[
            styles.banner,
            { paddingTop: insets.top + 64, paddingHorizontal: gutter },
            wide ? { width: insets.left + width * 0.4, justifyContent: "flex-end" } : null,
            typing && !wide ? styles.bannerTyping : null,
          ]}
        >
          <Animated.View
            pointerEvents="none"
            style={[{ position: "absolute", right: -ballSize * 0.26, top: ballTop, width: ballSize, height: ballSize, borderRadius: ballSize / 2, backgroundColor: soft }, ball]}
          />
          <View style={styles.head}>
            <Txt variant="hero" maxFontSizeMultiplier={1.2} style={[{ color: ink }, short || typing ? styles.shortTitle : null]}>
              {title}
            </Txt>
            {typeof line === "string" ? (
              typing ? null : (
                <Txt weight="medium" maxFontSizeMultiplier={1.4} style={{ color: ink }}>
                  {line}
                </Txt>
              )
            ) : null}
          </View>
        </View>

        <Animated.View style={[styles.form, wide ? styles.fill : null, { backgroundColor: colors.background }, sheet]}>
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
            style={styles.fill}
            contentContainerStyle={[
              { paddingHorizontal: gutter, paddingRight: gutter + (wide ? insets.right : 0) },
              wide
                ? { flexGrow: 1, justifyContent: "center", paddingTop: insets.top + (short ? 16 : 40), paddingBottom: 12 }
                : { paddingTop: short || typing ? 20 : 28, paddingBottom: 8 },
            ]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={false}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View style={styles.column}>
              {line && typeof line !== "string" ? <View style={styles.told}>{line}</View> : null}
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
          {/* Under the sheet while it springs, so no colour shows below its foot. */}
          <View pointerEvents="none" style={[styles.underlay, { backgroundColor: colors.background }]} />
        </Animated.View>
      </View>

      <View
        pointerEvents="box-none"
        style={[
          styles.corners,
          { top: insets.top + 6, left: insets.left + gutter, right: wide ? undefined : insets.right + gutter },
          wide && { width: width * 0.4 - 28 },
        ]}
      >
        {onBack ? <IconButton icon="arrow-left" label="Back" variant="overlay" onPress={onBack} /> : <Wordmark size={27} ink={ink} dot={place === "shop" ? colors.onImage : undefined} />}
        {typing && !wide ? null : corner}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sides: { flexDirection: "row" },
  banner: { overflow: "hidden", paddingBottom: 30 },
  bannerTyping: { paddingBottom: 18 },
  form: { flex: 1, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: "continuous" },
  underlay: { position: "absolute", left: 0, right: 0, bottom: -90, height: 90 },
  column: { width: "100%", maxWidth: 440, alignSelf: "center" },
  head: { gap: 8, maxWidth: 420 },
  told: { marginBottom: 20 },
  shortTitle: { fontSize: 30, lineHeight: 34, letterSpacing: -1.2 },
  corners: { position: "absolute", flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 48 },
});
