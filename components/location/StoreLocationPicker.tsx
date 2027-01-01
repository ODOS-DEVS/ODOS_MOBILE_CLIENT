import { Button, Icon, TextField, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import {
  buildMapRegion,
  DEFAULT_MAP_REGION,
  geocodeStoreAddress,
  hasStoreCoordinates,
  reverseGeocodeStoreLocation,
} from "@/utils/location";
import { looksLikeGhanaGpsCode } from "@/utils/ghanaGpsCode";
import type { Camera as MapboxCamera } from "@rnmapbox/maps";
import {
  fromMapboxPosition,
  getMapbox,
  isMapboxEnabled,
  ODOS_DARK_MAP_STYLE_URL,
  ODOS_MAP_STYLE_URL,
  toMapboxPosition,
  zoomFromDelta,
} from "@/utils/mapboxConfig";
import * as Location from "expo-location";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";

export type StoreLocationValue = {
  address: string;
  latitude: number | null;
  longitude: number | null;
};

type StoreLocationPickerProps = {
  value: StoreLocationValue;
  onChange: (value: StoreLocationValue) => void;
  errorMessage?: string;
  city?: string;
  region?: string;
};

export default function StoreLocationPicker({
  value,
  onChange,
  errorMessage,
  city,
  region,
}: StoreLocationPickerProps) {
  const { colors, isDark } = useTheme();
  const [isLocating, setIsLocating] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [placeLabel, setPlaceLabel] = useState<string | null>(null);
  const [canShowUserLocation, setCanShowUserLocation] = useState(false);

  const mapRegion = useMemo(
    () => buildMapRegion(value.latitude, value.longitude, 0.012),
    [value.latitude, value.longitude],
  );

  const hasPin = hasStoreCoordinates(value.latitude, value.longitude);

  // Lazily resolved -- see the note in utils/mapboxConfig. Null here means the
  // native module is unavailable (Expo Go, or an un-rebuilt dev build) and the
  // placeholder below takes over instead of the screen crashing.
  const Mapbox = getMapbox();

  const cameraRef = useRef<MapboxCamera>(null);

  /**
   * Move the camera, deliberately.
   *
   * The camera is otherwise left uncontrolled. Passing `centerCoordinate` as a
   * prop re-asserts it on every render, so panning or pinching was undone the
   * moment anything re-rendered -- the map kept springing back to the pin and
   * could not be explored at all.
   *
   * Tapping the map is not a reason to move: the vendor tapped a point they
   * could already see, and yanking the view from under them is exactly the
   * behaviour being fixed. Only the two actions that place a pin somewhere
   * off-screen -- GPS and address lookup -- move the camera.
   */
  const focusCamera = useCallback(
    (latitude?: number | null, longitude?: number | null) => {
      const position = toMapboxPosition(latitude, longitude);
      if (!position || !cameraRef.current) {
        return;
      }
      cameraRef.current.setCamera({
        centerCoordinate: position,
        zoomLevel: zoomFromDelta(0.012),
        animationDuration: 600,
      });
    },
    [],
  );

  // Camera inputs, in Mapbox's terms. `buildMapRegion` still owns the region
  // maths; these only translate its output into the [lng, lat] + zoom pair
  // Mapbox expects, so the two map screens stay consistent with each other.
  const pinPosition = useMemo(
    () => toMapboxPosition(value.latitude, value.longitude),
    [value.latitude, value.longitude],
  );
  const defaultPosition = useMemo(
    () => toMapboxPosition(DEFAULT_MAP_REGION.latitude, DEFAULT_MAP_REGION.longitude),
    [],
  );
  const pinZoom = useMemo(() => zoomFromDelta(mapRegion.longitudeDelta), [mapRegion]);
  const defaultZoom = useMemo(
    () => zoomFromDelta(DEFAULT_MAP_REGION.longitudeDelta),
    [],
  );

  useEffect(() => {
    if (!hasPin) return;

    let here = true;
    reverseGeocodeStoreLocation(value.latitude!, value.longitude!).then(
      (label) => here && setPlaceLabel(label),
      () => {},
    );
    return () => {
      here = false;
    };
  }, [hasPin, value.latitude, value.longitude]);

  useEffect(() => {
    void (async () => {
      const permission = await Location.getForegroundPermissionsAsync();
      setCanShowUserLocation(permission.status === "granted");
    })();
  }, []);

  const handleMapPress = async (feature: GeoJSON.Feature<GeoJSON.Point>) => {
    // Mapbox reports the tap as a GeoJSON point, whose coordinates are
    // [longitude, latitude] -- the reverse of what react-native-maps gave us.
    // Reading them in written order would pin the store at a real but wrong
    // place on Earth with no error to reveal it, so the unpacking (and the
    // range check that catches a malformed event) lives in one helper.
    const coords = fromMapboxPosition(feature?.geometry?.coordinates);
    if (!coords) {
      return;
    }

    const { latitude, longitude } = coords;
    onChange({
      ...value,
      latitude,
      longitude,
    });
    setLocationError(null);
  };

  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    setLocationError(null);

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setLocationError("Allow location access to pin your shop, or type the address instead.");
        return;
      }

      setCanShowUserLocation(true);

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

      const resolvedAddress = await reverseGeocodeStoreLocation(
        coords.latitude,
        coords.longitude,
      );

      onChange({
        address: resolvedAddress || value.address,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      setPlaceLabel(resolvedAddress);
      setLocationError(null);
      // The vendor's real position is almost certainly off-screen, so this is
      // one of the two cases where moving the camera is what they asked for.
      focusCamera(coords.latitude, coords.longitude);
    } catch {
      setLocationError(
        "We couldn’t find where you are. Try again near a window, or type the address instead.",
      );
    } finally {
      setIsLocating(false);
    }
  };

  const handleLookupAddress = async () => {
    const query = value.address.trim();
    if (!query) {
      setLocationError("Type the address, a landmark or a GhanaPost code first.");
      return;
    }

    setIsLookingUp(true);
    setLocationError(null);

    try {
      const coords = await geocodeStoreAddress(query, { city, region });
      if (!coords) {
        setLocationError(
          looksLikeGhanaGpsCode(query)
            ? "We couldn’t find that GhanaPost code. Tap “I’m at my shop” when you are there."
            : "We couldn’t find that address. Tap “I’m at my shop” when you are there.",
        );
        return;
      }

      onChange({
        address: query,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      focusCamera(coords.latitude, coords.longitude);
    } catch (lookupError) {
      setLocationError(
        lookupError instanceof Error
          ? lookupError.message
          : "We couldn’t look that up. Try again.",
      );
    } finally {
      setIsLookingUp(false);
    }
  };

  const showMap = Platform.OS !== "web" && isMapboxEnabled && Mapbox;

  return (
    <View>
      <TextField
        label="Street address or landmark"
        placeholder="Shop 14, Madina Market, opposite the station"
        value={value.address}
        onChangeText={(address) => {
          onChange({ ...value, address });
          setLocationError(null);
        }}
        helperText="What you would tell a rider on the phone. A GhanaPost code works too."
        errorMessage={errorMessage}
        multiline
        maxLength={255}
      />

      <View style={styles.pinRow}>
        <Icon name={hasPin ? "map-pin" : "map"} size={20} color={hasPin ? colors.success : colors.muted} />
        <View style={styles.pinWords}>
          <Txt variant="label" accessibilityLiveRegion="polite">
            {hasPin ? "Shop pinned" : "Shop not pinned yet"}
          </Txt>
          <Txt variant="small" color="muted">
            {hasPin
              ? (placeLabel ?? "Shoppers near you can find you.")
              : "A pin lets ODOS price delivery properly and show you to shoppers nearby."}
          </Txt>
        </View>
      </View>
      <View style={styles.buttons}>
        <Button
          label="I’m at my shop"
          icon="locate-fixed"
          variant="outline"
          loading={isLocating}
          disabled={isLookingUp}
          onPress={() => void handleUseCurrentLocation()}
        />
        <Button
          label="Find the address"
          icon="search"
          variant="outline"
          loading={isLookingUp}
          disabled={isLocating}
          onPress={() => void handleLookupAddress()}
        />
        {hasPin ? (
          <Button label="Clear the pin" variant="ghost" onPress={() => onChange({ ...value, latitude: null, longitude: null })} />
        ) : null}
      </View>
      {locationError ? (
        <Txt variant="small" color="danger" accessibilityLiveRegion="polite" style={styles.problem}>
          {locationError}
        </Txt>
      ) : null}

      {showMap ? (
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
            onPress={(event) => void handleMapPress(event)}
          >
            <Mapbox.Camera
              ref={cameraRef}
              // `defaultSettings` sets the opening view and lets go. A controlled
              // centre made the map spring back to the pin on every render.
              defaultSettings={{
                centerCoordinate: (pinPosition ?? defaultPosition)!,
                zoomLevel: hasPin ? pinZoom : defaultZoom,
              }}
            />
            {canShowUserLocation ? <Mapbox.UserLocation visible /> : null}
            {pinPosition ? (
              <Mapbox.MarkerView coordinate={pinPosition} anchor={{ x: 0.5, y: 1 }} allowOverlap>
                <Icon name="map-pin" size={34} color={colors.accentInk} filled />
              </Mapbox.MarkerView>
            ) : null}
          </Mapbox.MapView>
        </View>
      ) : null}
      {showMap ? (
        <Txt variant="small" color="muted" style={styles.mapHint}>
          Tap the map to move the pin.
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pinRow: { flexDirection: "row", gap: 10 },
  pinWords: { flex: 1, gap: 2 },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, marginBottom: 16 },
  problem: { marginTop: -8, marginBottom: 16 },
  map: { height: 220, borderRadius: radius.lg, overflow: "hidden" },
  mapHint: { marginTop: 6, marginBottom: 16 },
});
