import { IconButton } from "@/components/ui/IconButton";
import { duration, ease, useReducedMotion, useAnimatedValue } from "@/components/ui/motion";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DOUBLE_TAP_MS = 400;

/**
 * An iPhone refuses to show a sheet while the one before it is still sliding away, and
 * never tries again. So one that opens as another closes waits for it. Sheets inside a
 * sheet are its own children and don't wait for it.
 */
const closing = new Map<string, Set<string>>();
const ParentSheet = createContext("");
const RETRY_MS = 40;

function whenClear(parent: string, id: string, go: () => void) {
  let timer = setTimeout(function check() {
    const others = [...(closing.get(parent) ?? [])].some((other) => other !== id);
    if (others) timer = setTimeout(check, RETRY_MS);
    else go();
  }, 0);
  return () => clearTimeout(timer);
}

function markClosing(parent: string, id: string, now: boolean) {
  const ids = closing.get(parent) ?? new Set<string>();
  if (now) ids.add(id);
  else ids.delete(id);
  if (ids.size) closing.set(parent, ids);
  else closing.delete(parent);
}

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  /** Stays under the scrolling part, such as a "Show results" button. */
  footer?: React.ReactNode;
  /** Turn off for a body that scrolls itself, such as a FlatList. */
  scroll?: boolean;
  /** For a sheet with steps: which one is showing. Each starts at its top. */
  page?: number;
};

/**
 * A panel from the bottom edge. It closes by the cross, a tap outside, the back
 * button, or by pulling its header down.
 */
export function Sheet({ open, onClose, title, description, children, footer, scroll = true, page }: SheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const id = useId();
  const parent = useContext(ParentSheet);
  // Stays mounted until it has slid away.
  const [mounted, setMounted] = useState(false);
  const shown = useAnimatedValue(0);
  const pull = useAnimatedValue(0);
  const close = useRef(onClose);
  const openedAt = useRef(0);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (open && !mounted) return whenClear(parent, id, () => setMounted(true));
    markClosing(parent, id, mounted && !open);
    return () => markClosing(parent, id, false);
  }, [id, mounted, open, parent]);

  useEffect(() => {
    if (!mounted) return;
    if (open) {
      pull.setValue(0);
      openedAt.current = Date.now();
    }
    Animated.timing(shown, {
      toValue: open ? 1 : 0,
      duration: reduced ? 0 : open ? duration.sheet : duration.change,
      easing: ease.snap,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !open) setMounted(false);
    });
  }, [mounted, open, pull, reduced, shown]);

  const pan = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs -- read when the finger lifts, not while drawing
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, move) => move.dy > 6 && Math.abs(move.dy) > Math.abs(move.dx),
        onPanResponderMove: (_, move) => pull.setValue(Math.max(0, move.dy)),
        onPanResponderRelease: (_, move) => {
          if (move.dy > 90 || move.vy > 0.8) {
            close.current();
            return;
          }
          Animated.timing(pull, { toValue: 0, duration: duration.change, easing: ease.snap, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => pull.setValue(0),
      }),
    [pull],
  );

  // The second tap of a double tap lands outside the sheet the first one opened.
  const tapOutside = () => {
    if (Date.now() - openedAt.current > DOUBLE_TAP_MS) onClose();
  };

  if (!mounted) return null;
  const safeBottom = Math.max(insets.bottom, 12);

  return (
    <ParentSheet.Provider value={id}>
      <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.backdrop, opacity: shown }]}>
            <Pressable style={styles.fill} onPress={tapOutside} accessibilityRole="button" accessibilityLabel="Close" />
          </Animated.View>
          <Animated.View
            accessibilityViewIsModal
            onAccessibilityEscape={onClose}
            style={[
              styles.panel,
              {
                backgroundColor: colors.surface,
                maxHeight: height * 0.88,
                transform: [
                  { translateY: Animated.add(pull, shown.interpolate({ inputRange: [0, 1], outputRange: [height * 0.6, 0] })) },
                ],
              },
            ]}
          >
            <View {...pan.panHandlers} style={[styles.header]}>
              <View style={[styles.grabber, { backgroundColor: colors.line }]} />
              <View style={styles.titleRow}>
                <View style={styles.titles}>
                  <Txt variant="heading">
                    {title}
                  </Txt>
                  {description ? (
                    <Txt variant="small" color="muted">
                      {description}
                    </Txt>
                  ) : null}
                </View>
                <IconButton icon="x" variant="soft" size={40} label="Close" onPress={onClose} />
              </View>
            </View>
            {scroll ? (
              <ScrollView
                key={page}
                style={styles.shrink}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[styles.body, { paddingBottom: footer ? 20 : safeBottom + 12 }]}
              >
                {children}
              </ScrollView>
            ) : (
              <View style={styles.shrink}>{children}</View>
            )}
            {footer ? (
              <View style={[styles.footer, { paddingBottom: safeBottom }]}>{footer}</View>
            ) : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </ParentSheet.Provider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  panel: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderCurve: "continuous",
  },
  header: { paddingTop: 10 },
  grabber: { alignSelf: "center", width: 44, height: 5, borderRadius: 3 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingLeft: 24, paddingRight: 16, paddingTop: 6, paddingBottom: 4 },
  titles: { flex: 1, gap: 1, paddingVertical: 4 },
  shrink: { flexShrink: 1 },
  body: { paddingHorizontal: 24, paddingTop: 14, gap: 16 },
  footer: { paddingHorizontal: 24, paddingTop: 12, gap: 10 },
});
