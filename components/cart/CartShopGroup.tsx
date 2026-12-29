import { CartLineRow } from "@/components/cart/CartLineRow";
import { Figures } from "@/components/orders/Figures";
import { Button, Card, duration, ease, formatMoney, Icon, Media, Notice, Press, Rule, Txt, useReducedMotion } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import type { CartGroup } from "@/utils/cartLines";
import type { DeliveryPackageQuote } from "@/utils/delivery";
import { router } from "expo-router";
import React, { useEffect } from "react";
import { Animated, StyleSheet, View } from "react-native";

/** What one shop will pack and deliver, with its own delivery price. */
export function CartShopGroup({
  group,
  pkg,
  delivery,
  onQuantity,
  onRemove,
  onRemoveAll,
}: {
  group: CartGroup<StoreItem>;
  pkg?: DeliveryPackageQuote;
  /** Said where the price goes while there isn't one. */
  delivery: string;
  onQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  onRemoveAll: () => void;
}) {
  const { colors } = useTheme();
  const { store } = group;
  const head = (
    <>
      <Media source={store?.imageUrl ?? store?.image} name={group.name} width={36} style={[styles.logo, { borderColor: colors.line }]} />
      <View style={styles.words}>
        <Txt weight="semibold" numberOfLines={1}>
          {group.name}
        </Txt>
        <Txt variant="small" color={group.unavailable ? "warning" : "muted"}>
          {group.unavailable ? "Not taking orders right now" : "Delivered by this vendor"}
        </Txt>
      </View>
    </>
  );

  return (
    <Card style={styles.card}>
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
        {group.lines.map((line, index) => (
          <CartLineRow
            key={line.key}
            line={line}
            divider={index > 0}
            onQuantity={(quantity) => onQuantity(line.key, quantity)}
            onRemove={() => onRemove(line.key)}
          />
        ))}
      </View>

      {group.unavailable ? null : (
        <>
          <Rule />
          {pkg ? <FreeDelivery pkg={pkg} /> : null}
          <Figures
            rows={[
              { label: "Subtotal", value: formatMoney(group.subtotal) },
              { label: "Delivery", value: pkg ? (pkg.deliveryFee > 0 ? formatMoney(pkg.deliveryFee) : "Free") : delivery },
            ]}
          />
        </>
      )}
    </Card>
  );
}

/** How close this shop's basket is to free delivery. Nothing when the shop has no such offer. */
function FreeDelivery({ pkg }: { pkg: DeliveryPackageQuote }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const reached = pkg.feeWaived;
  const left = pkg.amountToFreeDelivery ?? 0;
  const share = reached ? 1 : pkg.freeThreshold > 0 ? Math.min(1, pkg.itemsSubtotal / pkg.freeThreshold) : 0;
  const fill = useAnimatedValue(share);

  useEffect(() => {
    Animated.timing(fill, { toValue: share, duration: reduced ? 0 : duration.travel, easing: ease.snap, useNativeDriver: false }).start();
  }, [fill, reduced, share]);

  if (!reached && left <= 0) return null;
  return (
    <View style={styles.free}>
      <Txt variant="small" weight="medium" color={reached ? "success" : "foreground"} accessibilityLiveRegion="polite">
        {reached ? "You've unlocked free delivery from this vendor" : `Add ${formatMoney(left)} more for free delivery`}
      </Txt>
      <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: reached ? colors.success : colors.accent, width: fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  logo: { width: 36, height: 36, borderRadius: radius.md, borderWidth: 1 },
  words: { flex: 1, minWidth: 0 },
  removeAll: { alignSelf: "flex-start", marginTop: 6 },
  free: { gap: 6 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
});
