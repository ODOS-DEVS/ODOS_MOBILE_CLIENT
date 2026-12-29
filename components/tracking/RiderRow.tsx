import { Button, Icon, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { phoneHref, vehicleLabel } from "@/utils/deliveryStatus";
import React from "react";
import { Linking, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { VehicleIcon } from "./VehicleIcon";

/** Who is carrying the package, and a way to call them. */
export function RiderRow({
  name,
  vehicleType = null,
  rating = null,
  phone = null,
  detail,
  style,
}: {
  name: string | null;
  vehicleType?: string | null;
  rating?: number | null;
  phone?: string | null;
  /** One more fact, such as the number plate. */
  detail?: string | null;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const { showErrorToast } = useToast();
  const vehicle = vehicleLabel(vehicleType);
  const call = () => {
    if (phone) Linking.openURL(phoneHref(phone)).catch(() => showErrorToast(`This phone can’t make calls. The number is ${phone}.`));
  };
  return (
    <View style={[styles.row, style]}>
      <View style={[styles.badge, { backgroundColor: colors.surfaceMuted }]}>
        <VehicleIcon type={vehicleType} size={20} color={colors.foreground} />
      </View>
      <View style={styles.words}>
        <Txt weight="semibold" numberOfLines={2}>
          {name ?? "Your rider"}
        </Txt>
        <View style={styles.facts}>
          {vehicle ? (
            <Txt variant="small" color="muted">
              {vehicle}
            </Txt>
          ) : null}
          {detail ? (
            <Txt variant="small" color="muted">
              {detail}
            </Txt>
          ) : null}
          {rating === null ? null : (
            <View style={styles.rating} accessible accessibilityLabel={`Rated ${rating.toFixed(1)} out of 5`}>
              <Icon name="star" size={13} color={colors.warning} filled />
              <Txt variant="small" color="muted" tabular>
                {rating.toFixed(1)}
              </Txt>
            </View>
          )}
        </View>
      </View>
      {phone ? (
        <Button
          label="Call"
          icon="phone"
          variant="outline"
          accessibilityLabel={`Call ${name ?? "the rider"} on ${phone}`}
          onPress={call}
          style={styles.call}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0 },
  facts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10 },
  rating: { flexDirection: "row", alignItems: "center", gap: 3 },
  call: { paddingHorizontal: 16 },
});
