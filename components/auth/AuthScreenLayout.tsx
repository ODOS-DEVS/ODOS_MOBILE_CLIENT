import { Wordmark } from "@/components/brand/Wordmark";
import { IconButton } from "@/components/ui/IconButton";
import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeepInView, keepFieldInView, useKeyboardOpen } from "./keyboard";

type AuthScreenLayoutProps = {
  title: string;
  subtitle?: ReactNode;
  onBack?: () => void;
  /** Across from the back arrow or the name. */
  corner?: ReactNode;
  children?: ReactNode;
  /** The main button and anything that has to stay beside it. Never behind the keyboard. */
  action?: ReactNode;
  /** Quiet links under the button. They step aside while someone types. */
  footer?: ReactNode;
};

/**
 * The frame of every sign-in screen: the ODOS name or a way back, a title,
 * the form, and one button that stays put.
 *
 * KeyboardAvoidingView has to be the outermost view, or it measures itself too
 * short and the keyboard covers the button.
 */
export default function AuthScreenLayout({ title, subtitle, onBack, corner, children, action, footer }: AuthScreenLayoutProps) {
  const { colors, isDark } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const typing = useKeyboardOpen();
  const short = height < 700;
  const gutter = width < 360 ? 16 : 20;
  const sides = { paddingLeft: insets.left + gutter, paddingRight: insets.right + gutter };

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const visible = useRef(0);
  const reveal = useCallback(() => {
    // After the focus has moved, so it is the new field that gets measured.
    requestAnimationFrame(() => keepFieldInView(scroll.current, visible.current));
  }, []);

  // A line above the button says there is more form beneath it.
  const [room, setRoom] = useState(0);
  const [length, setLength] = useState(0);

  // On the smallest phones the form matters more than the line above it.
  const line = short && corner ? null : subtitle;
  const links = typing ? null : footer;

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={[sides, { paddingTop: insets.top + 4 }]}>
        <View style={[styles.column, styles.head]}>
          {onBack ? <IconButton icon="arrow-left" label="Back" onPress={onBack} style={styles.back} /> : <Wordmark size={26} />}
          {corner}
        </View>
      </View>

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
        contentContainerStyle={[sides, { paddingTop: short ? 12 : 24, paddingBottom: 8 }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={false}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={styles.column}>
          <View style={[styles.told, short ? styles.toldShort : null]}>
            <Txt variant="title">{title}</Txt>
            {typeof line === "string" ? <Txt color="muted">{line}</Txt> : line}
          </View>
          <KeepInView.Provider value={reveal}>{children}</KeepInView.Provider>
        </View>
      </ScrollView>

      {action || links ? (
        <View
          style={[
            sides,
            {
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: length > room + 1 ? colors.line : "transparent",
              paddingBottom: typing ? 10 : Math.max(insets.bottom, 10),
            },
          ]}
        >
          <View style={styles.column}>
            {action}
            {links}
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { width: "100%", maxWidth: 440, alignSelf: "center" },
  head: { minHeight: 48, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  back: { marginLeft: -12 },
  told: { gap: 4, marginBottom: 22 },
  toldShort: { marginBottom: 14 },
});
