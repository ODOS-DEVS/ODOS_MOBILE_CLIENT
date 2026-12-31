import type { DeliverTo } from "@/components/checkout/useDeliverTo";
import { Button, haptic, Icon, Sheet, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { realStreet, splitLandmark } from "@/utils/addressWords";
import { isInGhana, type DeliveryPin } from "@/utils/delivery";
import { DEFAULT_MAP_REGION, ensureLocationPermission, geocodeStoreAddress, reverseGeocodeStoreLocation } from "@/utils/location";
import { fromMapboxPosition, getMapbox, isMapboxEnabled, ODOS_DARK_MAP_STYLE_URL, ODOS_MAP_STYLE_URL, toMapboxPosition } from "@/utils/mapboxConfig";
import type { Camera as MapboxCamera } from "@rnmapbox/maps";
import * as Location from "expo-location";
import React, { useEffect, useRef, useState } from "react";
import { Linking, Platform, StyleSheet, View } from "react-native";

const STREET = 16;
const TOWN = 11;

type Looking = "here" | "address";

/** Marks the exact door: by standing there, by finding the address, or by tapping the map where there is one. */
export function PinSheet({ open, onClose, pin, to, onPin }: { open: boolean; onClose: () => void; pin: DeliveryPin | null; to: DeliverTo; onPin: (pin: DeliveryPin) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Mark your place" description="The price depends on how far it is, and the rider comes to this spot.">
      {/* Started afresh each time, so a spot that was not confirmed is forgotten. */}
      {open ? <PinPicker start={pin} to={to} onDone={(next) => { onPin(next); onClose(); }} /> : null}
    </Sheet>
  );
}

function PinPicker({ start, to, onDone }: { start: DeliveryPin | null; to: DeliverTo; onDone: (pin: DeliveryPin) => void }) {
  const { colors, isDark } = useTheme();
  const [pin, setPin] = useState(start);
  const [name, setName] = useState<{ of: DeliveryPin; words: string } | null>(null);
  const [looking, setLooking] = useState<Looking | null>(null);
  const [problem, setProblem] = useState("");
  const [refused, setRefused] = useState(false);
  const camera = useRef<MapboxCamera>(null);
  // Null in Expo Go and browsers: standing there and the address still work.
  const Mapbox = Platform.OS !== "web" && isMapboxEnabled ? getMapbox() : null;
  const street = realStreet(to) || splitLandmark(to.landmark ?? "").place;
  const typedPlace = [street, to.city].map((part) => part.trim()).filter(Boolean).join(", ");

  useEffect(() => {
    if (!pin) return;
    let live = true;
    reverseGeocodeStoreLocation(pin.latitude, pin.longitude)
      .then((words) => live && words && setName({ of: pin, words }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [pin]);

  const put = (next: DeliveryPin, travel: boolean) => {
    if (!isInGhana(next)) {
      setProblem("That spot is outside Ghana. Pick where the order should come.");
      return;
    }
    haptic.success();
    setProblem("");
    setPin(next);
    const centre = toMapboxPosition(next.latitude, next.longitude);
    if (travel && centre) camera.current?.setCamera({ centerCoordinate: centre, zoomLevel: STREET, animationDuration: 600 });
  };

  const look = async (how: Looking) => {
    setLooking(how);
    setProblem("");
    try {
      if (!(await ensureLocationPermission())) {
        setRefused(true);
        setProblem("ODOS can't see where you are. Turn location on for ODOS in your phone's settings.");
        return;
      }
      if (how === "here") {
        const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        put({ latitude: coords.latitude, longitude: coords.longitude }, true);
        return;
      }
      const found = await geocodeStoreAddress(street, { city: to.city, region: to.region });
      if (found) put({ latitude: found.latitude, longitude: found.longitude }, true);
      else setProblem("We couldn't find that address. Use “I'm there now” when you are at the door.");
    } catch {
      setProblem("We couldn't find where you are. Try again near a window.");
    } finally {
      setLooking(null);
    }
  };

  const marker = pin && toMapboxPosition(pin.latitude, pin.longitude);
  const words = pin ? (name?.of === pin ? name.words : "Your spot is marked") : null;

  return (
    <View style={styles.wrap}>
      {Mapbox ? (
        <View style={[styles.map, { backgroundColor: colors.surfaceMuted }]}>
          <Mapbox.MapView
            style={StyleSheet.absoluteFill}
            styleURL={isDark ? ODOS_DARK_MAP_STYLE_URL : ODOS_MAP_STYLE_URL}
            rotateEnabled={false}
            pitchEnabled={false}
            scaleBarEnabled={false}
            compassEnabled={false}
            // Mapbox's licence requires its name and logo to stay visible.
            attributionEnabled
            logoEnabled
            onPress={(event: GeoJSON.Feature) => {
              const spot = event.geometry.type === "Point" ? fromMapboxPosition(event.geometry.coordinates) : null;
              if (spot) put(spot, false);
            }}
          >
            <Mapbox.Camera
              ref={camera}
              defaultSettings={{
                centerCoordinate: marker ?? toMapboxPosition(DEFAULT_MAP_REGION.latitude, DEFAULT_MAP_REGION.longitude)!,
                zoomLevel: marker ? STREET : TOWN,
              }}
            />
            {marker ? (
              <Mapbox.MarkerView coordinate={marker} anchor={{ x: 0.5, y: 1 }} allowOverlap>
                <Icon name="map-pin" size={38} color={colors.accentInk} filled />
              </Mapbox.MarkerView>
            ) : null}
          </Mapbox.MapView>
        </View>
      ) : null}
      <View accessibilityLiveRegion="polite" style={[styles.spot, { backgroundColor: pin ? colors.accentSoft : colors.surfaceMuted }]}>
        <Icon name="map-pin" size={20} color={pin ? colors.accentInk : colors.muted} filled={Boolean(pin)} />
        <Txt variant="label" color={pin ? "foreground" : "muted"} style={styles.words}>
          {words ?? (Mapbox ? "Tap the map where the door is" : "Nothing marked yet")}
        </Txt>
      </View>
      {problem ? (
        <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
      <View style={styles.ways}>
        <Button full variant="outline" icon="locate-fixed" label="I'm there now" loading={looking === "here"} disabled={looking !== null} onPress={() => void look("here")} />
        {to.street.trim() ? (
          <Button full variant="outline" icon="search" label={`Find ${typedPlace}`} loading={looking === "address"} disabled={looking !== null} onPress={() => void look("address")} />
        ) : null}
        {refused ? <Button full variant="ghost" label="Open settings" onPress={() => void Linking.openSettings()} /> : null}
      </View>
      <Button full size="lg" variant="accent" label="This is the place" disabled={!pin} onPress={() => pin && onDone(pin)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  map: { height: 280, borderRadius: radius.lg, overflow: "hidden" },
  spot: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.md, borderCurve: "continuous", padding: 12 },
  words: { flex: 1 },
  ways: { gap: 8 },
});
