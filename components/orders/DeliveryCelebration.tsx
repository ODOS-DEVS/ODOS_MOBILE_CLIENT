import { Pop } from "@/components/brand/Reveal";
import { haptic, Icon, Txt, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect, useRef } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";

const STAYS_MS = 3200;

/** The moment an order arrives while its page is open. Closes by itself, or on a tap. */
export default function DeliveryCelebration({ visible, collected, onDone }: { visible: boolean; collected: boolean; onDone: () => void }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (!visible) return;
    haptic.success();
    const timer = setTimeout(() => done.current(), STAYS_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;
  const title = collected ? "You have your order" : "Your order has arrived";
  return (
    <Modal visible transparent animationType={reduced ? "none" : "fade"} onRequestClose={onDone} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityRole="button" accessibilityLabel={`${title}. Close`} style={[styles.page, { backgroundColor: colors.background }]} onPress={onDone}>
        <Pop delay={120} style={[styles.tick, { backgroundColor: colors.accent }]}>
          <Icon name="check" size={34} color={colors.accentForeground} strokeWidth={3} />
        </Pop>
        <View style={styles.words}>
          <Txt variant="title" align="center">
            {title}
          </Txt>
          <Txt color="muted" align="center">
            Enjoy it. You can rate the delivery next.
          </Txt>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: "center", justifyContent: "center", gap: 20, padding: 24 },
  tick: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  words: { gap: 6 },
});
