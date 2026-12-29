import { IconButton } from "@/components/ui/IconButton";
import { duration, ease, useReducedMotion, useAnimatedValue } from "@/components/ui/motion";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect, useMemo, useRef, useState } from "react";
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
};

/**
 * A panel from the bottom edge. It closes by the cross, a tap outside, the back
 * button, or by pulling its header down.
 */
export function Sheet({ open, onClose, title, description, children, footer, scroll = true }: SheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  // Stays mounted until it has slid away.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const shown = useAnimatedValue(0);
  const pull = useAnimatedValue(0);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (open) pull.setValue(0);
    Animated.timing(shown, {
      toValue: open ? 1 : 0,
      duration: reduced ? 0 : open ? duration.sheet : duration.change,
      easing: ease.snap,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !open) setMounted(false);
    });
  }, [open, pull, reduced, shown]);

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

  if (!mounted) return null;
  const safeBottom = Math.max(insets.bottom, 12);

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.backdrop, opacity: shown }]}>
          <Pressable style={styles.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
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
          <View {...pan.panHandlers} style={[styles.header, { borderBottomColor: colors.line }]}>
            <View style={[styles.grabber, { backgroundColor: colors.line }]} />
            <View style={styles.titleRow}>
              <View style={styles.titles}>
                <Txt variant="subheading" accessibilityRole="header">
                  {title}
                </Txt>
                {description ? (
                  <Txt variant="small" color="muted">
                    {description}
                  </Txt>
                ) : null}
              </View>
              <IconButton icon="x" label="Close" onPress={onClose} />
            </View>
          </View>
          {scroll ? (
            <ScrollView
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
            <View style={[styles.footer, { borderTopColor: colors.line, paddingBottom: safeBottom }]}>{footer}</View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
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
  },
  header: { paddingTop: 8, borderBottomWidth: 1 },
  grabber: { alignSelf: "center", width: 36, height: 4, borderRadius: 2 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingLeft: 20, paddingRight: 8, paddingBottom: 4 },
  titles: { flex: 1, gap: 1, paddingVertical: 4 },
  shrink: { flexShrink: 1 },
  body: { paddingHorizontal: 20, paddingTop: 20, gap: 16 },
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 12, gap: 10 },
});
