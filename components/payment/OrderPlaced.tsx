import { Pop, Reveal } from "@/components/brand/Reveal";
import { ReceiverSheet } from "@/components/orders/ReceiverSheet";
import { PurchaseProgress } from "@/components/payment/PurchaseProgress";
import { Button, formatMoney, haptic, Icon, ListRow, RowGroup, spring, Txt, useReducedMotion } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useOrder } from "@/hooks/useOrders";
import type { Order } from "@/types/order";
import { whatHappensNext } from "@/utils/delivery";
import { onShortDay } from "@/utils/orderDates";
import { problemText } from "@/utils/problemText";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const openOrder = (orderId: string) =>
  router.replace({ pathname: "/(root)/screens/profileScreens/orders/[orderId]", params: { orderId } });
export const openOrders = () => router.replace("/(root)/screens/profileScreens/orders");
export const openHome = () => router.replace("/(root)/(tabs)");

const DOT = 56;
const OPENS_AT = 520;

/** The dot drops in, then opens until it is the whole screen. */
function OpeningDot() {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  // Far enough to pass every corner from where it lands.
  const full = (Math.hypot(width, height) * 2.2) / DOT;
  const drop = useSharedValue(reduced ? 1 : 0);
  const scale = useSharedValue(reduced ? full : 1);
  useEffect(() => {
    if (reduced) return;
    drop.set(withSpring(1, spring.drop));
    scale.set(withDelay(OPENS_AT, withSequence(withTiming(0.8, { duration: 90 }), withTiming(full, { duration: 460 }))));
  }, [drop, full, reduced, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (drop.value - 1) * height * 0.5 }, { scale: scale.value }] }));
  return <Animated.View pointerEvents="none" style={[styles.dot, { left: width / 2 - DOT / 2, top: height * 0.26, backgroundColor: cloth.dot.fill }, style]} />;
}

/** Paid for. Stays live, so the shop's answer appears while it is being watched. */
export function OrderPlaced({ order: placed }: { order: Order }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { order: fresh, setReceiver, isMutatingOrder } = useOrder(placed.id);
  const { showErrorToast } = useToast();
  const [isNaming, setIsNaming] = useState(false);
  const order = fresh ?? placed;
  const ink = { color: cloth.dot.ink };

  useEffect(() => {
    haptic.success();
  }, []);

  const nameReceiver = async (name: string | null) => {
    try {
      await setReceiver(name);
      haptic.success();
      setIsNaming(false);
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, "We couldn't save that. Check your connection and try again."));
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <OpeningDot />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 36 }]}>
        <View style={styles.top}>
          <Pop delay={OPENS_AT + 260} style={[styles.tick, { backgroundColor: cloth.night.fill }]}>
            <Icon name="check" size={34} color={cloth.night.ink} />
          </Pop>
          <Reveal order={11}>
            <Txt variant="hero" style={[styles.shout, ink]}>
              Your order is&nbsp;in
            </Txt>
          </Reveal>
          <Reveal order={12} style={styles.number}>
            <Txt variant="subheading" selectable style={ink}>
              {order.order_number}
            </Txt>
            <Txt variant="label" tabular style={ink}>
              {formatMoney(order.total_amount)} paid{order.payment_type === "wallet" ? " from your wallet" : ""}
            </Txt>
          </Reveal>
        </View>

        <Reveal order={14} style={[styles.panel, { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={styles.next}>
            <Txt variant="heading">{order.deliver_on ? `Coming ${onShortDay(order.deliver_on)}` : "What happens next"}</Txt>
            <Txt color="muted">{whatHappensNext(order)}</Txt>
          </View>
          <PurchaseProgress events={order.timeline} />
          {order.delivery_method === "collect" ? null : (
            <RowGroup soft>
              <ListRow
                icon="user"
                title={order.receiver_name ? `${order.receiver_name} will receive it` : "Someone else will receive it"}
                description={order.receiver_name ? "Send them your code. They need it at the door." : "Tell the rider who to ask for"}
                onPress={() => setIsNaming(true)}
              />
            </RowGroup>
          )}
          <View style={styles.actions}>
            <Button full size="lg" label="Follow my order" onPress={() => openOrder(order.id)} />
            <Button full size="lg" variant="ghost" label="Keep shopping" onPress={openHome} />
          </View>
        </Reveal>
      </ScrollView>
      <ReceiverSheet open={isNaming} order={order} busy={isMutatingOrder} onClose={() => setIsNaming(false)} onSave={(name) => void nameReceiver(name)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: "hidden" },
  dot: { position: "absolute", width: DOT, height: DOT, borderRadius: DOT / 2 },
  content: { flexGrow: 1, justifyContent: "space-between", gap: 32 },
  top: { paddingHorizontal: 24, gap: 18, width: "100%", maxWidth: 560, alignSelf: "center" },
  tick: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  shout: { fontSize: 56, lineHeight: 58, letterSpacing: -2.6 },
  number: { gap: 2 },
  panel: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: "continuous", paddingHorizontal: 24, paddingTop: 26, gap: 24, width: "100%", maxWidth: 560, alignSelf: "center" },
  next: { gap: 6 },
  actions: { gap: 4 },
});
