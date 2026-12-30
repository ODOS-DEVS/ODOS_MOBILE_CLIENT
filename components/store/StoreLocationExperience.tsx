import { openStore } from "@/components/cards/StoreCard";
import { Button, Icon, IconButton, Media, Press, Txt } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { buildMapsSearchUrl, formatStoreAddress } from "@/utils/location";
import { getMapbox, ODOS_DARK_MAP_STYLE_URL, ODOS_MAP_STYLE_URL, toMapboxPosition } from "@/utils/mapboxConfig";
import type { Camera } from "@rnmapbox/maps";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CLOSE = 14;
const NEAR = 15;

/** The map needs native code that a preview build may not have. Without it the list does the job alone. */
export const canDrawMap = () => Platform.OS !== "web" && getMapbox() !== null;

function Pin({ store, chosen }: { store: StoreItem; chosen: boolean }) {
  const { colors } = useTheme();
  const { fill } = clothFor(store.id);
  const size = chosen ? 56 : 40;
  return (
    <View style={styles.pin}>
      <View style={[styles.pinHead, { backgroundColor: fill, borderColor: chosen ? colors.accent : colors.surface, borderRadius: size }]}>
        <Media source={store.image} name={store.title} width={size} style={{ width: size, height: size, borderRadius: size / 2 }} />
      </View>
      {chosen ? <View style={[styles.pinDot, { backgroundColor: colors.accent }]} /> : null}
    </View>
  );
}

/** Shops where they stand. The chosen one is larger, and the map goes to it. */
export function StoresMap({ stores, chosenId, onPick }: { stores: StoreItem[]; chosenId?: string; onPick?: (id: string) => void }) {
  const { isDark } = useTheme();
  const camera = useRef<Camera>(null);
  const Mapbox = getMapbox();
  const placed = useMemo(
    () =>
      stores.flatMap((store) => {
        const at = toMapboxPosition(store.latitude, store.longitude);
        return at ? [{ store, at }] : [];
      }),
    [stores],
  );
  const chosen = placed.find(({ store }) => store.id === chosenId) ?? placed[0];
  const [longitude, latitude] = chosen?.at ?? [];
  // Where the map opens. After that only the camera moves, or panning would be pulled back.
  const [start] = useState(chosen?.at);

  useEffect(() => {
    if (longitude === undefined || latitude === undefined) return;
    camera.current?.setCamera({ centerCoordinate: [longitude, latitude], animationDuration: 500 });
  }, [latitude, longitude]);

  if (Platform.OS === "web" || !Mapbox || !chosen) return null;
  return (
    <View style={styles.fill}>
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
        <Mapbox.Camera ref={camera} defaultSettings={{ centerCoordinate: start ?? chosen.at, zoomLevel: placed.length > 1 ? CLOSE - 2 : NEAR }} />
        {placed.map(({ store, at }) => (
          <Mapbox.MarkerView key={store.id} coordinate={at} anchor={{ x: 0.5, y: 1 }} allowOverlap>
            <Pressable accessibilityRole="button" accessibilityLabel={store.title} accessibilityState={{ selected: store === chosen.store }} onPress={() => onPick?.(store.id)}>
              <Pin store={store} chosen={store === chosen.store} />
            </Pressable>
          </Mapbox.MarkerView>
        ))}
      </Mapbox.MapView>
      <IconButton
        icon="locate-fixed"
        variant="overlay"
        size={48}
        label="Back to the store"
        onPress={() => camera.current?.setCamera({ centerCoordinate: chosen.at, zoomLevel: NEAR, animationDuration: 500 })}
        style={styles.recentre}
      />
    </View>
  );
}

/** Where a shop is: the map when the phone can draw one, the address, and the way there. */
export default function StoreLocationExperience({ store }: { store: StoreItem }) {
  const { bottom } = useSafeAreaInsets();
  const { fill, ink } = clothFor(store.id);
  const mapped = canDrawMap() && Boolean(toMapboxPosition(store.latitude, store.longitude));
  // Shops often write the town into the address themselves.
  const written = store.address?.toLowerCase() ?? "";
  const address = formatStoreAddress([store.address, ...[store.city, store.region].filter((part) => part && !written.includes(part.toLowerCase()))]);
  const directions = buildMapsSearchUrl(address, store.latitude, store.longitude);
  const words = { color: ink };

  return (
    <View style={styles.fill}>
      {mapped ? <StoresMap stores={[store]} /> : null}
      <View style={[styles.panel, mapped ? styles.panelOnMap : styles.fill, { backgroundColor: fill, paddingBottom: bottom + 24 }]}>
        <Press sink={0.99} onPress={() => openStore(store)} accessibilityLabel={store.title} accessibilityHint="Opens the store" style={styles.name}>
          <Txt variant={mapped ? "title" : "hero"} style={[styles.shrink, words]}>
            {store.title}
          </Txt>
          {store.verified ? <Icon name="badge-check" size={22} color={ink} /> : null}
        </Press>
        <Txt variant="subheading" accessibilityRole="none" selectable={Boolean(address)} style={[mapped ? null : styles.shrink, words]}>
          {address || "This store hasn’t shared its address. Message them to ask where they are."}
        </Txt>
        {mapped ? null : <Media source={store.imageBanner ?? store.image} name={store.title} style={styles.front} />}
        <View style={styles.actions}>
          {directions ? <Button size="lg" label="Get directions" icon="navigation" style={styles.grow} onPress={() => void Linking.openURL(directions)} /> : null}
          {store.phone ? (
            <Button size="lg" label="Call" icon="phone" variant="outline" style={directions ? null : styles.grow} onPress={() => void Linking.openURL(`tel:${store.phone}`)} />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  front: { flex: 1, minHeight: 160, borderRadius: radius.xl, borderCurve: "continuous", marginTop: 8 },
  recentre: { position: "absolute", right: 16, top: 16 },
  panel: { gap: 12, margin: 12, borderRadius: radius.sheet, borderCurve: "continuous", padding: 24 },
  panelOnMap: { margin: 0, marginTop: -radius.sheet, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  name: { flexDirection: "row", alignItems: "center", gap: 8 },
  shrink: { flexShrink: 1 },
  actions: { flexDirection: "row", gap: 10, marginTop: 8 },
  grow: { flex: 1 },
  pin: { alignItems: "center", gap: 3 },
  pinHead: { borderWidth: 3 },
  pinDot: { width: 10, height: 10, borderRadius: 5 },
});
