import { Button, Icon, IconButton, Media, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { buildMapRegion, buildMapsSearchUrl, formatStoreAddress, hasStoreCoordinates } from "@/utils/location";
import { getMapbox, ODOS_DARK_MAP_STYLE_URL, ODOS_MAP_STYLE_URL, toMapboxPosition, zoomFromDelta } from "@/utils/mapboxConfig";
import type { Camera } from "@rnmapbox/maps";
import React, { useMemo, useRef } from "react";
import { Linking, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function Pin({ store }: { store: StoreItem }) {
  const { colors } = useTheme();
  return (
    <View style={styles.pin}>
      <View style={[styles.pinHead, { backgroundColor: colors.surface, borderColor: colors.accent }]}>
        <Media source={store.image} name={store.title} width={44} style={styles.pinMark} />
      </View>
      <View style={[styles.pinStem, { backgroundColor: colors.accent }]} />
    </View>
  );
}

function StoreMap({ store }: { store: StoreItem }) {
  const { isDark } = useTheme();
  const camera = useRef<Camera>(null);
  // Loaded only here: the map needs native code that a preview build may not have.
  const Mapbox = getMapbox();
  // A new array on each draw would pull the camera back to the pin while someone is panning.
  const at = useMemo(() => toMapboxPosition(store.latitude, store.longitude), [store.latitude, store.longitude]);
  const zoom = useMemo(() => zoomFromDelta(buildMapRegion(store.latitude, store.longitude, 0.012).longitudeDelta), [store.latitude, store.longitude]);
  if (Platform.OS === "web" || !Mapbox || !at || !hasStoreCoordinates(store.latitude, store.longitude)) return null;
  return (
    <View style={styles.map}>
      {/* Mapbox's own name and credits stay visible: its terms ask for them. */}
      <Mapbox.MapView
        style={StyleSheet.absoluteFill}
        styleURL={isDark ? ODOS_DARK_MAP_STYLE_URL : ODOS_MAP_STYLE_URL}
        rotateEnabled={false}
        pitchEnabled={false}
        scaleBarEnabled={false}
        attributionEnabled
        logoEnabled
      >
        <Mapbox.Camera ref={camera} defaultSettings={{ centerCoordinate: at, zoomLevel: zoom }} />
        <Mapbox.MarkerView coordinate={at} anchor={{ x: 0.5, y: 1 }} allowOverlap>
          <Pin store={store} />
        </Mapbox.MarkerView>
      </Mapbox.MapView>
      <IconButton
        icon="locate-fixed"
        variant="overlay"
        label="Back to the store"
        onPress={() => camera.current?.setCamera({ centerCoordinate: at, zoomLevel: zoom, animationDuration: 500 })}
        style={styles.recentre}
      />
    </View>
  );
}

/** Where a shop is: the map when the phone can draw one, the address, and the way there. */
export default function StoreLocationExperience({ store }: { store: StoreItem }) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  // Shops often write the town into the address themselves.
  const written = store.address?.toLowerCase() ?? "";
  const address = formatStoreAddress([store.address, ...[store.city, store.region].filter((part) => part && !written.includes(part.toLowerCase()))]);
  const directions = buildMapsSearchUrl(address, store.latitude, store.longitude);

  return (
    <View style={styles.fill}>
      <StoreMap store={store} />
      <View style={[styles.panel, { paddingBottom: bottom + 20, borderTopColor: colors.line }]}>
        <View style={styles.name}>
          <Txt variant="title" style={styles.shrink}>
            {store.title}
          </Txt>
          {store.verified ? <Icon name="badge-check" size={20} color={colors.accentInk} /> : null}
        </View>
        {address ? (
          <View style={styles.address}>
            <Icon name="map-pin" size={18} color={colors.muted} />
            <Txt style={styles.shrink} selectable>
              {address}
            </Txt>
          </View>
        ) : (
          <Txt color="muted">This store hasn’t shared its address. Message them to ask where they are.</Txt>
        )}
        <View style={styles.actions}>
          {directions ? <Button label="Get directions" icon="navigation" style={styles.grow} onPress={() => void Linking.openURL(directions)} /> : null}
          {store.phone ? (
            <Button label="Call" icon="phone" variant="outline" style={styles.grow} onPress={() => void Linking.openURL(`tel:${store.phone}`)} />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  map: { flex: 1 },
  recentre: { position: "absolute", right: 16, bottom: 16 },
  panel: { gap: 12, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 20 },
  name: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1 },
  address: { flexDirection: "row", gap: 10 },
  actions: { flexDirection: "row", gap: 10, marginTop: 8 },
  grow: { flex: 1 },
  pin: { alignItems: "center" },
  pinHead: { borderWidth: 3, borderRadius: radius.sheet, padding: 2 },
  pinMark: { width: 44, height: 44, borderRadius: radius.lg },
  pinStem: { width: 3, height: 12 },
});
