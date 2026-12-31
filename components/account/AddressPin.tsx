import { Button, Icon, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { placeAt } from "@/utils/location";
import * as Location from "expo-location";
import React, { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

export type Pin = { latitude: number; longitude: number; name: string | null; placeId: string | null };

/** The exact spot, for the rider's map. Only ever where the person stood and said so. */
export function AddressPin({
  pin,
  inDoubt,
  onChange,
  onKeep,
}: {
  pin: Pin | null;
  /** The street or town was changed after the pin was placed. */
  inDoubt: boolean;
  /** With the town it turned out to be in, for fields still empty. */
  onChange: (pin: Pin | null, found?: { region: string; city: string; area: string }) => void;
  onKeep: () => void;
}) {
  const { colors } = useTheme();
  const [looking, setLooking] = useState(false);
  const [problem, setProblem] = useState("");
  const [refused, setRefused] = useState(false);

  const here = async () => {
    setLooking(true);
    setProblem("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setRefused(!permission.canAskAgain);
        setProblem("ODOS isn’t allowed to see where you are. The address works without a pin too.");
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { name, ...found } = await placeAt(coords);
      onChange({ latitude: coords.latitude, longitude: coords.longitude, name: name || null, placeId: null }, found);
    } catch {
      setProblem("We couldn’t find where you are. Try again near a window.");
    } finally {
      setLooking(false);
    }
  };

  return (
    <View style={[styles.wrap, { backgroundColor: colors.surfaceMuted }]}>
      <View style={styles.row}>
        <Icon name="map-pin" size={20} color={pin ? colors.success : colors.muted} />
        <View style={styles.words}>
          <Txt variant="label" weight="bold" accessibilityLiveRegion="polite">
            {!pin ? "Are you there now?" : inDoubt ? "Is the pin still right?" : "Pinned for the rider"}
          </Txt>
          <Txt variant="small" color="muted">
            {!pin
              ? "We’ll mark the exact spot and fill in the town for you."
              : inDoubt
                ? "You changed the town after placing it."
                : (pin.name ?? "The rider’s map leads here.")}
          </Txt>
        </View>
      </View>
      {problem ? (
        <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
      <View style={styles.buttons}>
        <Button size="sm" icon="locate-fixed" label={pin ? "Move it to where I am" : "Yes, I’m here"} loading={looking} onPress={() => void here()} />
        {pin && inDoubt ? <Button size="sm" variant="outline" label="Keep the pin" onPress={onKeep} /> : null}
        {pin ? <Button size="sm" variant="ghost" label="Remove the pin" onPress={() => onChange(null)} /> : null}
        {refused ? <Button size="sm" variant="ghost" label="Open settings" onPress={() => void Linking.openSettings()} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12, padding: 16, marginBottom: 22, borderRadius: radius.lg, borderCurve: "continuous" },
  row: { flexDirection: "row", gap: 10 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
