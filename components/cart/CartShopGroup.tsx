import { CartLineRow } from "@/components/cart/CartLineRow";
import { Button, duration, ease, formatPrice, Icon, Media, Notice, Press, Txt, useReducedMotion } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import type { CartGroup } from "@/utils/cartLines";
import type { DeliveryPackageQuote } from "@/utils/delivery";
import { router } from "expo-router";
import React, { useEffect } from "react";
import { Animated, StyleSheet, View } from "react-native";

/** What one shop will pack, and how close it is to free delivery. */
export function CartShopGroup({
  group,
  pkg,
  onQuantity,
  onRemove,
  onRemoveAll,
}: {
  group: CartGroup<StoreItem>;
  pkg?: DeliveryPackageQuote;
  onQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  onRemoveAll: () => void;
}) {
  const { colors } = useTheme();
  const { store } = group;
  const head = (
    <>
      <Media source={store?.imageUrl ?? store?.image} name={group.name} width={40} style={styles.logo} />
      <View style={styles.words}>
        <Txt variant="heading" numberOfLines={1}>
          {group.name}
        </Txt>
      </View>
    </>
  );

  return (
    <View style={styles.group}>
      {store ? (
        <Press
          sink={0.99}
          accessibilityLabel={group.name}
          accessibilityHint="Opens the store"
          onPress={() => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: store.id } })}
          style={styles.head}
        >
          {head}
          <Icon name="chevron-right" size={18} color={colors.muted} />
        </Press>
      ) : (
        <View style={styles.head}>{head}</View>
      )}

      {group.unavailable ? (
        <Notice
          tone="warning"
          message="This shop isn't taking orders right now."
          action={<Button size="sm" variant="outline" label="Remove its items" onPress={onRemoveAll} style={styles.removeAll} />}
        />
      ) : null}

      <View>
        {group.lines.map((line) => (
          <CartLineRow
            key={line.key}
            line={line}
            onQuantity={(quantity) => onQuantity(line.key, quantity)}
            onRemove={() => onRemove(line.key)}
          />
        ))}
      </View>

      {pkg && !group.unavailable ? <FreeDelivery pkg={pkg} /> : null}
    </View>
  );
}

/** How close this shop's basket is to free delivery. Nothing when the shop has no such offer. */
function FreeDelivery({ pkg }: { pkg: DeliveryPackageQuote }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const reached = pkg.feeWaived;
  const left = pkg.amountToFreeDelivery ?? 0;
  const share = pkg.freeThreshold > 0 ? Math.min(1, pkg.itemsSubtotal / pkg.freeThreshold) : 0;
  const fill = useAnimatedValue(share);

  useEffect(() => {
    Animated.timing(fill, { toValue: share, duration: reduced ? 0 : duration.travel, easing: ease.snap, useNativeDriver: false }).start();
  }, [fill, reduced, share]);

  if (!reached && left <= 0) return null;
  return (
    <View style={[styles.free, { backgroundColor: reached ? colors.successSoft : colors.surfaceMuted }]}>
      <Txt variant="label" color={reached ? "success" : "foreground"} accessibilityLiveRegion="polite">
        {reached ? "Free delivery from this shop" : `${formatPrice(left)} more here and delivery is free`}
      </Txt>
      {reached ? null : (
        <View style={[styles.track, { backgroundColor: colors.background }]}>
          <Animated.View
            style={[
              styles.fill,
              { backgroundColor: colors.accent, width: fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) },
            ]}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  head: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  logo: { width: 40, height: 40, borderRadius: 14 },
  words: { flex: 1, minWidth: 0 },
  removeAll: { alignSelf: "flex-start", marginTop: 6 },
  free: { gap: 10, borderRadius: radius.lg, borderCurve: "continuous", padding: 16, marginTop: 4 },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
});
