import { Icon } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { VehicleIcon } from "./VehicleIcon";

export const RIDER_BOX = 56;
export const PIN_BOX = { width: 44, height: 50 };

/** The rider: what they ride, and a nose that points where they are going. */
export function RiderMark({ vehicleType, angle, stale }: { vehicleType: string | null; angle: number; stale: boolean }) {
  const { colors } = useTheme();
  const fill = stale ? colors.muted : colors.accent;
  return (
    <View style={styles.rider}>
      <View style={[StyleSheet.absoluteFill, styles.nose, { transform: [{ rotate: `${angle.toFixed(1)}deg` }] }]}>
        <Svg width={14} height={9} viewBox="0 0 14 9">
          <Path d="M7 0L14 9H0z" fill={fill} />
        </Svg>
      </View>
      <View style={[styles.disc, { backgroundColor: fill, borderColor: colors.surface }]}>
        <VehicleIcon type={vehicleType} size={20} color={stale ? colors.background : colors.accentForeground} />
      </View>
    </View>
  );
}

/** The shop or the delivery address. The one the rider is heading for is larger and solid. */
export function PlacePin({ kind, active }: { kind: "shop" | "home"; active: boolean }) {
  const { colors } = useTheme();
  const size = active ? 40 : 32;
  return (
    <View style={[PIN_BOX, styles.pin]}>
      <View
        style={[
          styles.head,
          {
            width: size,
            height: size,
            backgroundColor: active ? colors.foreground : colors.surface,
            borderColor: active ? colors.surface : colors.line,
          },
        ]}
      >
        <Icon
          name={kind === "shop" ? "storefront" : "house"}
          size={active ? 20 : 16}
          color={active ? colors.background : colors.foreground}
        />
      </View>
      <View style={[styles.stem, { backgroundColor: active ? colors.foreground : colors.muted }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  rider: { width: RIDER_BOX, height: RIDER_BOX, alignItems: "center", justifyContent: "center" },
  nose: { alignItems: "center", paddingTop: 2 },
  disc: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 1px 5px rgba(22,20,15,0.28)",
  },
  pin: { alignItems: "center", justifyContent: "flex-end" },
  head: {
    borderRadius: 999,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 1px 4px rgba(22,20,15,0.24)",
  },
  stem: { width: 2, height: 8 },
});
