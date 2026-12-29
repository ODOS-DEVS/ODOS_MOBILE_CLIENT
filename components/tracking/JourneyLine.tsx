import { ease, Icon, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { riderIsReturning } from "@/utils/liveTracking";
import { riderIsComingToShop } from "@/utils/deliveryStatus";
import React, { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { VehicleIcon } from "./VehicleIcon";

/** Where the shop stands on the line. The rider comes from before it. */
const SHOP = 0.24;
const MARK = 40;

function placeOnLine(status: string): number | null {
  if (status === "arrived_at_pickup" || status === "pickup_verification") return SHOP;
  if (riderIsComingToShop(status)) return 0;
  if (status === "picked_up") return 0.4;
  if (status === "en_route_to_customer" || riderIsReturning(status)) return 0.62;
  if (["arrived_at_customer", "delivery_verification", "customer_unavailable"].includes(status)) return 0.86;
  return null;
}

/**
 * The same trip without a map: the shop, the door, and the rider at the step they have reached.
 * Shown when there is no position to put on a map.
 */
export function JourneyLine({ status, vehicleType }: { status: string; vehicleType: string | null }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const place = placeOnLine(status);
  const [at] = useState(() => new Animated.Value(place ?? 0));

  useEffect(() => {
    if (place === null) return;
    if (reduced) {
      at.setValue(place);
      return;
    }
    Animated.timing(at, { toValue: place, duration: 900, easing: ease.move, useNativeDriver: true }).start();
  }, [at, place, reduced]);

  const run = Math.max(0, width - MARK);
  const stop = (share: number, icon: "storefront" | "house") => (
    <View
      style={[styles.stop, { left: run * share + (MARK - 32) / 2, backgroundColor: colors.background, borderColor: colors.line }]}
    >
      <Icon name={icon} size={16} color={colors.muted} />
    </View>
  );
  return (
    <View
      style={styles.wrap}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {width ? (
        <>
          <View style={[styles.road, { left: MARK / 2, right: MARK / 2, borderColor: colors.line }]} />
          {stop(SHOP, "storefront")}
          {stop(1, "house")}
          {place === null ? null : (
            <Animated.View style={[styles.mark, { backgroundColor: colors.accent, borderColor: colors.background, transform: [{ translateX: Animated.multiply(at, run) }] }]}>
              <VehicleIcon type={vehicleType} size={20} color={colors.accentForeground} />
            </Animated.View>
          )}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: MARK, justifyContent: "center" },
  road: { position: "absolute", height: 0, borderTopWidth: 2, borderStyle: "dashed" },
  stop: { position: "absolute", width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  mark: { position: "absolute", left: 0, width: MARK, height: MARK, borderRadius: MARK / 2, borderWidth: 3, alignItems: "center", justifyContent: "center" },
});
